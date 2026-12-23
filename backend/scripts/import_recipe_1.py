import os
import re
import sys
from pathlib import Path

from openpyxl import load_workbook

CURRENT_DIR = os.path.abspath(os.path.dirname(__file__))
BACKEND_DIR = os.path.dirname(CURRENT_DIR)
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)

if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend import create_app
from backend.models import Product
from backend.services.production_service import save_product_recipe


RECIPE_PATH = Path(PROJECT_ROOT) / "recipe 1.xlsx"
MATCH_TOKENS = ("9", "6", "18", "zeolite", "0.5", "mgo")


def _normalize_text(value):
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def parse_recipe_workbook():
    workbook = load_workbook(RECIPE_PATH, data_only=True)
    sheet = workbook[workbook.sheetnames[0]]

    recipe_name = _normalize_text(sheet["B3"].value)
    batch_size_kg = float(sheet["G3"].value or 2000)

    exchange_rate = None
    for row in range(5, sheet.max_row + 1):
        value = sheet[f"G{row}"].value
        if value not in (None, ""):
            exchange_rate = float(value)
            break
    if exchange_rate is None:
        exchange_rate = 4.1

    items = []
    for row in range(5, sheet.max_row + 1):
        material_name = _normalize_text(sheet[f"C{row}"].value)
        qty_kg_per_mt = sheet[f"E{row}"].value
        if not material_name or qty_kg_per_mt in (None, ""):
            continue

        items.append(
            {
                "component_group": _normalize_text(sheet[f"B{row}"].value),
                "material_name": material_name,
                "assay_percent": sheet[f"D{row}"].value,
                "qty_kg_per_mt": qty_kg_per_mt,
                "unit_price_rm_delivered": sheet[f"H{row}"].value,
                "unit_price_cfr": sheet[f"J{row}"].value,
            }
        )

    return {
        "recipe_name": recipe_name,
        "batch_size_kg": batch_size_kg,
        "exchange_rate": exchange_rate,
        "notes": f"Imported from {RECIPE_PATH.name}",
        "items": items,
    }


def score_product(product: Product) -> int:
    haystack = " ".join(
        filter(
            None,
            [
                product.part_code,
                product.description,
                product.product_class,
                product.warehouse_code,
            ],
        )
    ).lower()
    return sum(1 for token in MATCH_TOKENS if token in haystack)


def select_target_products():
    products = Product.query.all()
    scored = [(score_product(product), product) for product in products]
    best_score = max((score for score, _ in scored), default=0)
    if best_score <= 0:
        raise RuntimeError("Unable to find a matching product for recipe 1.xlsx")

    targets = [product for score, product in scored if score == best_score]
    return best_score, sorted(targets, key=lambda product: product.id)


def import_recipe_1():
    if not RECIPE_PATH.exists():
        raise FileNotFoundError(f"Missing recipe workbook: {RECIPE_PATH}")

    payload = parse_recipe_workbook()
    best_score, targets = select_target_products()

    imported = []
    for product in targets:
        save_product_recipe(product.id, payload)
        imported.append(
            {
                "id": product.id,
                "part_code": product.part_code,
                "description": product.description,
                "warehouse_code": product.warehouse_code,
            }
        )

    return best_score, payload, imported


def main():
    app = create_app("development")
    with app.app_context():
        best_score, payload, imported = import_recipe_1()
        print(f"Imported recipe: {payload['recipe_name']}")
        print(f"Batch size kg: {payload['batch_size_kg']}")
        print(f"Exchange rate: {payload['exchange_rate']}")
        print(f"Item rows: {len(payload['items'])}")
        print(f"Best product match score: {best_score}")
        print("Imported to products:")
        for product in imported:
            print(
                f"- id={product['id']} part_code={product['part_code']} "
                f"warehouse={product['warehouse_code']} description={product['description']}"
            )


if __name__ == "__main__":
    main()
