from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class NotificationOut(BaseModel):
    id: str
    user_id: str
    type: str
    idea_id: Optional[str] = None
    text: str
    read: bool
    created_at: datetime

    model_config = {"from_attributes": True}
