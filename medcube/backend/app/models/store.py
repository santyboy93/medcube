from sqlalchemy import Column, Integer, String, Float, Boolean, Time, Enum
import enum
from app.database import Base


class StoreType(str, enum.Enum):
    pharmacy = "pharmacy"
    hospital = "hospital"


class Store(Base):
    __tablename__ = "stores"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    store_type = Column(Enum(StoreType), nullable=False, default=StoreType.pharmacy)
    address = Column(String(500), nullable=False)
    city = Column(String(100), nullable=False)
    pincode = Column(String(20), nullable=True)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    phone = Column(String(30), nullable=True)
    opens_at = Column(String(10), nullable=True)   # "09:00"
    closes_at = Column(String(10), nullable=True)  # "22:00"
    specialty = Column(String(200), nullable=True)   # for hospitals
    distance_km = Column(Float, nullable=True)       # computed dynamically
