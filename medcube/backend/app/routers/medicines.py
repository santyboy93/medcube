from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import asc, desc
from typing import Optional
from app.database import get_db
from app.models.medicine import Medicine
from app.schemas.schemas import MedicineOut

router = APIRouter(prefix="/api/medicines", tags=["Medicines"])

SORT_MAP = {
    "name_asc": asc(Medicine.name),
    "name_desc": desc(Medicine.name),
    "price_asc": asc(Medicine.base_price),
    "price_desc": desc(Medicine.base_price),
    "stock": asc(Medicine.stock_qty),
}


@router.get("", response_model=list[MedicineOut])
def list_medicines(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    sort: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    q = db.query(Medicine)
    if search:
        q = q.filter(Medicine.name.ilike(f"%{search}%"))
    if category:
        q = q.filter(Medicine.category.ilike(f"%{category}%"))
    if sort and sort in SORT_MAP:
        q = q.order_by(SORT_MAP[sort])
    else:
        q = q.order_by(Medicine.id.desc())
    return q.offset(skip).limit(limit).all()


@router.get("/{medicine_id}", response_model=MedicineOut)
def get_medicine(medicine_id: int, db: Session = Depends(get_db)):
    from fastapi import HTTPException
    med = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    return med


@router.get("/categories/list")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Medicine.category).distinct().all()
    return [c[0] for c in cats]
