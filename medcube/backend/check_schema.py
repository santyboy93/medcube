"""Verify every model's columns exist in the DB; report any missing."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from app.database import engine
from app.models import user, medicine, order, prescription, offer, store, support, wishlist
from sqlalchemy import inspect

insp = inspect(engine)
missing_total = 0
for mapper in inspect(engine).get_schema_names() if False else []:
    pass

# Iterate over all tables defined in metadata
from app.database import Base
for table in Base.metadata.tables.values():
    tname = table.name
    try:
        existing = {c["name"] for c in insp.get_columns(tname)}
    except Exception:
        print(f"[MISSING TABLE] {tname}")
        missing_total += 1
        continue
    for col in table.columns:
        if col.name not in existing:
            print(f"[MISSING COL] {tname}.{col.name}")
            missing_total += 1

if missing_total == 0:
    print("[OK] All model columns exist in the database.")
else:
    print(f"[!] {missing_total} missing item(s).")
