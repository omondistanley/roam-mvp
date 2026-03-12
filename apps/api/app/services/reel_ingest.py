"""Reel ingest pipeline: yt-dlp → Groq Vision → classify → geocode → save."""
import asyncio
import logging
import uuid
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from ..models.reel_ingest_job import ReelIngestJob
from ..models.idea import Idea
from ..models.ml_extraction import MLExtraction
from ..models.user import User
from .groq_vision import classify_reel_thumbnail
from .groq_classify import classify_idea, MLExtraction as MLExtractionResult
from .groq_parse import ParsedIdea
from .google_places import search_place
from .expo_push import send_push

logger = logging.getLogger(__name__)

MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']


def _generate_slug(title: str) -> str:
    import random, string
    d = datetime.now()
    mon = MONTHS[d.month - 1]
    dd = str(d.day).zfill(2)
    kebab = ''.join(c if c.isalnum() else '-' for c in title.lower()).strip('-')[:30]
    rand = ''.join(random.choices(string.ascii_lowercase + string.digits, k=4))
    return f"{kebab}-{mon}{dd}-{rand}"


def _detect_platform(url: str) -> str:
    if "tiktok" in url:
        return "tiktok"
    if "instagram" in url:
        return "instagram"
    return "unknown"


async def _fetch_reel_metadata(reel_url: str) -> dict:
    """Extract reel metadata using yt-dlp (subprocess)."""
    proc = await asyncio.create_subprocess_exec(
        "yt-dlp",
        "--dump-json",
        "--no-playlist",
        reel_url,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=30)

    if proc.returncode != 0:
        raise RuntimeError(f"yt-dlp failed: {stderr.decode()[:200]}")

    import json
    data = json.loads(stdout.decode())
    return {
        "title": data.get("title", ""),
        "description": data.get("description", ""),
        "thumbnail": data.get("thumbnail", ""),
        "tags": data.get("tags", []),
    }


async def ingest_reel(job_id: str, reel_url: str, owner_id: str, db: AsyncSession) -> None:
    """Full async pipeline. Run as BackgroundTask."""

    async def _update_job(status: str, error: Optional[str] = None, idea_id: Optional[str] = None):
        await db.execute(
            update(ReelIngestJob)
            .where(ReelIngestJob.id == job_id)
            .values(status=status, error=error, idea_id=idea_id)
        )
        await db.commit()

    try:
        # Step 1: Update to processing
        await _update_job("processing")

        # Step 2: Fetch reel metadata
        metadata = await _fetch_reel_metadata(reel_url)
        caption = metadata.get("description") or metadata.get("title", "")
        thumbnail = metadata.get("thumbnail", "")

        # Step 3: Groq Vision
        vision_result = None
        if thumbnail:
            try:
                vision_result = await classify_reel_thumbnail(thumbnail, caption)
            except Exception as e:
                logger.warning("Vision classify failed: %s", e)

        # Step 4: Build ParsedIdea from metadata
        title = metadata.get("title") or (vision_result.description if vision_result else "New idea")
        parsed = ParsedIdea(
            refined_title=title[:60],
            category=vision_result.activity_hint if vision_result else "other",
            preference="group",
            estimated_minutes=90,
            search_query=vision_result.location_hint or title if vision_result else title,
        )

        # Step 5: ML Classify
        ml_result = await classify_idea(caption, parsed)

        # Step 6: Geocode
        place = None
        if parsed.search_query:
            place = await search_place(parsed.search_query)

        # Step 7: Generate slug and insert idea
        slug = _generate_slug(parsed.refined_title)
        idea = Idea(
            id=str(uuid.uuid4()),
            owner_id=owner_id,
            title=parsed.refined_title,
            notes=caption[:500] if caption else None,
            location_name=place.name if place else (vision_result.location_hint if vision_result else None),
            lat=place.lat if place else None,
            lng=place.lng if place else None,
            place_id=place.place_id if place else None,
            tags=ml_result.suggested_tags[:5],
            plan_type="friends",
            reel_url=reel_url,
            slug=slug,
            ai_enriched=True,
            suggested_times=[],
            invitees=[],
        )
        db.add(idea)
        await db.flush()

        # Step 8: Insert ml_extraction
        ml_row = MLExtraction(
            id=str(uuid.uuid4()),
            idea_id=idea.id,
            activity_type=ml_result.activity_type,
            effort_level=ml_result.effort_level,
            context=ml_result.context,
            constraints=ml_result.constraints,
            location_suggestion=ml_result.location_suggestion,
            suggested_tags=ml_result.suggested_tags,
            confidence=ml_result.confidence,
            raw_model_output={},
            model_name="llama-3.3-70b-versatile",
        )
        db.add(ml_row)
        await db.commit()

        # Step 9: Update job to done
        await _update_job("done", idea_id=idea.id)

        # Step 10: Push notification to owner
        result = await db.execute(select(User).where(User.id == owner_id))
        owner = result.scalar_one_or_none()
        if owner and owner.expo_push_token:
            await send_push(
                token=owner.expo_push_token,
                title="Reel saved!",
                body=f"'{parsed.refined_title}' has been added to your ideas.",
                data={"idea_id": idea.id, "type": "ingest_done"},
            )

    except Exception as exc:
        logger.error("Ingest pipeline failed for job %s: %s", job_id, exc)
        await _update_job("failed", error=str(exc)[:500])
