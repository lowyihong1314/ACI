from datetime import datetime

from backend.models.db import db


class ProductRecipeItem(db.Model):
    __tablename__ = "product_recipe_item"

    id = db.Column(db.Integer, primary_key=True)
    recipe_id = db.Column(db.Integer, db.ForeignKey("product_recipe.id"), nullable=False, index=True)
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    component_group = db.Column(db.String(40), nullable=True, index=True)
    material_name = db.Column(db.String(120), nullable=False)
    assay_percent = db.Column(db.Numeric(10, 3), nullable=True)
    qty_kg_per_mt = db.Column(db.Numeric(12, 3), nullable=False, default=0)
    unit_price_rm_delivered = db.Column(db.Numeric(12, 3), nullable=True)
    unit_price_cfr = db.Column(db.Numeric(12, 3), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    recipe = db.relationship("ProductRecipe", back_populates="items")

    def to_dict(self):
        return {
            "id": self.id,
            "recipe_id": self.recipe_id,
            "sort_order": self.sort_order,
            "component_group": self.component_group,
            "material_name": self.material_name,
            "assay_percent": float(self.assay_percent) if self.assay_percent is not None else None,
            "qty_kg_per_mt": float(self.qty_kg_per_mt or 0),
            "unit_price_rm_delivered": float(self.unit_price_rm_delivered)
            if self.unit_price_rm_delivered is not None
            else None,
            "unit_price_cfr": float(self.unit_price_cfr) if self.unit_price_cfr is not None else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
