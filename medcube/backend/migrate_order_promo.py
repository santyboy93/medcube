"""Migration: add promo_code + discount_amount columns to orders."""
from app.database import SessionLocal
from sqlalchemy import text


def column_exists(db, table, column):
    rows = db.execute(text(
        "SELECT COUNT(*) FROM information_schema.columns "
        "WHERE table_schema = DATABASE() AND table_name = :t AND column_name = :c"
    ), {"t": table, "c": column}).scalar()
    return rows > 0


def main():
    db = SessionLocal()
    try:
        if not column_exists(db, "orders", "promo_code"):
            db.execute(text("ALTER TABLE orders ADD COLUMN promo_code VARCHAR(50)"))
        if not column_exists(db, "orders", "discount_amount"):
            db.execute(text("ALTER TABLE orders ADD COLUMN discount_amount FLOAT DEFAULT 0"))
        db.commit()
        print("Order promo columns ensured.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
