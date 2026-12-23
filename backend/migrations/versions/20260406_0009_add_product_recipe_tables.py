"""add product recipe tables

Revision ID: 20260406_0009
Revises: 20260406_0008
Create Date: 2026-04-06 12:15:00
"""

from alembic import op
import sqlalchemy as sa


revision = "20260406_0009"
down_revision = "20260406_0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "product_recipe",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("recipe_name", sa.String(length=255), nullable=False),
        sa.Column("batch_size_kg", sa.Numeric(12, 3), nullable=False, server_default="2000"),
        sa.Column("exchange_rate", sa.Numeric(10, 4), nullable=False, server_default="4.1"),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["product_id"], ["product.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("product_id"),
        mysql_charset="utf8mb4",
        mysql_collate="utf8mb4_unicode_ci",
        mysql_engine="InnoDB",
    )
    op.create_index("ix_product_recipe_product_id", "product_recipe", ["product_id"], unique=False)

    op.create_table(
        "product_recipe_item",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("recipe_id", sa.Integer(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("component_group", sa.String(length=40), nullable=True),
        sa.Column("material_name", sa.String(length=120), nullable=False),
        sa.Column("assay_percent", sa.Numeric(10, 3), nullable=True),
        sa.Column("qty_kg_per_mt", sa.Numeric(12, 3), nullable=False, server_default="0"),
        sa.Column("unit_price_rm_delivered", sa.Numeric(12, 3), nullable=True),
        sa.Column("unit_price_cfr", sa.Numeric(12, 3), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["recipe_id"], ["product_recipe.id"]),
        sa.PrimaryKeyConstraint("id"),
        mysql_charset="utf8mb4",
        mysql_collate="utf8mb4_unicode_ci",
        mysql_engine="InnoDB",
    )
    op.create_index("ix_product_recipe_item_recipe_id", "product_recipe_item", ["recipe_id"], unique=False)
    op.create_index("ix_product_recipe_item_component_group", "product_recipe_item", ["component_group"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_product_recipe_item_component_group", table_name="product_recipe_item")
    op.drop_index("ix_product_recipe_item_recipe_id", table_name="product_recipe_item")
    op.drop_table("product_recipe_item")

    op.drop_index("ix_product_recipe_product_id", table_name="product_recipe")
    op.drop_table("product_recipe")
