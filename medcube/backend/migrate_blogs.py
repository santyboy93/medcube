"""Migration: add `content` column to blogs table if missing.

Run from backend dir:  .\\venv\\Scripts\\python.exe migrate_blogs.py
"""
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
        if not column_exists(db, "blogs", "content"):
            db.execute(text("ALTER TABLE blogs ADD COLUMN content TEXT"))
            db.commit()
            print("Added column `content` to blogs.")
        else:
            print("Column `content` already exists.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
