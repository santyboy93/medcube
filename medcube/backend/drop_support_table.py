"""
Drops the old support_tickets table so it gets recreated with the new
'conversation' column on next backend start. Run from the backend folder:

    .\venv\Scripts\Activate.ps1
    python drop_support_table.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    conn.execute(text("DROP TABLE IF EXISTS support_tickets"))
    conn.commit()

print("[OK] Dropped 'support_tickets'. Restart the backend to recreate it.")
