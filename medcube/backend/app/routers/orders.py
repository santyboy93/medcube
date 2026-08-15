import random, string
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import select
from typing import Optional
from app.database import get_db
from app.auth.jwt import get_current_user
from app.models.user import User
from app.models.order import Order, OrderItem, OrderStatus, PaymentMethod, OrderPatient, DeliveryAddress
from app.models.medicine import Medicine, MedicineVariant
from app.models.offer import Offer
from app.models.wishlist import Wishlist
from app.models.promo import GlobalPromo
from app.schemas.schemas import OrderCreate, OrderOut
from app.utils.notifications import create_notification, create_notification_for_admins
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/orders", tags=["Orders"])


def gen_tracking_id():
    suffix = "".join(random.choices(string.digits, k=4))
    return f"MC-{suffix}-RX"


@router.post("")
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Empty cart
    if not order_data.items:
        raise HTTPException(status_code=400, detail="Cannot place an order with an empty cart.")

    # Validate payment method
    try:
        pm = PaymentMethod(order_data.payment_method)
    except ValueError:
        pm = PaymentMethod.cash

    subtotal = 0.0
    order_items = []
    admin_notifs = []
    user_notifs = []  # list of (user_id, type, title, message, link)

    for item in order_data.items:
        # Negative price
        if item.unit_price < 0:
            raise HTTPException(status_code=400, detail="Price cannot be negative.")
        # Quantity bounds
        if item.quantity < 1:
            raise HTTPException(status_code=400, detail="Quantity must be at least 1.")

        # Lock the stock row so concurrent orders can't over-sell this unit.
        medicine = db.scalars(
            select(Medicine).where(Medicine.id == item.medicine_id).with_for_update()
        ).first()
        if not medicine:
            raise HTTPException(status_code=404, detail=f"Medicine id {item.medicine_id} not found.")
        available = medicine.stock_qty

        if item.variant_id:
            variant = db.scalars(
                select(MedicineVariant).where(MedicineVariant.id == item.variant_id).with_for_update()
            ).first()
            if not variant:
                raise HTTPException(status_code=404, detail=f"Variant id {item.variant_id} not found.")
            available = variant.stock_qty

        if available < 0:
            raise HTTPException(status_code=400, detail=f"Invalid stock for {medicine.name}.")
        if available <= 0:
            raise HTTPException(status_code=400, detail=f"{medicine.name} is out of stock.")
        if item.quantity > available:
            raise HTTPException(status_code=400, detail=f"Only {available} unit(s) of {medicine.name} available.")

        # Reserve stock atomically (prevents overselling under concurrent requests).
        new_stock = available - item.quantity
        if item.variant_id:
            variant.stock_qty = new_stock
        else:
            medicine.stock_qty = new_stock

        line_total = round(item.unit_price * item.quantity, 2)
        subtotal += line_total
        order_items.append((medicine.id, item.variant_id, item.quantity, item.unit_price, line_total))

        # Stock-driven notifications.
        if new_stock <= 0:
            admin_notifs.append(("out_of_stock", "Out of stock",
                                  f"{medicine.name} is now out of stock.", "/admin/inventory"))
            # Notify users who wishlisted this medicine.
            for wu in db.query(Wishlist).filter(Wishlist.medicine_id == medicine.id).all():
                user_notifs.append((
                    wu.user_id, "wishlist_stockout", "Item out of stock",
                    f"{medicine.name}, on your wishlist, is now out of stock.", "/orders",
                ))
        elif new_stock <= 10:
            admin_notifs.append(("low_stock", "Low stock",
                                   f"{medicine.name} is running low ({new_stock} left).", "/admin/inventory"))

    # Promo code validation + discount.
    # Offer items are already sold at a discounted price, so the promo code
    # discount applies ONLY to the non-offer portion of the cart.
    discount_amount = 0.0
    promo_code_used = None
    if order_data.promo_code:
        promo = db.query(GlobalPromo).filter(GlobalPromo.active.is_(True)).first()
        if (
            not promo
            or not promo.code
            or promo.code.strip().lower() != order_data.promo_code.strip().lower()
        ):
            raise HTTPException(status_code=400, detail="Promo code is invalid or inactive.")
        promo_code_used = promo.code
        pct = promo.discount_pct
        # Base the discount on non-offer items only.
        non_offer_subtotal = sum(
            round(it.unit_price * it.quantity, 2)
            for it in order_data.items
            if not it.is_offer
        )
        if pct and non_offer_subtotal > 0:
            discount_amount = round(non_offer_subtotal * (pct / 100), 2)

    taxable_subtotal = max(subtotal - discount_amount, 0.0)
    tax = round(taxable_subtotal * 0.18, 2)
    total = round(taxable_subtotal + tax, 2)

    order = Order(
        user_id=current_user.id,
        tracking_id=gen_tracking_id(),
        payment_method=pm,
        subtotal=subtotal,
        tax=tax,
        total_amount=total,
        promo_code=promo_code_used,
        discount_amount=discount_amount,
    )
    db.add(order)
    db.flush()

    for medicine_id, variant_id, quantity, unit_price, line_total in order_items:
        db.add(OrderItem(
            order_id=order.id,
            medicine_id=medicine_id,
            variant_id=variant_id,
            quantity=quantity,
            unit_price=unit_price,
            total_price=line_total,
        ))

    db.add(OrderPatient(order_id=order.id, **order_data.patient.model_dump()))
    db.add(DeliveryAddress(order_id=order.id, **order_data.delivery.model_dump()))

    admin_notifs.append(("new_order", "New order received",
                         f"Order #{order.tracking_id} for ₹{total:.2f} was placed.", "/admin/orders"))

    db.commit()
    db.refresh(order)

    # Explicitly load relationships
    db.refresh(order)

    # Dispatch notifications (after commit so order exists).
    for ntype, title, message, link in admin_notifs:
        create_notification_for_admins(db, ntype, title, message, link)
    for uid, ntype, title, message, link in user_notifs:
        create_notification(db, uid, ntype, title, message, link)
    db.commit()

    # Build response manually to avoid serialization issues
    items_out = []
    for it in order.items:
        med_out = None
        if it.medicine:
            med_out = {
                "id": it.medicine.id,
                "name": it.medicine.name,
                "category": it.medicine.category,
                "description": it.medicine.description,
                "base_price": it.medicine.base_price,
                "stock_qty": it.medicine.stock_qty,
                "requires_prescription": it.medicine.requires_prescription,
                "manufacturer": it.medicine.manufacturer,
                "tax_percentage": it.medicine.tax_percentage,
                "variants": [],
            }
        items_out.append({
            "id": it.id,
            "medicine_id": it.medicine_id,
            "variant_id": it.variant_id,
            "quantity": it.quantity,
            "unit_price": it.unit_price,
            "total_price": it.total_price,
            "medicine": med_out,
        })

    patient_out = None
    if order.patient:
        patient_out = {
            "patient_name": order.patient.patient_name,
            "age": order.patient.age,
            "gender": order.patient.gender,
            "doctor_name": order.patient.doctor_name,
            "hospital_name": order.patient.hospital_name,
        }

    delivery_out = None
    if order.delivery:
        delivery_out = {
            "full_address": order.delivery.full_address,
            "city": order.delivery.city,
            "pincode": order.delivery.pincode,
            "instructions": order.delivery.instructions,
        }

    return {
        "id": order.id,
        "tracking_id": order.tracking_id,
        "status": order.status.value if hasattr(order.status, 'value') else order.status,
        "payment_method": order.payment_method.value if hasattr(order.payment_method, 'value') else order.payment_method,
        "subtotal": order.subtotal,
        "tax": order.tax,
        "total_amount": order.total_amount,
        "promo_code": order.promo_code,
        "discount_amount": order.discount_amount,
        "created_at": order.created_at,
        "customer_email": current_user.email,
        "items": items_out,
        "patient": patient_out,
        "delivery": delivery_out,
    }


