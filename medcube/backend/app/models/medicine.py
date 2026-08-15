from sqlalchemy import Column, Integer, String, Float, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Medicine(Base):
    __tablename__ = "medicines"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    category = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    base_price = Column(Float, nullable=False)
    stock_qty = Column(Integer, default=100)
    requires_prescription = Column(Boolean, default=False)
    manufacturer = Column(String(200), nullable=True)
    tax_percentage = Column(Float, default=18.0)

    variants = relationship("MedicineVariant", back_populates="medicine")
    order_items = relationship("OrderItem", back_populates="medicine")


class MedicineVariant(Base):
    __tablename__ = "medicine_variants"

    id = Column(Integer, primary_key=True, index=True)
    medicine_id = Column(Integer, ForeignKey("medicines.id"), nullable=False)
    dosage = Column(String(50), nullable=False)      # e.g. "500mg"
    form = Column(String(50), nullable=False)         # e.g. "Capsule", "Tablet"
    price = Column(Float, nullable=False)
    stock_qty = Column(Integer, default=50)

    medicine = relationship("Medicine", back_populates="variants")
    order_items = relationship("OrderItem", back_populates="variant")
