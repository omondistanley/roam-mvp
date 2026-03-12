from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class InviteUserOut(BaseModel):
    id: str
    username: str
    display_name: str
    photo_url: Optional[str] = None


class InviteCreate(BaseModel):
    identifier: str  # @username | email | phone
    role: str = "viewer"
    task: Optional[str] = None


class InviteeInput(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


class InviteBulkCreate(BaseModel):
    invitees: list[InviteeInput]
    role: str = "viewer"
    task: Optional[str] = None


class InviteUpdate(BaseModel):
    role: Optional[str] = None
    rsvp_status: Optional[str] = None


class InviteOut(BaseModel):
    id: str
    idea_id: str
    user_id: Optional[str] = None  # null for guest invitees
    role: str
    rsvp_status: str
    task: Optional[str] = None
    created_at: datetime
    user: Optional[InviteUserOut] = None
    guest_display_name: Optional[str] = None
    guest_email: Optional[str] = None

    model_config = {"from_attributes": True}