@router.get("", response_model=list[OrderOut])
def list_orders(
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Order).filter(Order.user_id == current_user.id)
    if status:
        q = q.filter(Order.status == status)
    return q.order_by(Order.created_at.desc()).all()


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id, Order.user_id == current_user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.patch("/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id, Order.user_id == current_user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status in (OrderStatus.delivered, OrderStatus.cancelled, OrderStatus.refunded, OrderStatus.returned, OrderStatus.refund_requested):
        raise HTTPException(status_code=400, detail="Cannot cancel this order")
    order.status = OrderStatus.cancelled
    db.commit()
    db.refresh(order)
    return order

@router.patch("/{order_id}/refund", response_model=OrderOut)
def request_refund(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id, Order.user_id == current_user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == OrderStatus.refunded:
        raise HTTPException(status_code=400, detail="Refund already processed")
    if order.status not in (OrderStatus.delivered,):
        raise HTTPException(status_code=400, detail="Only delivered orders can have refunds requested")
    order.status = OrderStatus.refund_requested
    db.commit()
    db.refresh(order)
    return order

@router.patch("/{order_id}/return", response_model=OrderOut)
def request_return(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id, Order.user_id == current_user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == OrderStatus.returned:
        raise HTTPException(status_code=400, detail="Return already processed")
    if order.status not in (OrderStatus.delivered, OrderStatus.refunded):
        raise HTTPException(status_code=400, detail="Only delivered or refunded orders can be returned")
    order.status = OrderStatus.returned
    db.commit()
    db.refresh(order)
    return order
