from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text
from datetime import datetime, timezone
from app.database import Base


class Offer(Base):
    __tablename__ = "offers"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=False)
    discount_pct = Column(Float, nullable=True)
    coupon_code = Column(String(50), nullable=True)
    offer_type = Column(String(50), default="percent")  # percent | bogo | bundle
    original_price = Column(Float, nullable=True)
    sale_price = Column(Float, nullable=True)
    image_url = Column(String(500), nullable=True)
    product_name = Column(String(255), nullable=True)
    product_subtitle = Column(String(255), nullable=True)
    in_stock = Column(Boolean, default=True)
    valid_until = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    quantity = Column(Integer, default=1)
