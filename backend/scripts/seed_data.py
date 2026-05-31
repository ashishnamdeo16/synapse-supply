#!/usr/bin/env python3
"""Seed sample inventory and supplier data for development."""

import uuid
from decimal import Decimal

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.inventory import InventoryItem
from app.models.supplier import Supplier
from app.models.user import User

SAMPLE_INVENTORY = [
    ("Widget Pro", "WP-001", "Electronics", 150, 24.99, 30),
    ("Steel Bolts", "SB-002", "Hardware", 500, 0.45, 100),
    ("Office Chair", "OC-003", "Furniture", 45, 189.99, 15),
    ("USB-C Cable", "UC-004", "Electronics", 300, 12.50, 50),
    ("Safety Gloves", "SG-005", "Safety", 200, 8.75, 40),
    ("LED Panel", "LP-006", "Electronics", 8, 45.00, 20),
    ("Packaging Tape", "PT-007", "Supplies", 1000, 3.25, 200),
    ("Industrial Lubricant", "IL-008", "Chemicals", 60, 32.00, 15),
]

SAMPLE_SUPPLIERS = [
    ("GlobalTech Supplies", "sales@globaltech.com", "USA", 5, 92.5),
    ("EuroParts GmbH", "info@europarts.de", "Germany", 12, 88.0),
    ("AsiaSource Ltd", "contact@asiasource.cn", "China", 21, 75.5),
    ("QuickShip Inc", "orders@quickship.com", "USA", 3, 95.0),
    ("BudgetParts Co", "support@budgetparts.com", "Mexico", 14, 62.0),
]


def seed_for_user(db: Session, user: User) -> None:
    existing = db.query(InventoryItem).filter(InventoryItem.user_id == user.id).count()
    if existing > 0:
        print(f"User {user.email} already has data, skipping.")
        return

    for name, sku, cat, qty, cost, reorder in SAMPLE_INVENTORY:
        db.add(InventoryItem(
            user_id=user.id,
            product_name=name,
            sku=sku,
            category=cat,
            quantity=qty,
            unit_cost=Decimal(str(cost)),
            reorder_point=reorder,
        ))

    for name, email, country, lead, reliability in SAMPLE_SUPPLIERS:
        db.add(Supplier(
            user_id=user.id,
            name=name,
            email=email,
            country=country,
            lead_time_days=lead,
            reliability_score=Decimal(str(reliability)),
        ))

    db.commit()
    print(f"Seeded data for {user.email}")


def main():
    db = SessionLocal()
    try:
        users = db.query(User).all()
        if not users:
            print("No users found. Sign up first, then run this script.")
            return
        for user in users:
            seed_for_user(db, user)
    finally:
        db.close()


if __name__ == "__main__":
    main()
