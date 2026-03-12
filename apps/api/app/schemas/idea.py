from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Any


class ShareUserOut(BaseModel):
    id: str
    username: str
    display_name: str
    photo_url: Optional[str] = None


class IdeaShareOut(BaseModel):
    id: str
    idea_id: str
    user_id: Optional[str] = None  # null for guest invitees
    role: str
    rsvp_status: str
    task: Optional[str] = None
    created_at: datetime
    user: Optional[ShareUserOut] = None
    guest_display_name: Optional[str] = None
    guest_email: Optional[str] = None


class MLExtractionOut(BaseModel):
    id: str
    idea_id: str
    activity_type: Optional[str] = None
    effort_level: Optional[str] = None
    context: Optional[str] = None
    constraints: dict = {}
    location_suggestion: Optional[dict] = None
    suggested_tags: list[str] = []
    confidence: dict = {}
    raw_model_output: dict = {}
    model_name: str
    created_at: datetime

    model_config = {"from_attributes": True}


class IdeaOut(BaseModel):
    id: str
    owner_id: str
    title: str
    notes: Optional[str] = None
    location_name: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    place_id: Optional[str] = None
    tags: list[str] = []
    plan_type: str
    estimated_minutes: Optional[int] = None
    suggested_times: list[Any] = []
    confirmed_datetime: Optional[str] = None
    invitees: list[Any] = []
    calendar_event_id: Optional[str] = None
    calendar_link: Optional[str] = None
    bucket_id: Optional[str] = None
    status: str
    rating: Optional[int] = None
    reel_url: Optional[str] = None
    slug: str
    ai_enriched: bool
    created_at: datetime
    ai_data: Optional[MLExtractionOut] = None
    shares: list[IdeaShareOut] = []

    model_config = {"from_attributes": True}


class IdeaCreate(BaseModel):
    title: Optional[str] = None
    raw_text: Optional[str] = None
    plan_type: str = "friends"
    reel_url: Optional[str] = None
    notes: Optional[str] = None
    bucket_id: Optional[str] = None


class IdeaUpdate(BaseModel):
    title: Optional[str] = None
    notes: Optional[str] = None
    plan_type: Optional[str] = None
    status: Optional[str] = None
    rating: Optional[int] = None
    confirmed_datetime: Optional[str] = None
    bucket_id: Optional[str] = None
    suggested_times: Optional[list] = None
    invitees: Optional[list] = None
    location_name: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    place_id: Optional[str] = None
    tags: Optional[list[str]] = None


class CommandRequest(BaseModel):
    text: str


class CommandResponse(BaseModel):
    action: str
    params: dict = {}
    updated_idea: Optional[IdeaOut] = None
    message: str = ""
