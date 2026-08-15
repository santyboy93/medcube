import datetime
from collections import Counter

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.jwt import require_admin
from app.models.user import User
from app.models.order import Order, OrderStatus
from app.models.medicine import Medicine, MedicineVariant
from app.models.offer import Offer
from app.models.support import SupportTicket, TicketStatus
from app.models.prescription import Prescription, PrescriptionStatus, PrescriptionItem
from app.models.promo import GlobalPromo
from app.models.medicine import Medicine, MedicineVariant
from app.schemas.schemas import (
    ProductCreate,
    AdminDashboardOut,
    OrderOut,
    MedicineOut,
    OrderStatusUpdate,
    TicketReply,
    TicketStatusUpdate,
    TicketOut,
    OfferOut,
    AdminOfferCreate,
    UserAdminOut,
    UserAdminUpdate,
    PrescriptionUpdate,
    PrescriptionOut,
    PrescriptionItemCreate,
    PrescriptionItemOut,
)

import json

from app.utils.notifications import create_notification, create_notification_for_admins, create_notification_for_all_users

from pydantic import BaseModel


class MaintenanceNotice(BaseModel):
    title: str = "Scheduled Maintenance"
    message: str


def _parse_conversation(ticket):
    if not ticket.conversation:
        return []
    try:
        return json.loads(ticket.conversation)
    except Exception:
        return []

router = APIRouter(prefix="/api/admin", tags=["Admin"])

PENDING_STATUSES = {"accepted", "approved", "shipped", "out_for_delivery"}


