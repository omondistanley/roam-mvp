import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Boolean, Integer, Float, DateTime, ForeignKey, ARRAY, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class Idea(Base):
    __tablename__ = "ideas"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    location_name: Mapped[str | None] = mapped_column(String, nullable=True)
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    place_id: Mapped[str | None] = mapped_column(String, nullable=True)
    tags: Mapped[list] = mapped_column(ARRAY(String), nullable=False, default=list)
    plan_type: Mapped[str] = mapped_column(String, nullable=False, default="friends")
    estimated_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    suggested_times: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    invitees: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    calendar_event_id: Mapped[str | None] = mapped_column(String, nullable=True)
    calendar_link: Mapped[str | None] = mapped_column(Text, nullable=True)
    confirmed_datetime: Mapped[str | None] = mapped_column(String, nullable=True)
    bucket_id: Mapped[str | None] = mapped_column(String, ForeignKey("buckets.id", ondelete="SET NULL"), nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, default="saved")
    rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reel_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    slug: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    ai_enriched: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    organizer_availability: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)  # [{start, end}] iso
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
