"""Add user interests and google_calendar_refresh_token

Revision ID: 005
Revises: 004
Create Date: 2026-03-12

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "005"
down_revision: Union[str, None] = "004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("interests", postgresql.JSONB(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "users",
        sa.Column("google_calendar_refresh_token", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("users", "google_calendar_refresh_token")
    op.drop_column("users", "interests")
