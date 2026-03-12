"""Stage 2: ML classification of activity type, effort, context."""
import json
import logging
from typing import Optional
from groq import AsyncGroq
from pydantic import BaseModel
from ..config import get_settings
from .groq_parse import ParsedIdea

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a plan classifier. Given a plan idea and its parsed metadata, classify it.

Return ONLY a JSON object with these fields:
- activity_type: one of [dinner, walk, DIY, trip, event, cozyNight, chaoticNight]
- effort_level: one of [lowEffort, planned, saturday]
  (lowEffort=spontaneous, planned=medium effort, saturday=big planned event)
- context: one of [date, friends, solo, travel]
- constraints: {"requires_booking": bool, "best_weather": string or null, "indoor_outdoor": "indoor"|"outdoor"|"either"}
- location_suggestion: {"name": string, "address": string, "lat": number|null, "lng": number|null, "place_id": string|null} or null
- suggested_tags: array of lowercase hashtag-style strings (max 5)
- confidence: {"activity_type": float, "effort_level": float, "context": float}

Be deterministic. No commentary."""


class MLExtraction(BaseModel):
    activity_type: str = "dinner"
    effort_level: str = "planned"
    context: str = "friends"
    constraints: dict = {}
    location_suggestion: Optional[dict] = None
    suggested_tags: list[str] = []
    confidence: dict = {}


async def classify_idea(raw_text: str, parsed: ParsedIdea) -> MLExtraction:
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)

    context_str = json.dumps({
        "original_text": raw_text,
        "title": parsed.refined_title,
        "category": parsed.category,
        "preference": parsed.preference,
        "estimated_minutes": parsed.estimated_minutes,
        "search_query": parsed.search_query,
    })

    response = await client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": context_str},
        ],
        temperature=0.0,
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    data = json.loads(content)
    return MLExtraction(**data)
