from sqlalchemy import Column, Integer, String, Float, Boolean
from app.database import Base


class GlobalPromo(Base):
    """A single, globally-configurable promo/coupon (not product specific)."""

    __tablename__ = "global_promo"

    id = Column(Integer, primary_key=True)
    code = Column(String(50), nullable=False, default="MEDCUBE20")
    discount_pct = Column(Float, nullable=False, default=20.0)
    active = Column(Boolean, default=True)
