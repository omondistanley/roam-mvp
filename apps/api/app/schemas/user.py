from pydantic import BaseModel, field_validator
from datetime import datetime
from typing import Optional, List, Any


class UserOut(BaseModel):
    id: str
    firebase_uid: str
    username: str
    email: Optional[str] = None
    display_name: str
    photo_url: Optional[str] = None
    expo_push_token: Optional[str] = None
    is_onboarded: bool
    city: Optional[str] = None
    interests: List[str] = []
    created_at: datetime

    model_config = {"from_attributes": True}

    @field_validator("interests", mode="before")
    @classmethod
    def coerce_interests(cls, v: Any) -> List[str]:
        if v is None:
            return []
        if isinstance(v, list):
            return [str(x) for x in v]
        return []


class UserUpdate(BaseModel):
    display_name: Optional[str] = None
    username: Optional[str] = None
    expo_push_token: Optional[str] = None
    city: Optional[str] = None
    photo_url: Optional[str] = None
    is_onboarded: Optional[bool] = None
    interests: Optional[List[str]] = None
