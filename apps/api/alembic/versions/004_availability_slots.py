"""Add organizer_availability to ideas and submitted_slots to idea_shares

Revision ID: 004
Revises: 003
Create Date: 2026-03-12

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "004"
down_revision: Union[str, None] = "003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "ideas",
        sa.Column("organizer_availability", postgresql.JSONB(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "idea_shares",
        sa.Column("submitted_slots", postgresql.JSONB(), nullable=False, server_default="[]"),
    )


def downgrade() -> None:
    op.drop_column("idea_shares", "submitted_slots")
    op.drop_column("ideas", "organizer_availability")
