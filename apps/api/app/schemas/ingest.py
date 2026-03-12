from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class ReelIngestCreate(BaseModel):
    reel_url: str
    platform: Optional[str] = None  # auto-detected if not provided


class IngestJobOut(BaseModel):
    id: str
    owner_id: str
    platform: str
    reel_url: str
    status: str
    error: Optional[str] = None
    idea_id: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class IngestStartResponse(BaseModel):
    job_id: str
    status: str = "queued"
