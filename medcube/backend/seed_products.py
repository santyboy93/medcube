"""Seed additional medicines so every category has a decent selection.

Run from backend dir:  .\\venv\\Scripts\\python.exe seed_products.py
Idempotent: skips products whose name already exists.
"""
import sys
from app.database import SessionLocal
from app.models import medicine, order, user, offer, support, prescription  # noqa: F401  (register all mappers)
from app.models.medicine import Medicine, MedicineVariant

SEED = [
    # category, [(name, base_price, stock, manufacturer, requires_rx, [(dosage, form, price, stock)])]
    ("Antibiotic", [
        ("Amoxicillin 500mg", 89.0, 120, "Cipla", False, [("500mg", "Capsule", 89.0, 120)]),
        ("Cefixime 200mg", 145.0, 80, "Lupin", False, [("200mg", "Tablet", 145.0, 80)]),
    ]),
    ("Cardiac Health", [
        ("Atorvastatin 10mg", 65.0, 150, "Torrent", False, [("10mg", "Tablet", 65.0, 150)]),
        ("Amlodipine 5mg", 42.0, 130, "USV", False, [("5mg", "Tablet", 42.0, 130)]),
    ]),
    ("Diabetes", [
        ("Metformin 500mg", 38.0, 200, "USV", False, [("500mg", "Tablet", 38.0, 200)]),
        ("Glimepiride 2mg", 55.0, 140, "Sun", False, [("2mg", "Tablet", 55.0, 140)]),
    ]),
    ("Daily Essentials", [
        ("Multivitamin Tablets", 199.0, 250, "HealthKart", False, [("1mg", "Tablet", 199.0, 250)]),
        ("ORS Lemon Sachet", 25.0, 300, "FDC", False, [("5.5g", "Sachet", 25.0, 300)]),
    ]),
    ("Allergy", [
        ("Cetirizine 10mg", 30.0, 220, "Dr Reddy", False, [("10mg", "Tablet", 30.0, 220)]),
        ("Levocetirizine 5mg", 48.0, 180, "Cipla", False, [("5mg", "Tablet", 48.0, 180)]),
    ]),
    ("Gastric", [
        ("Pantoprazole 40mg", 70.0, 160, "Emcure", False, [("40mg", "Capsule", 70.0, 160)]),
        ("Ondansetron 4mg", 52.0, 140, "Alkem", False, [("4mg", "Tablet", 52.0, 140)]),
    ]),
    ("Respiratory", [
        ("Salbutamol Inhaler", 130.0, 90, "Cipla", False, [("100mcg", "Inhaler", 130.0, 90)]),
        ("Montelukast 10mg", 95.0, 110, "Sun", False, [("10mg", "Tablet", 95.0, 110)]),
    ]),
    ("Derma", [
        ("Mometasone Cream", 110.0, 70, "Fulford", False, [("0.1%", "Cream", 110.0, 70)]),
        ("Clotrimazole Dusting", 75.0, 85, "Cadila", False, [("1%", "Powder", 75.0, 85)]),
    ]),
    ("Vitamins", [
        ("Vitamin D3 60000", 60.0, 260, "USV", False, [("60k", "Capsule", 60.0, 260)]),
        ("Vitamin B12 Strip", 45.0, 240, "Pfizer", False, [("1500mcg", "Tablet", 45.0, 240)]),
    ]),
    ("Pain Relief", [
        ("Ibuprofen 400mg", 35.0, 210, "Abbott", False, [("400mg", "Tablet", 35.0, 210)]),
        ("Diclofenac Gel", 85.0, 95, "Novartis", False, [("1%", "Gel", 85.0, 95)]),
    ]),
]


def main():
    db = SessionLocal()
    added = 0
    try:
        for category, products in SEED:
            for name, base_price, stock, mfr, rx, variants in products:
                if db.query(Medicine).filter(Medicine.name == name).first():
                    continue
                med = Medicine(
                    name=name,
                    category=category,
                    description=f"{name} - {category} medication.",
                    base_price=base_price,
                    stock_qty=stock,
                    requires_prescription=rx,
                    manufacturer=mfr,
                    tax_percentage=18.0,
                )
                db.add(med)
                db.flush()
                for dosage, form, price, vstock in variants:
                    db.add(MedicineVariant(
                        medicine_id=med.id, dosage=dosage, form=form,
                        price=price, stock_qty=vstock,
                    ))
                added += 1
        db.commit()
        print(f"Seeded {added} new medicines.")
    finally:
        db.close()


if __name__ == "__main__":
    sys.path.insert(0, ".")
    main()
