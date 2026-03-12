from pydantic import BaseModel
from typing import Optional


class AttendeePreview(BaseModel):
    display_name: str
    photo_url: Optional[str] = None


class InviteeJoinItem(BaseModel):
    """One invitee on the join page: display name, @handle if platform user, status, task."""
    display_name: str
    username: Optional[str] = None  # e.g. @alex without @ prefix or null for guests
    rsvp_status: str  # accepted | declined | pending
    task: Optional[str] = None


class JoinPageOut(BaseModel):
    slug: str
    title: str
    plan_datetime: Optional[str] = None
    location_name: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    organizer_username: str
    organizer_display_name: str
    attendees: list[AttendeePreview] = []  # accepted only (for "who's in")
    invitees: list[InviteeJoinItem] = []   # full list with status (accepted/denied/pending)
    task_for_viewer: Optional[str] = None
    calendar_link: Optional[str] = None
    suggested_times: list[dict] = []
    tags: list[str] = []
    estimated_minutes: Optional[int] = None


class RSVPRequest(BaseModel):
    response: str  # "yes" | "no"
    name: Optional[str] = None   # required for identification when no invite_token
    phone: Optional[str] = None
    email: Optional[str] = None
    invite_token: Optional[str] = None  # optional: identifies which invitee when present


class RSVPResponse(BaseModel):
    success: bool
    message: str
    add_to_cal_link: Optional[str] = None
