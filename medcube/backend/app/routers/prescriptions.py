import os, shutil, random, string
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.auth.jwt import get_current_user
from app.models.user import User
from app.models.prescription import Prescription, PrescriptionStatus, PrescriptionItem
from app.models.order import Order, OrderItem, OrderStatus, PaymentMethod, OrderPatient, DeliveryAddress
from app.models.medicine import Medicine, MedicineVariant
from app.schemas.schemas import PrescriptionCreate, PrescriptionOut, PrescriptionItemOut, OrderOut, PrescriptionPay
from app.config import settings
from app.utils.notifications import create_notification_for_admins, create_notification

router = APIRouter(prefix="/api/prescriptions", tags=["Prescriptions"])


@router.get("", response_model=list[PrescriptionOut])
def list_prescriptions(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Prescription).filter(Prescription.user_id == current_user.id)
    if status:
        q = q.filter(Prescription.status == status)
    prescriptions = q.order_by(Prescription.created_at.desc()).all()
    result = []
    for p in prescriptions:
        items_data = [
            PrescriptionItemOut.model_validate(it).model_dump()
            for it in p.items
        ]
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
            user_name=f"{p.user.first_name} {p.user.last_name}" if p.user else None,
            user_email=p.user.email if p.user else None,
            items=items_data,
        ).model_dump())
    return result


