from pydantic import BaseModel
from typing import Optional


class AvailabilitySlotInput(BaseModel):
    start: str  # ISO datetime
    end: str    # ISO datetime


class AvailabilityRequest(BaseModel):
    slots: list[AvailabilitySlotInput] = []


class ScheduleSlot(BaseModel):
    datetime: str
    score: int
    icon: str
    note: str


class ScheduleRequest(BaseModel):
    idea_id: str
    preference: str = "any"  # weekend | weekday | any
    duration_minutes: int = 120


class ScheduleResponse(BaseModel):
    slots: list[ScheduleSlot]


class BookRequest(BaseModel):
    idea_id: str
    datetime: str
    add_to_calendar: bool = False


class BookResponse(BaseModel):
    success: bool
    calendar_event_id: Optional[str] = None
    add_to_cal_link: Optional[str] = None
