import math
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.store import Store
from app.schemas.schemas import StoreOut

router = APIRouter(prefix="/api/stores", tags=["Stores"])


def haversine(lat1, lon1, lat2, lon2):
    R = 6371
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi/2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda/2)**2
    return 2 * R * math.atan2(math.sqrt(a), math.sqrt(1 - a))


@router.get("", response_model=list[StoreOut])
def list_stores(
    store_type: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    lat: Optional[float] = Query(None),
    lng: Optional[float] = Query(None),
    radius_km: float = Query(50),
    open_now: bool = Query(False),
    db: Session = Depends(get_db),
):
    q = db.query(Store)
    if store_type:
        q = q.filter(Store.store_type == store_type)
    if specialty and specialty != "All Specialties":
        q = q.filter(Store.specialty.ilike(f"%{specialty}%"))
    stores = q.all()

    result = []
    for s in stores:
        if lat is not None and lng is not None:
            dist = round(haversine(lat, lng, s.lat, s.lng), 1)
            if dist > radius_km:
                continue
            s.distance_km = dist
        result.append(s)

    if lat is not None:
        result.sort(key=lambda s: s.distance_km or 9999)
    return result
