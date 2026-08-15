from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database import Base, engine
from app.models import user, medicine, order, prescription, offer, store, support, wishlist, notification, cart, promo

# Ensure PrescriptionItem is registered for create_all
from app.models.prescription import PrescriptionItem  # noqa: F401

from app.routers import auth, medicines, orders, prescriptions, offers, stores, profile, support as support_router, wishlist as wishlist_router, admin as admin_router, notifications as notifications_router, cart as cart_router

# Create all tables
Base.metadata.create_all(bind=engine)


# Ensure upload directory exists
os.makedirs("uploads", exist_ok=True)

app = FastAPI(
    title="MedCube API",
    description="Full-stack healthcare platform API",
    version="1.0.0",
)

# CORS — allow React dev server (any localhost / 127.0.0.1 origin on any port)
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploaded prescriptions
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include all routers
app.include_router(auth.router)
app.include_router(medicines.router)
app.include_router(orders.router)
app.include_router(prescriptions.router)
app.include_router(offers.router)
app.include_router(stores.router)
app.include_router(profile.router)
app.include_router(support_router.router)
app.include_router(wishlist_router.router)
app.include_router(admin_router.router)
app.include_router(notifications_router.router)
app.include_router(cart_router.router)


@app.on_event("startup")
def seed_global_promo():
    """Ensure a single global promo row exists so coupons work out of the box."""
    from app.models.promo import GlobalPromo
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        if not db.query(GlobalPromo).first():
            db.add(GlobalPromo(id=1, code="MEDCUBE20", discount_pct=20.0, active=True))
            db.commit()
    finally:
        db.close()


@app.get("/")
def root():
    return {"message": "MedCube API is running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}