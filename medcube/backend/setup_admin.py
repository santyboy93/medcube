"""One-time setup: add `role` column to users (if missing) and create an admin account."""
import sqlalchemy
from sqlalchemy import inspect, text
from app.database import engine
from app.models.user import User
from app.models import medicine, order, prescription, offer, store, support, wishlist
from app.auth.jwt import hash_password
from sqlalchemy.orm import sessionmaker

SessionLocal = sessionmaker(bind=engine)
db = SessionLocal()

# 1. Add role column if it does not exist
insp = inspect(engine)
existing_cols = [c["name"] for c in insp.get_columns("users")]
if "role" not in existing_cols:
    with engine.connect() as conn:
        conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'customer'"))
        conn.commit()
    print("Added 'role' column to users table.")
else:
    print("'role' column already present.")

# 1b. Add tax_percentage column to medicines if it does not exist
med_cols = [c["name"] for c in insp.get_columns("medicines")]
if "tax_percentage" not in med_cols:
    with engine.connect() as conn:
        conn.execute(text("ALTER TABLE medicines ADD COLUMN tax_percentage FLOAT NOT NULL DEFAULT 18.0"))
        conn.commit()
    print("Added 'tax_percentage' column to medicines table.")
else:
    print("'tax_percentage' column already present.")

# 1c. Add quantity column to offers if it does not exist
off_cols = [c["name"] for c in insp.get_columns("offers")]
if "quantity" not in off_cols:
    with engine.connect() as conn:
        conn.execute(text("ALTER TABLE offers ADD COLUMN quantity INTEGER NOT NULL DEFAULT 1"))
        conn.commit()
    print("Added 'quantity' column to offers table.")
else:
    print("'quantity' column already present.")

# 2. Create / ensure admin account
ADMIN_EMAIL = "admin@medcube.com"
ADMIN_PASSWORD = "admin123"
admin = db.query(User).filter(User.email == ADMIN_EMAIL).first()
if not admin:
    admin = User(
        email=ADMIN_EMAIL,
        password_hash=hash_password(ADMIN_PASSWORD),
        first_name="Admin",
        last_name="MedCube",
        phone="0000000000",
        city="Bengaluru",
        role="admin",
    )
    db.add(admin)
    db.commit()
    print(f"Created admin user -> {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
else:
    admin.role = "admin"
    db.commit()
    print("Admin user already exists; ensured role=admin.")

db.close()
print("Done.")
