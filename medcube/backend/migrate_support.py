"""
Adds any missing columns to the support_tickets table so it matches the
current model (conversation, updated_at). Idempotent and safe to re-run.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from app.database import engine
from sqlalchemy import inspect, text

insp = inspect(engine)
existing = {c["name"] for c in insp.get_columns("support_tickets")}

additions = {
    "conversation": "TEXT NULL",
    "updated_at": "DATETIME NULL",
}

with engine.connect() as conn:
    for col, ddl in additions.items():
        if col not in existing:
            conn.execute(text(f"ALTER TABLE support_tickets ADD COLUMN {col} {ddl}"))
            conn.commit()
            print(f"Added '{col}' to support_tickets.")
        else:
            print(f"'{col}' already present.")

print("[OK] support_tickets schema is up to date.")
