"""
Seed script - populates the database with sample data.
Run: python seed_data.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.medicine import Medicine, MedicineVariant
from app.models.offer import Offer
from app.models.store import Store
from app.models.support import Blog
from app.auth.jwt import hash_password
from datetime import datetime, timedelta, timezone

# Create all tables first
from app.models import user, medicine, order, prescription, offer as offer_model, store as store_model, support
Base.metadata.create_all(bind=engine)

db = SessionLocal()


def seed_users():
    if db.query(User).count() > 0:
        print("Users already seeded.")
        return
    users = [
        User(email="jane@example.com", password_hash=hash_password("password123"),
             first_name="Jane", last_name="Doe", phone="+91 9876543210", city="Chennai"),
        User(email="demo@medcube.com", password_hash=hash_password("demo123"),
             first_name="Demo", last_name="User", phone="+91 9000000000", city="Bangalore"),
    ]
    db.add_all(users)
    db.commit()
    print(f"[OK] Seeded {len(users)} users")


def seed_medicines():
    if db.query(Medicine).count() > 0:
        print("Medicines already seeded.")
        return
    medicines_data = [
        {"name": "Amoxicillin Trihydrate", "category": "Antibiotic", "base_price": 8.50, "requires_prescription": True, "manufacturer": "Cipla"},
        {"name": "Lisinopril", "category": "Cardiac Health", "base_price": 12.00, "requires_prescription": True, "manufacturer": "Sun Pharma"},
        {"name": "Atorvastatin", "category": "Cardiac Health", "base_price": 15.00, "requires_prescription": True, "manufacturer": "Dr. Reddy's"},
        {"name": "Metformin", "category": "Diabetes", "base_price": 6.00, "requires_prescription": True, "manufacturer": "Lupin"},
        {"name": "Paracetamol", "category": "Daily Essentials", "base_price": 2.50, "requires_prescription": False, "manufacturer": "GSK"},
        {"name": "Cetirizine", "category": "Allergy", "base_price": 4.00, "requires_prescription": False, "manufacturer": "Mankind"},
        {"name": "Omeprazole", "category": "Gastric", "base_price": 5.50, "requires_prescription": False, "manufacturer": "Alkem"},
        {"name": "Vitamin D3 + K2", "category": "Daily Essentials", "base_price": 18.00, "requires_prescription": False, "manufacturer": "Himalaya"},
        {"name": "Salbutamol Inhaler", "category": "Respiratory", "base_price": 22.00, "requires_prescription": True, "manufacturer": "GSK"},
        {"name": "Betamethasone Cream", "category": "Derma", "base_price": 9.00, "requires_prescription": True, "manufacturer": "Abbott"},
        {"name": "Oral Rehydration Salts", "category": "Daily Essentials", "base_price": 1.50, "requires_prescription": False, "manufacturer": "Pfizer"},
        {"name": "Azithromycin", "category": "Antibiotic", "base_price": 14.00, "requires_prescription": True, "manufacturer": "Cipla"},
        {"name": "Rabeprazole", "category": "Gastric", "base_price": 7.00, "requires_prescription": False, "manufacturer": "Sun Pharma"},
        {"name": "Losartan", "category": "Cardiac Health", "base_price": 11.00, "requires_prescription": True, "manufacturer": "Lupin"},
        {"name": "Dolo 650", "category": "Daily Essentials", "base_price": 3.00, "requires_prescription": False, "manufacturer": "Micro Labs"},
    ]
    variants_data = {
        "Amoxicillin Trihydrate": [("250mg", "Capsule", 6.0), ("500mg", "Capsule", 8.5), ("875mg", "Tablet", 12.0)],
        "Lisinopril": [("5mg", "Tablet", 10.0), ("10mg", "Tablet", 12.0), ("20mg", "Tablet", 16.0)],
        "Atorvastatin": [("10mg", "Tablet", 12.0), ("20mg", "Tablet", 15.0), ("40mg", "Tablet", 20.0)],
        "Metformin": [("500mg", "Tablet", 5.0), ("850mg", "Tablet", 7.0), ("1000mg", "Tablet", 9.0)],
        "Paracetamol": [("500mg", "Tablet", 2.0), ("650mg", "Tablet", 2.5), ("Syrup 250mg/5ml", "Syrup", 3.5)],
    }
    for md in medicines_data:
        m = Medicine(**md, stock_qty=200)
        db.add(m)
        db.flush()
        if m.name in variants_data:
            for dosage, form, price in variants_data[m.name]:
                db.add(MedicineVariant(medicine_id=m.id, dosage=dosage, form=form, price=price, stock_qty=100))
    db.commit()
    print(f"[OK] Seeded {len(medicines_data)} medicines")


def seed_offers():
    if db.query(Offer).count() > 0:
        print("Offers already seeded.")
        return
    offers = [
        Offer(title="Flat 25% Off", product_name="Omron Digital Blood Pressure Monitor",
              product_subtitle="HEM-7120, Fully Automatic", category="Cardiac Care",
              discount_pct=25, offer_type="percent", original_price=45.0, sale_price=33.75,
              coupon_code="HEART25", in_stock=True,
              image_url="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400"),
        Offer(title="15% Off", product_name="Cetaphil Baby Daily Lotion",
              product_subtitle="400ml, Dermatologically Tested", category="Baby Care",
              discount_pct=15, offer_type="percent", original_price=18.5, sale_price=15.72,
              coupon_code="BABY15", in_stock=True,
              image_url="https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=400"),
        Offer(title="Buy 2 Get 1", product_name="Oral-B Pro 1000 Electric Toothbrush",
              product_subtitle="CrossAction Brush Head", category="Dental Care",
              offer_type="bogo", sale_price=49.99,
              coupon_code="DENTAL_BOGO", in_stock=True,
              image_url="https://images.unsplash.com/photo-1559591935-c6ab0c8ef5ae?w=400"),
        Offer(title="40% Off", product_name="Centrum Adult Multivitamin Gummies",
              product_subtitle="150 Count, Assorted Fruit Flavors", category="Daily Essentials",
              discount_pct=40, offer_type="percent", original_price=22.0, sale_price=13.20,
              coupon_code="VIT40", in_stock=True,
              image_url="https://images.unsplash.com/photo-1550572017-edd951aa8f55?w=400"),
        Offer(title="20% Off on Cardiac", product_name="CardioVital Supplement Pack",
              product_subtitle="90 capsules, 3-month supply", category="Cardiac Care",
              discount_pct=20, offer_type="percent", original_price=60.0, sale_price=48.0,
              coupon_code="HEART20", in_stock=True,
              image_url="https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=400"),
        Offer(title="30% Off", product_name="Himalaya Ashvagandha Tablets",
              product_subtitle="60 Tablets, Stress Relief", category="Daily Essentials",
              discount_pct=30, offer_type="percent", original_price=15.0, sale_price=10.5,
              coupon_code="HERBAL30", in_stock=True,
              image_url="https://images.unsplash.com/photo-1512069772995-ec65ed45afd6?w=400"),
    ]
    db.add_all(offers)
    db.commit()
    print(f"[OK] Seeded {len(offers)} offers")


def seed_stores():
    if db.query(Store).count() > 0:
        print("Stores already seeded.")
        return
    stores = [
        Store(name="MedCube Pharmacy - Anna Nagar", store_type="pharmacy",
              address="Plot 14, 2nd Avenue, Anna Nagar", city="Chennai", pincode="600040",
              lat=13.0850, lng=80.2101, phone="044-26200001", opens_at="08:00", closes_at="22:00"),
        Store(name="MedCube Pharmacy - T. Nagar", store_type="pharmacy",
              address="85 Pondy Bazaar, T. Nagar", city="Chennai", pincode="600017",
              lat=13.0418, lng=80.2341, phone="044-26200002", opens_at="09:00", closes_at="21:00"),
        Store(name="MedCube Pharmacy - Velachery", store_type="pharmacy",
              address="12 Velachery Main Road", city="Chennai", pincode="600042",
              lat=12.9815, lng=80.2180, phone="044-26200003", opens_at="08:30", closes_at="22:30"),
        Store(name="Apollo Hospital - Greams Road", store_type="hospital",
              address="21 Greams Lane, Off Greams Road", city="Chennai", pincode="600006",
              lat=13.0603, lng=80.2526, phone="044-28290200", opens_at="00:00", closes_at="23:59",
              specialty="Cardiology, Neurology, Oncology"),
        Store(name="MIOT International Hospital", store_type="hospital",
              address="4/112 Mt Poonamallee Road, Manapakkam", city="Chennai", pincode="600089",
              lat=13.0108, lng=80.1636, phone="044-42000000", opens_at="00:00", closes_at="23:59",
              specialty="Orthopedics, Cardiology"),
        Store(name="MedCube Pharmacy - Indiranagar", store_type="pharmacy",
              address="456 100 Feet Road, Indiranagar", city="Bangalore", pincode="560038",
              lat=12.9784, lng=77.6408, phone="080-41200001", opens_at="08:00", closes_at="22:00"),
        Store(name="Fortis Hospital - Bannerghatta", store_type="hospital",
              address="154/9, Bannerghatta Road", city="Bangalore", pincode="560076",
              lat=12.8891, lng=77.5975, phone="080-66214444", opens_at="00:00", closes_at="23:59",
              specialty="Cardiology, Neurology, Pediatrics"),
        Store(name="MedCube Pharmacy - Koramangala", store_type="pharmacy",
              address="80 Feet Road, Koramangala 4th Block", city="Bangalore", pincode="560034",
              lat=12.9352, lng=77.6245, phone="080-41200002", opens_at="09:00", closes_at="23:00"),
    ]
    db.add_all(stores)
    db.commit()
    print(f"[OK] Seeded {len(stores)} stores/hospitals")


def seed_blogs():
    if db.query(Blog).count() > 0:
        print("Blogs already seeded.")
        return
    blogs = [
        Blog(title="Understanding Next-Gen Antihistamines",
             excerpt="A deep dive into the latest non-drowsy allergy relief medications and how they compare to traditional options.",
             category="New Medicines", read_time_mins=5,
             image_url="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600"),
        Blog(title="Top Smart Health Monitors of 2024",
             excerpt="Reviewing the accuracy and integration of the newest continuous health monitoring wearables available.",
             category="Devices", read_time_mins=8,
             image_url="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600"),
        Blog(title="Managing Diabetes with Diet",
             excerpt="How dietary choices can significantly reduce reliance on insulin and oral medications for type 2 diabetes patients.",
             category="Wellness", read_time_mins=6,
             image_url="https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600"),
        Blog(title="Heart Health: Prevention is Better Than Cure",
             excerpt="Simple lifestyle changes that can dramatically reduce your risk of cardiac disease.",
             category="Cardiac Care", read_time_mins=7,
             image_url="https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=600"),
    ]
    db.add_all(blogs)
    db.commit()
    print(f"[OK] Seeded {len(blogs)} blogs")


if __name__ == "__main__":
    print("[*] Seeding MedCube database...")
    seed_users()
    seed_medicines()
    seed_offers()
    seed_stores()
    seed_blogs()
    print("\n[OK] Seeding complete!")
    print("   Login: jane@example.com / password123")
    print("   Login: demo@medcube.com / demo123")
    db.close()
