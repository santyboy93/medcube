from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select
from app.database import get_db
from app.auth.jwt import get_current_user
from app.models.user import User
from app.models.cart import CartItem
from app.models.medicine import Medicine, MedicineVariant
from app.schemas.schemas import CartItemOut, CartItemCreate, CartItemUpdate, CartItemBulkCreate

router = APIRouter(prefix="/api/cart", tags=["Cart"])


@router.get("", response_model=list[CartItemOut])
def get_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(CartItem)
        .filter(CartItem.user_id == current_user.id)
        .options(joinedload(CartItem.medicine), joinedload(CartItem.variant))
        .order_by(CartItem.created_at.desc())
        .all()
    )
    return items


@router.post("", response_model=CartItemOut, status_code=201)
def add_to_cart(
    data: CartItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    medicine = db.query(Medicine).filter(Medicine.id == data.medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found.")

    variant = None
    available = medicine.stock_qty
    if data.variant_id:
        variant = db.query(MedicineVariant).filter(MedicineVariant.id == data.variant_id).first()
        if not variant:
            raise HTTPException(status_code=404, detail="Variant not found.")
        available = variant.stock_qty

    if available <= 0:
        raise HTTPException(status_code=400, detail=f"{medicine.name} is out of stock.")

    # Check if item already exists in cart (same medicine + variant)
    existing = db.query(CartItem).filter(
        CartItem.user_id == current_user.id,
        CartItem.medicine_id == data.medicine_id,
        CartItem.variant_id == data.variant_id,
    ).first()

    if existing:
        new_qty = min(existing.quantity + data.quantity, available)
        existing.quantity = new_qty
        existing.unit_price = data.unit_price
        existing.is_offer = data.is_offer
        db.commit()
        db.refresh(existing)
        # Re-load relationships
        existing = db.query(CartItem).options(
            joinedload(CartItem.medicine), joinedload(CartItem.variant)
        ).filter(CartItem.id == existing.id).first()
        return existing

    qty = min(data.quantity, available)
    item = CartItem(
        user_id=current_user.id,
        medicine_id=data.medicine_id,
        variant_id=data.variant_id,
        quantity=qty,
        unit_price=data.unit_price,
        is_offer=data.is_offer,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    item = db.query(CartItem).options(
        joinedload(CartItem.medicine), joinedload(CartItem.variant)
    ).filter(CartItem.id == item.id).first()
    return item


@router.patch("/{item_id}", response_model=CartItemOut)
def update_cart_item(
    item_id: int,
    data: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(CartItem).filter(
        CartItem.id == item_id, CartItem.user_id == current_user.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found.")

    if data.quantity < 1:
        db.delete(item)
        db.commit()
        return None

    # Validate stock
    available = item.medicine.stock_qty
    if item.variant_id and item.variant:
        available = item.variant.stock_qty

    item.quantity = min(data.quantity, available)
    db.commit()
    db.refresh(item)
    item = db.query(CartItem).options(
        joinedload(CartItem.medicine), joinedload(CartItem.variant)
    ).filter(CartItem.id == item.id).first()
    return item


@router.delete("/{item_id}", status_code=204)
def remove_cart_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(CartItem).filter(
        CartItem.id == item_id, CartItem.user_id == current_user.id
    ).first()
    if item:
        db.delete(item)
        db.commit()


@router.delete("", status_code=204)
def clear_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.query(CartItem).filter(CartItem.user_id == current_user.id).delete()
    db.commit()


@router.post("/sync", response_model=list[CartItemOut])
def sync_guest_cart(
    data: CartItemBulkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Sync localStorage cart items into the database on login/signup."""
    created = []
    for incoming in data.items:
        medicine = db.query(Medicine).filter(Medicine.id == incoming.medicine_id).first()
        if not medicine:
            continue

        available = medicine.stock_qty
        variant = None
        if incoming.variant_id:
            variant = db.query(MedicineVariant).filter(MedicineVariant.id == incoming.variant_id).first()
            if not variant:
                continue
            available = variant.stock_qty

        if available <= 0:
            continue

        # Check if already in DB cart
        existing = db.query(CartItem).filter(
            CartItem.user_id == current_user.id,
            CartItem.medicine_id == incoming.medicine_id,
            CartItem.variant_id == incoming.variant_id,
        ).first()

        if existing:
            existing.quantity = min(existing.quantity + incoming.quantity, available)
        else:
            item = CartItem(
                user_id=current_user.id,
                medicine_id=incoming.medicine_id,
                variant_id=incoming.variant_id,
                quantity=min(incoming.quantity, available),
                unit_price=incoming.unit_price,
                is_offer=incoming.is_offer,
            )
            db.add(item)

    db.commit()

    # Return full cart
    items = (
        db.query(CartItem)
        .filter(CartItem.user_id == current_user.id)
        .options(joinedload(CartItem.medicine), joinedload(CartItem.variant))
        .order_by(CartItem.created_at.desc())
        .all()
    )
    return items
