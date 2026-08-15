from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from datetime import datetime, timezone
from typing import Optional
from app.database import get_db
from app.models.offer import Offer
from app.models.promo import GlobalPromo
from app.schemas.schemas import OfferOut

router = APIRouter(prefix="/api/offers", tags=["Offers"])


@router.get("", response_model=list[OfferOut])
def list_offers(
    category: Optional[list[str]] = Query(None),
    sort: Optional[str] = Query("relevance"),
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    q = db.query(Offer).filter(Offer.in_stock == True)
    if category:
        # Filter out "All Offers" placeholder, then match any selected category
        cats = [c for c in category if c != "All Offers"]
        if cats:
            q = q.filter(or_(*[Offer.category.ilike(f"%{c}%") for c in cats]))
    if sort == "discount_desc":
        q = q.order_by(Offer.discount_pct.desc())
    elif sort == "price_asc":
        q = q.order_by(Offer.sale_price.asc())
    elif sort == "price_desc":
        q = q.order_by(Offer.sale_price.desc())
    return q.offset(skip).limit(limit).all()


@router.get("/coupon")
def validate_coupon(
    code: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
):
    """Publicly validate the global promo code. Returns code + discount or 404."""
    promo = db.query(GlobalPromo).filter(GlobalPromo.active.is_(True)).first()
    if not promo or not promo.code:
        raise HTTPException(status_code=404, detail="No active promo is available.")
    if promo.code.strip().lower() != code.strip().lower():
        raise HTTPException(status_code=404, detail="Promo code not found or inactive.")
    return {"coupon_code": promo.code, "discount_pct": promo.discount_pct}


@router.get("/categories")
def offer_categories(db: Session = Depends(get_db)):
    cats = db.query(Offer.category).distinct().all()
    return [c[0] for c in cats]
