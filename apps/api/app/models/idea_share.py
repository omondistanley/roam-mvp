import uuid
from datetime import datetime, timezone
from sqlalchemy import String, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class IdeaShare(Base):
    __tablename__ = "idea_shares"
    __table_args__ = ()

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    idea_id: Mapped[str] = mapped_column(String, ForeignKey("ideas.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[str | None] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    role: Mapped[str] = mapped_column(String, nullable=False, default="viewer")
    rsvp_status: Mapped[str] = mapped_column(String, nullable=False, default="pending")
    task: Mapped[str | None] = mapped_column(Text, nullable=True)
    guest_display_name: Mapped[str | None] = mapped_column(String, nullable=True)
    guest_email: Mapped[str | None] = mapped_column(String, nullable=True)
    invite_token: Mapped[str | None] = mapped_column(String, nullable=True, unique=True, index=True)
    submitted_slots: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)  # [{start, end}] iso
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
