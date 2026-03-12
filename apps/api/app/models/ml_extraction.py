import uuid
from datetime import datetime, timezone
from sqlalchemy import String, DateTime, ForeignKey, ARRAY, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class MLExtraction(Base):
    __tablename__ = "ml_extractions"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    idea_id: Mapped[str] = mapped_column(String, ForeignKey("ideas.id", ondelete="CASCADE"), nullable=False, unique=True)
    activity_type: Mapped[str | None] = mapped_column(String, nullable=True)
    effort_level: Mapped[str | None] = mapped_column(String, nullable=True)
    context: Mapped[str | None] = mapped_column(String, nullable=True)
    constraints: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    location_suggestion: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    suggested_tags: Mapped[list] = mapped_column(ARRAY(String), nullable=False, default=list)
    confidence: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    raw_model_output: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    model_name: Mapped[str] = mapped_column(String, nullable=False, default="llama-3.3-70b-versatile")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