@router.post("")
def create_prescription(
    data: PrescriptionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = Prescription(user_id=current_user.id, **data.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)

    create_notification_for_admins(
        db, "new_ticket", "Prescription uploaded",
         f"{current_user.first_name} {current_user.last_name} uploaded a prescription for '{data.medicine_name}'.",
        "/admin/prescriptions",
    )
    db.commit()

    items_data = [PrescriptionItemOut.model_validate(it).model_dump() for it in p.items]
    return {
        "id": p.id,
        "medicine_name": p.medicine_name,
        "doctor_name": p.doctor_name,
        "hospital_name": p.hospital_name,
        "status": p.status.value,
        "file_path": p.file_path,
        "notes": p.notes,
        "total_amount": p.total_amount or 0.0,
        "created_at": p.created_at,
        "expires_at": p.expires_at,
        "user_id": p.user_id,
        "user_name": f"{current_user.first_name} {current_user.last_name}",
        "user_email": current_user.email,
        "items": items_data,
    }


@router.post("/upload")
async def upload_prescription(
    medicine_name: str = Form(...),
    doctor_name: Optional[str] = Form(None),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    filename = file.filename or "prescription_file"
    safe_name = filename.replace("/", "_").replace("\\", "_")
    file_path = os.path.join(settings.UPLOAD_DIR, f"{current_user.id}_{safe_name}")
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    p = Prescription(
        user_id=current_user.id,
        medicine_name=medicine_name,
        doctor_name=doctor_name,
        status=PrescriptionStatus.pending,
        file_path=file_path,
    )
    db.add(p)
    db.commit()
    db.refresh(p)

    create_notification_for_admins(
        db, "new_ticket", "Prescription uploaded",
        f"{current_user.first_name} {current_user.last_name} uploaded a prescription for '{medicine_name}'.",
        "/admin/prescriptions",
    )
    db.commit()

    items_data = [PrescriptionItemOut.model_validate(it).model_dump() for it in p.items]
    return {
        "id": p.id,
        "medicine_name": p.medicine_name,
        "doctor_name": p.doctor_name,
        "hospital_name": p.hospital_name,
        "status": p.status.value,
        "file_path": p.file_path,
        "notes": p.notes,
        "total_amount": p.total_amount or 0.0,
        "created_at": p.created_at,
        "expires_at": p.expires_at,
        "user_id": p.user_id,
        "user_name": f"{current_user.first_name} {current_user.last_name}",
        "user_email": current_user.email,
        "items": items_data,
    }


@router.post("/{prescription_id}/pay")
def pay_prescription(
    prescription_id: int,
    payload: PrescriptionPay = PrescriptionPay(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Pay for an approved prescription, creating an order from its items."""
    p = db.query(Prescription).filter(
        Prescription.id == prescription_id,
        Prescription.user_id == current_user.id,
    ).first()
    if not p:
        raise HTTPException(status_code=404, detail="Prescription not found.")
    if p.status != PrescriptionStatus.approved:
        raise HTTPException(status_code=400, detail="Prescription is not approved for payment.")
    if not p.items or len(p.items) == 0:
        raise HTTPException(status_code=400, detail="No items have been added to this prescription yet.")

    # Patient + delivery details (fall back to prescription / account data).
    patient_data = payload.patient.model_dump() if payload.patient else {
        "patient_name": f"{current_user.first_name} {current_user.last_name}",
        "age": None,
        "gender": None,
        "doctor_name": p.doctor_name,
        "hospital_name": p.hospital_name,
    }
    delivery_data = payload.delivery.model_dump() if payload.delivery else {
        "full_address": "Prescription order - address on file",
        "city": current_user.city or "Not specified",
        "pincode": "000000",
        "instructions": None,
    }
    try:
        pm = PaymentMethod(payload.payment_method)
    except ValueError:
        pm = PaymentMethod.cash

    # Check stock for all items
    for item in p.items:
        if item.variant_id:
            variant = db.query(MedicineVariant).filter(MedicineVariant.id == item.variant_id).first()
            if not variant or variant.stock_qty < item.quantity:
                med_name = item.medicine.name if item.medicine else f"Medicine #{item.medicine_id}"
                raise HTTPException(status_code=400, detail=f"Insufficient stock for {med_name}.")
        else:
            medicine = db.query(Medicine).filter(Medicine.id == item.medicine_id).first()
            if not medicine or medicine.stock_qty < item.quantity:
                med_name = medicine.name if medicine else f"Medicine #{item.medicine_id}"
                raise HTTPException(status_code=400, detail=f"Insufficient stock for {med_name}.")

    subtotal = p.total_amount or 0.0
    tax = round(subtotal * 0.18, 2)
    total = round(subtotal + tax, 2)

    tracking_suffix = "".join(random.choices(string.digits, k=4))
    tracking_id = f"MC-{tracking_suffix}-RX"

    order = Order(
        user_id=current_user.id,
        tracking_id=tracking_id,
        status=OrderStatus.accepted,
        payment_method=pm,
        subtotal=subtotal,
        tax=tax,
        total_amount=total,
    )
    db.add(order)
    db.flush()

    for item in p.items:
        # Deduct stock
        if item.variant_id:
            variant = db.query(MedicineVariant).filter(MedicineVariant.id == item.variant_id).first()
            variant.stock_qty -= item.quantity
        else:
            medicine = db.query(Medicine).filter(Medicine.id == item.medicine_id).first()
            medicine.stock_qty -= item.quantity

        db.add(OrderItem(
            order_id=order.id,
            medicine_id=item.medicine_id,
            variant_id=item.variant_id,
            quantity=item.quantity,
            unit_price=item.unit_price,
            total_price=item.total_price,
        ))

    # Add patient + delivery info (from checkout or sensible defaults)
    db.add(OrderPatient(order_id=order.id, **patient_data))
    db.add(DeliveryAddress(order_id=order.id, **delivery_data))

    p.status = PrescriptionStatus.paid
    db.commit()
    db.refresh(order)

    # Notify admin
    create_notification_for_admins(
        db, "new_order", "Prescription order placed",
        f"Order #{order.tracking_id} for ₹{total:.2f} was placed via prescription payment.", "/admin/orders",
    )
    # Notify user
    create_notification(
        db, current_user.id, "order_status", "Prescription order placed",
        f"Your prescription order #{order.tracking_id} has been placed successfully.", f"/order-tracking/{order.id}",
    )
    db.commit()

    order.customer_email = current_user.email
    return {"detail": "Payment successful", "order_id": order.id, "tracking_id": order.tracking_id, "total_amount": total}


@router.delete("/{prescription_id}")
def delete_prescription(
    prescription_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = db.query(Prescription).filter(
        Prescription.id == prescription_id, Prescription.user_id == current_user.id
    ).first()
    if not p:
        raise HTTPException(status_code=404, detail="Prescription not found")
    db.delete(p)
    db.commit()
    return {"detail": "Deleted"}
