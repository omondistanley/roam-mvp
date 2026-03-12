import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db, _get_session_factory
from ..models.reel_ingest_job import ReelIngestJob
from ..schemas.ingest import ReelIngestCreate, IngestJobOut
from ..services.reel_ingest import ingest_reel

router = APIRouter(prefix="/ingest", tags=["ingest"])


def _uid(request: Request) -> str:
    return request.state.user["id"]


def _detect_platform(url: str) -> str:
    if "tiktok" in url:
        return "tiktok"
    if "instagram" in url or "reel" in url:
        return "instagram"
    return "unknown"


@router.post("/reel", response_model=IngestJobOut, status_code=202)
async def start_ingest(
    body: ReelIngestCreate,
    background_tasks: BackgroundTasks,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    platform = body.platform or _detect_platform(body.reel_url)

    job = ReelIngestJob(
        id=str(uuid.uuid4()),
        owner_id=uid,
        platform=platform,
        reel_url=body.reel_url,
        status="queued",
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)

    # Run pipeline in background — use a fresh DB session
    async def run_in_bg():
        factory = _get_session_factory()
        async with factory() as bg_db:
            await ingest_reel(job.id, body.reel_url, uid, bg_db)

    background_tasks.add_task(run_in_bg)

    return job


@router.get("/jobs", response_model=list[IngestJobOut])
async def list_jobs(request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(
        select(ReelIngestJob)
        .where(ReelIngestJob.owner_id == uid)
        .order_by(ReelIngestJob.created_at.desc())
        .limit(50)
    )
    return result.scalars().all()


@router.get("/jobs/{job_id}", response_model=IngestJobOut)
async def get_job(job_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(
        select(ReelIngestJob).where(ReelIngestJob.id == job_id, ReelIngestJob.owner_id == uid)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.post("/webhook", status_code=200)
async def reel_webhook(payload: dict, request: Request):
    # TODO: validate HMAC signature from platform webhook headers
    # For now log and accept
    import logging
    logging.getLogger(__name__).info("Webhook received: %s", payload)
    return {"received": True}
