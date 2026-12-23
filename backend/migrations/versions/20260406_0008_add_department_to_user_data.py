"""add department to user data

Revision ID: 20260406_0008
Revises: 20260317_0007
Create Date: 2026-04-06 11:45:00
"""

from alembic import op
import sqlalchemy as sa


revision = "20260406_0008"
down_revision = "20260317_0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "user_data",
        sa.Column(
            "department",
            sa.String(length=40),
            nullable=False,
            server_default="Purchase",
        ),
    )


def downgrade() -> None:
    op.drop_column("user_data", "department")