@router.get("/dashboard", response_model=AdminDashboardOut)
def dashboard(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    orders = db.query(Order).all()
    non_cancelled = [o for o in orders if o.status != "cancelled"]
    total_revenue = sum(o.total_amount for o in non_cancelled)
    total_orders = len(orders)
    pending_orders = len([o for o in orders if o.status in PENDING_STATUSES])
    delivered_orders = len([o for o in orders if o.status == "delivered"])
    cancelled_orders = len([o for o in orders if o.status == "cancelled"])

    status_breakdown = [
        {"status": s, "count": c} for s, c in Counter(o.status for o in orders).items()
    ]

    medicines = db.query(Medicine).all()
    out_of_stock = [m for m in medicines if m.stock_qty <= 0]
    low_stock = [m for m in medicines if 0 < m.stock_qty <= 10]

    cat_rev = {}
    for o in non_cancelled:
        for it in o.items:
            cat = it.medicine.category if it.medicine else "Unknown"
            cat_rev[cat] = cat_rev.get(cat, 0) + (it.total_price or 0)
    category_sales = [
        {"category": k, "revenue": round(v, 2)}
        for k, v in sorted(cat_rev.items(), key=lambda x: -x[1])
    ]

    customers_count = db.query(User).filter(User.role != "admin").count()
    recent_orders = db.query(Order).order_by(Order.created_at.desc()).limit(8).all()
    out_of_stock_items = out_of_stock[:10]

    return AdminDashboardOut(
        total_revenue=round(total_revenue, 2),
        total_orders=total_orders,
        pending_orders=pending_orders,
        delivered_orders=delivered_orders,
        cancelled_orders=cancelled_orders,
        out_of_stock_count=len(out_of_stock),
        low_stock_count=len(low_stock),
        customers_count=customers_count,
        status_breakdown=status_breakdown,
        category_sales=category_sales,
        recent_orders=recent_orders,
        out_of_stock_items=out_of_stock_items,
    )


@router.post("/products", response_model=MedicineOut)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if payload.base_price < 0:
        raise HTTPException(status_code=400, detail="Price cannot be negative.")
    if payload.stock_qty < 0:
        raise HTTPException(status_code=400, detail="Stock cannot be negative.")

    medicine = Medicine(
        name=payload.name,
        category=payload.category,
        description=payload.description,
        base_price=payload.base_price,
        stock_qty=payload.stock_qty,
        requires_prescription=payload.requires_prescription,
        manufacturer=payload.manufacturer,
        tax_percentage=payload.tax_percentage,
    )
    db.add(medicine)
    db.flush()

    for v in payload.variants:
        if v.price < 0 or v.stock_qty < 0:
            raise HTTPException(status_code=400, detail="Variant price/stock cannot be negative.")
        db.add(MedicineVariant(
            medicine_id=medicine.id,
            dosage=v.dosage,
            form=v.form,
            price=v.price,
            stock_qty=v.stock_qty,
        ))

    if payload.offer:
        off = payload.offer
        sale_price = off.sale_price
        if sale_price is None and off.discount_pct is not None:
            sale_price = round(payload.base_price * (1 - off.discount_pct / 100), 2)
        db.add(Offer(
            title=off.title,
            description=off.description,
            category=payload.category,
            discount_pct=off.discount_pct,
            coupon_code=off.coupon_code,
            offer_type=off.offer_type,
            original_price=payload.base_price,
            sale_price=sale_price,
            image_url=off.image_url,
            product_name=payload.name,
            product_subtitle=off.product_subtitle,
            in_stock=payload.stock_qty > 0,
        ))

    db.commit()
    db.refresh(medicine)
    return medicine


# ── Order management (admin) ─────────────────────────────────
@router.get("/orders", response_model=list[OrderOut])
def list_all_orders(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    orders = db.query(Order).order_by(Order.created_at.desc()).all()
    for o in orders:
        o.customer_email = o.user.email if o.user else None
    return orders


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if payload.status not in [s.value for s in OrderStatus]:
        raise HTTPException(status_code=400, detail="Invalid order status.")
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    order.status = OrderStatus(payload.status)
    db.commit()
    db.refresh(order)
    order.customer_email = order.user.email if order.user else None

    # Notify the customer about the status change.
    if order.user:
        label = payload.status.replace("_", " ")
        create_notification(
            db, order.user.id, "order_status",
            f"Order {order.tracking_id} updated",
            f"Your order is now {label}.", f"/order-tracking/{order.id}",
        )
    # A refund request is an escalation the admin should see.
    if payload.status == "refund_requested":
        create_notification_for_admins(
            db, "return_request", "Return/refund requested",
            f"Order {order.tracking_id} has a new refund request.", "/admin/orders",
        )
    db.commit()
    return order


# ── Ticket management (admin) ───────────────────────────────
@router.get("/tickets", response_model=list[TicketOut])
def admin_list_tickets(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    tickets = db.query(SupportTicket).order_by(SupportTicket.created_at.desc()).all()
    result = []
    for t in tickets:
        t.conversation = _parse_conversation(t)
        t.user_email = t.user.email if t.user else None
        t.user_name = f"{t.user.first_name} {t.user.last_name}" if t.user else None
        result.append(t)
    return result


@router.post("/tickets/{ticket_id}/reply", response_model=TicketOut)
def admin_reply_ticket(
    ticket_id: int,
    body: TicketReply,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    t = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    conv = _parse_conversation(t)
    conv.append({
        "sender": "admin",
        "message": body.message,
        "at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    })
    t.conversation = json.dumps(conv)
    t.updated_at = datetime.datetime.now(datetime.timezone.utc)
    db.commit()
    db.refresh(t)

    # Notify the ticket owner that support replied.
    create_notification(
        db, t.user_id, "ticket_reply",
        "New reply on your support ticket",
        f"Support replied to '{t.subject}'.", f"/support",
    )
    db.commit()

    # Return a dict (conversation as list) — never assign a list back to the
    # ORM column, otherwise the next flush would try to persist it and 500.
    return {
        "id": t.id,
        "subject": t.subject,
        "message": t.message,
        "status": t.status.value if hasattr(t.status, "value") else t.status,
        "conversation": conv,
        "created_at": t.created_at,
        "user_id": t.user_id,
        "user_email": t.user.email if t.user else None,
        "user_name": f"{t.user.first_name} {t.user.last_name}" if t.user else None,
    }


@router.patch("/tickets/{ticket_id}", response_model=TicketOut)
def admin_update_ticket_status(
    ticket_id: int,
    body: TicketStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    t = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    try:
        t.status = TicketStatus(body.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status value.")
    db.commit()
    db.refresh(t)
    t.conversation = _parse_conversation(t)
    return t


# ── Prescription management (admin) ────────────────────────────
@router.get("/prescriptions")
def admin_list_prescriptions(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    prescriptions = db.query(Prescription).order_by(Prescription.created_at.desc()).all()
    result = []
    for p in prescriptions:
        items_data = [
            PrescriptionItemOut.model_validate(it).model_dump()
            for it in p.items
        ]
        user_name = f"{p.user.first_name} {p.user.last_name}" if p.user else None
        result.append(PrescriptionOut(
            id=p.id,
            medicine_name=p.medicine_name,
            doctor_name=p.doctor_name,
            hospital_name=p.hospital_name,
            status=p.status.value,
            file_path=p.file_path,
            notes=p.notes,
            total_amount=p.total_amount or 0.0,
            created_at=p.created_at,
            expires_at=p.expires_at,
            user_id=p.user_id,
            user_name=user_name,
            user_email=p.user.email if p.user else None,
            items=items_data,
        ).model_dump())
    return result


@router.post("/prescriptions/{prescription_id}/items")
def add_prescription_item(
    prescription_id: int,
    payload: PrescriptionItemCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    p = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Prescription not found.")

    # Once approved (or paid), items are locked — no further edits.
    if p.status in (PrescriptionStatus.approved, PrescriptionStatus.paid):
        raise HTTPException(
            status_code=400,
            detail="This prescription is already approved. Items can no longer be added.",
        )

    medicine = db.query(Medicine).filter(Medicine.id == payload.medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found.")

    total_price = round(payload.unit_price * payload.quantity, 2)
    item = PrescriptionItem(
        prescription_id=p.id,
        medicine_id=payload.medicine_id,
        variant_id=payload.variant_id,
        quantity=payload.quantity,
        unit_price=payload.unit_price,
        total_price=total_price,
    )
    db.add(item)

    p.total_amount = (p.total_amount or 0.0) + total_price
    db.commit()
    db.refresh(p)

    items_data = [PrescriptionItemOut.model_validate(it).model_dump() for it in p.items]
    user_name = f"{p.user.first_name} {p.user.last_name}" if p.user else None
    return PrescriptionOut(
        id=p.id,
        medicine_name=p.medicine_name,
        doctor_name=p.doctor_name,
        hospital_name=p.hospital_name,
        status=p.status.value,
        file_path=p.file_path,
        notes=p.notes,
        total_amount=p.total_amount or 0.0,
        created_at=p.created_at,
        expires_at=p.expires_at,
        user_id=p.user_id,
        user_name=user_name,
        user_email=p.user.email if p.user else None,
        items=items_data,
    )


@router.delete("/prescriptions/{prescription_id}/items/{item_id}")
def remove_prescription_item(
    prescription_id: int,
    item_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    p = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Prescription not found.")
    if p.status in (PrescriptionStatus.approved, PrescriptionStatus.paid):
        raise HTTPException(
            status_code=400,
            detail="This prescription is already approved. Items can no longer be modified.",
        )
    item = db.query(PrescriptionItem).filter(
        PrescriptionItem.id == item_id,
        PrescriptionItem.prescription_id == prescription_id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")

    p.total_amount = max((p.total_amount or 0.0) - item.total_price, 0.0)
    db.delete(item)
    db.commit()
    return {"detail": "Item removed"}


@router.patch("/prescriptions/{prescription_id}")
def admin_update_prescription(
    prescription_id: int,
    payload: PrescriptionUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    p = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Prescription not found.")
    old_status = p.status.value
    if payload.status is not None:
        try:
            new_status = PrescriptionStatus(payload.status)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid status value.")
        # An approved prescription must have at least one item.
        if new_status == PrescriptionStatus.approved and (not p.items or len(p.items) == 0):
            raise HTTPException(
                status_code=400,
                detail="Add at least one medicine item before approving this prescription.",
            )
        p.status = new_status
    if payload.notes is not None:
        p.notes = payload.notes
    db.commit()
    db.refresh(p)
    if p.status.value != old_status:
        label = p.status.value.replace("_", " ").title()
        if p.status == PrescriptionStatus.approved:
            msg = f"Your prescription for '{p.medicine_name}' has been approved. Total: ₹{p.total_amount:.2f}. Please proceed to pay."
        else:
            msg = f"Your prescription for '{p.medicine_name}' is now {label}."
        create_notification(
            db, p.user_id, "prescription_approval",
            "Prescription status updated",
            msg, "/prescriptions",
        )
        db.commit()
    return {"detail": "Prescription updated"}


# ── Global promo / coupon (admin) ──────────────────────────
@router.get("/promo")
def get_global_promo(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    promo = db.query(GlobalPromo).filter(GlobalPromo.id == 1).first()
    if not promo:
        promo = GlobalPromo(id=1)
        db.add(promo)
        db.commit()
        db.refresh(promo)
    return {"code": promo.code, "discount_pct": promo.discount_pct, "active": promo.active}


@router.put("/promo")
def update_global_promo(
    payload: dict,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    promo = db.query(GlobalPromo).filter(GlobalPromo.id == 1).first()
    if not promo:
        promo = GlobalPromo(id=1)
        db.add(promo)
        db.flush()
    if payload.get("code") is not None:
        promo.code = str(payload["code"]).strip()
    if payload.get("discount_pct") is not None:
        promo.discount_pct = float(payload["discount_pct"])
    if payload.get("active") is not None:
        promo.active = bool(payload["active"])
    db.commit()
    db.refresh(promo)
    return {"code": promo.code, "discount_pct": promo.discount_pct, "active": promo.active}


# ── Offer management (admin) ────────────────────────────────
@router.get("/offers", response_model=list[OfferOut])
def admin_list_offers(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(Offer).order_by(Offer.created_at.desc()).all()


@router.post("/offers", response_model=OfferOut)
def admin_create_offer(
    payload: AdminOfferCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if payload.product_id is None and payload.new_product is None:
        raise HTTPException(status_code=400, detail="Provide an existing product_id or a new_product.")

    base_price = None
    name = None
    category = payload.category or "promo"
    in_stock = payload.in_stock

    if payload.product_id is not None:
        medicine = db.query(Medicine).filter(Medicine.id == payload.product_id).first()
        if not medicine:
            raise HTTPException(status_code=404, detail="Product not found.")
        base_price = medicine.base_price
        name = medicine.name
        category = medicine.category
        in_stock = medicine.stock_qty > 0
    elif payload.new_product is not None:
        np = payload.new_product
        if np.base_price < 0:
            raise HTTPException(status_code=400, detail="Price cannot be negative.")
        if np.stock_qty < 0:
            raise HTTPException(status_code=400, detail="Stock cannot be negative.")
        medicine = Medicine(
            name=np.name,
            category=np.category,
            description=np.description,
            base_price=np.base_price,
            stock_qty=np.stock_qty,
            requires_prescription=np.requires_prescription,
            manufacturer=np.manufacturer,
            tax_percentage=np.tax_percentage,
        )
        db.add(medicine)
        db.flush()
        for v in np.variants:
            if v.price < 0 or v.stock_qty < 0:
                raise HTTPException(status_code=400, detail="Variant price/stock cannot be negative.")
            db.add(MedicineVariant(
                medicine_id=medicine.id, dosage=v.dosage, form=v.form, price=v.price, stock_qty=v.stock_qty,
            ))
        base_price = np.base_price
        name = np.name

    sale_price = payload.sale_price
    if sale_price is None and payload.discount_pct is not None and base_price is not None:
        sale_price = round(base_price * (1 - payload.discount_pct / 100), 2)

    offer = Offer(
        title=payload.title,
        description=payload.description,
        category=category,
        discount_pct=payload.discount_pct,
        coupon_code=payload.coupon_code,
        offer_type=payload.offer_type,
        original_price=base_price,
        sale_price=sale_price,
        image_url=payload.image_url,
        product_name=name,
        product_subtitle=payload.product_subtitle,
        in_stock=in_stock,
    )
    db.add(offer)
    db.commit()
    db.refresh(offer)

    if offer.coupon_code:
        create_notification_for_admins(
            db, "new_offer", "New promo code added",
            f"Promo code {offer.coupon_code} ({offer.title}) was just created.", "/admin/offers",
        )
        create_notification_for_all_users(
            db, "new_offer", "New promo available!",
            f"{offer.title} ({offer.discount_pct}% off). Use code {offer.coupon_code} at checkout.", "/cart",
        )
    else:
        create_notification_for_admins(
            db, "new_offer", "New offer added",
            f"A new offer '{offer.title}' was just created.", "/admin/offers",
        )
    db.commit()
    return offer


@router.patch("/offers/{offer_id}", response_model=OfferOut)
def admin_update_offer(
    offer_id: int,
    payload: AdminOfferCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found.")
    for f in ["title", "description", "category", "discount_pct", "coupon_code", "offer_type", "sale_price", "image_url", "product_subtitle"]:
        if getattr(payload, f) is not None:
            setattr(offer, f, getattr(payload, f))
    if payload.in_stock is not None:
        offer.in_stock = payload.in_stock
    if payload.sale_price is None and payload.discount_pct is not None and offer.original_price is not None:
        offer.sale_price = round(offer.original_price * (1 - payload.discount_pct / 100), 2)
    db.commit()
    db.refresh(offer)
    return offer


@router.delete("/offers/{offer_id}", status_code=204)
def admin_delete_offer(
    offer_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found.")
    db.delete(offer)
    db.commit()


# ── Customers (user management) ──────────────────────────────────
@router.get("/users", response_model=list[UserAdminOut])
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    result = []
    for u in users:
        order_count = db.query(Order).filter(Order.user_id == u.id).count()
        result.append(UserAdminOut(
            id=u.id,
            email=u.email,
            first_name=u.first_name,
            last_name=u.last_name,
            phone=u.phone,
            city=u.city,
            role=u.role,
            is_active=u.is_active,
            created_at=u.created_at,
            order_count=order_count,
        ))
    return result


@router.patch("/users/{user_id}", response_model=UserAdminOut)
def update_user(
    user_id: int,
    payload: UserAdminUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if user_id == admin.id and (
        (payload.role is not None and payload.role != "admin")
        or (payload.is_active is not None and payload.is_active is False)
    ):
        raise HTTPException(status_code=400, detail="You cannot remove your own admin access or deactivate your own account.")
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found.")
    if payload.first_name is not None:
        u.first_name = payload.first_name
    if payload.last_name is not None:
        u.last_name = payload.last_name
    if payload.phone is not None:
        u.phone = payload.phone
    if payload.city is not None:
        u.city = payload.city
    if payload.role is not None:
        if payload.role not in ("customer", "admin"):
            raise HTTPException(status_code=400, detail="Invalid role.")
        u.role = payload.role
    if payload.is_active is not None:
        u.is_active = payload.is_active
    db.commit()
    db.refresh(u)
    return UserAdminOut(
        id=u.id, email=u.email, first_name=u.first_name, last_name=u.last_name,
        phone=u.phone, city=u.city, role=u.role, is_active=u.is_active,
        created_at=u.created_at,
        order_count=db.query(Order).filter(Order.user_id == u.id).count(),
    )


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account.")
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found.")
    db.delete(u)
    db.commit()


@router.post("/maintenance-notice")
def send_maintenance_notice(
    payload: MaintenanceNotice,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Send a scheduled maintenance notification to all users."""
    create_notification_for_all_users(
        db, "maintenance", payload.title, payload.message, "/",
    )
    db.commit()
    return {"detail": "Maintenance notice sent to all users."}
