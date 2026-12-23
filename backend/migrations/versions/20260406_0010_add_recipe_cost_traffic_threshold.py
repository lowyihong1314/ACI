"""add recipe cost traffic threshold

Revision ID: 20260406_0010
Revises: 20260406_0009
Create Date: 2026-04-06 15:10:00
"""

from alembic import op
import sqlalchemy as sa


revision = "20260406_0010"
down_revision = "20260406_0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "product_recipe",
        sa.Column("cost_traffic_threshold_rm", sa.Numeric(12, 3), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("product_recipe", "cost_traffic_threshold_rm")
