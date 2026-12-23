from datetime import datetime

from backend.models.db import db


class ProductRecipe(db.Model):
    __tablename__ = "product_recipe"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("product.id"), nullable=False, unique=True, index=True)
    recipe_name = db.Column(db.String(255), nullable=False)
    batch_size_kg = db.Column(db.Numeric(12, 3), nullable=False, default=2000)
    exchange_rate = db.Column(db.Numeric(10, 4), nullable=False, default=4.1)
    cost_traffic_threshold_rm = db.Column(db.Numeric(12, 3), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    product = db.relationship("Product", back_populates="recipe")
    items = db.relationship(
        "ProductRecipeItem",
        back_populates="recipe",
        cascade="all, delete-orphan",
        order_by="ProductRecipeItem.sort_order.asc(), ProductRecipeItem.id.asc()",
    )

    def to_dict(self):
        return {
            "id": self.id,
            "product_id": self.product_id,
            "recipe_name": self.recipe_name,
            "batch_size_kg": float(self.batch_size_kg or 0),
            "exchange_rate": float(self.exchange_rate or 0),
            "notes": self.notes,
            "items": [item.to_dict() for item in self.items],
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
