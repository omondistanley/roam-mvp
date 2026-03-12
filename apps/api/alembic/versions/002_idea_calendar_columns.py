"""Add confirmed_datetime and calendar_link to ideas

Revision ID: 002
Revises: 001
Create Date: 2026-03-12
"""
from alembic import op
import sqlalchemy as sa

revision = "002"
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("ideas", sa.Column("confirmed_datetime", sa.String(), nullable=True))
    op.add_column("ideas", sa.Column("calendar_link", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("ideas", "calendar_link")
    op.drop_column("ideas", "confirmed_datetime")
