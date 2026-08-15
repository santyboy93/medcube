from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.jwt import get_current_user
from app.models.user import User
from app.models.wishlist import Wishlist
from app.schemas.schemas import WishlistOut, WishlistCreate

router = APIRouter(prefix="/api/wishlist", tags=["Wishlist"])


@router.get("", response_model=list[WishlistOut])
def get_wishlist(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Wishlist).filter(Wishlist.user_id == current_user.id).all()


@router.post("", response_model=WishlistOut, status_code=201)
def add_to_wishlist(data: WishlistCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing = db.query(Wishlist).filter(
        Wishlist.user_id == current_user.id,
        Wishlist.medicine_id == data.medicine_id
    ).first()
    if existing:
        return existing
    item = Wishlist(user_id=current_user.id, medicine_id=data.medicine_id)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{medicine_id}", status_code=204)
def remove_from_wishlist(medicine_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    item = db.query(Wishlist).filter(
        Wishlist.user_id == current_user.id,
        Wishlist.medicine_id == medicine_id
    ).first()
    if item:
        db.delete(item)
        db.commit()
