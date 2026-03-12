"""Add guest fields and invite_token to idea_shares (nullable user_id for guests)

Revision ID: 003
Revises: 002
Create Date: 2026-03-12

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop existing unique constraint (idea_id, user_id)
    op.drop_constraint("uq_idea_user", "idea_shares", type_="unique")

    # Add guest and token columns
    op.add_column("idea_shares", sa.Column("guest_display_name", sa.String(), nullable=True))
    op.add_column("idea_shares", sa.Column("guest_email", sa.String(), nullable=True))
    op.add_column("idea_shares", sa.Column("invite_token", sa.String(), nullable=True))

    # Make user_id nullable (for guest invitees)
    op.alter_column(
        "idea_shares",
        "user_id",
        existing_type=sa.String(),
        nullable=True,
    )

    # Partial unique index: one share per (idea_id, user_id) when user_id is set
    op.create_index(
        "uq_idea_shares_idea_user",
        "idea_shares",
        ["idea_id", "user_id"],
        unique=True,
        postgresql_where=sa.text("user_id IS NOT NULL"),
    )

    # Unique index on invite_token for lookups
    op.create_index("ix_idea_shares_invite_token", "idea_shares", ["invite_token"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_idea_shares_invite_token", table_name="idea_shares")
    op.drop_index("uq_idea_shares_idea_user", table_name="idea_shares")

    op.alter_column(
        "idea_shares",
        "user_id",
        existing_type=sa.String(),
        nullable=False,
    )

    op.drop_column("idea_shares", "invite_token")
    op.drop_column("idea_shares", "guest_email")
    op.drop_column("idea_shares", "guest_display_name")

    op.create_unique_constraint("uq_idea_user", "idea_shares", ["idea_id", "user_id"])
