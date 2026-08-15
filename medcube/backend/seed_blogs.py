"""Seed 3 full blog posts for the Medical Insights section. Idempotent."""
from app.database import SessionLocal
from app.models.support import Blog
from app.models import medicine, order, user, offer, store, support, prescription, wishlist, notification  # noqa: F401

BLOGS = [
    {
        "title": "Understanding Blood Pressure: A Patient's Guide",
        "excerpt": "Blood pressure is one of the most important vital signs — here's what the numbers mean.",
        "content": (
            "<h2>What is blood pressure?</h2>"
            "<p>Blood pressure measures the force of blood pushing against artery walls as the heart beats.</p>"
            "<h3>The two numbers</h3>"
            "<ul><li><strong>Systolic</strong> (top): pressure when the heart beats.</li>"
            "<li><strong>Diastolic</strong> (bottom): pressure when the heart rests between beats.</li></ul>"
            "<h2>Target ranges</h2>"
            "<p>Normal: less than 120/80 mmHg. Elevated or hypertensive values increase the risk of heart disease and stroke.</p>"
            "<h2>When to act</h2>"
            "<p>Monitor regularly, maintain a healthy weight, limit sodium, and follow your doctor's prescription. "
            "Some patients require daily medication such as ACE inhibitors or beta-blockers.</p>"
        ),
        "category": "Cardiac Health",
        "read_time_mins": 6,
    },
    {
        "title": "Managing Diabetes with the Right Medications",
        "excerpt": "How oral antidiabetics and insulin therapy keep blood sugar in check.",
        "content": (
            "<h2>Type 2 diabetes overview</h2>"
            "<p>In Type 2 diabetes the body resists insulin or doesn't make enough. Oral medications and lifestyle changes are mainstays of treatment.</p>"
            "<h3>Common drug classes</h3>"
            "<ul><li><strong>Metformin</strong>: first-line; lowers glucose production.</li>"
            "<li><strong>Sulfonylureas</strong>: stimulate insulin release.</li>"
            "<li><strong>GLP-1 agonists</strong> / <strong>SGLT2 inhibitors</strong>: newer agents with cardiovascular benefits.</li></ul>"
            "<h2>Monitoring</h2>"
            "<p>Regular HbA1c checks, foot exams, and eye screening reduce complications. "
            "Store glucose-lowering meds at room temperature and never share them.</p>"
        ),
        "category": "Diabetes",
        "read_time_mins": 7,
    },
    {
        "title": "Allergy Season: Relief Without Sacrificing Your Day",
        "excerpt": "Practical tips to manage seasonal allergies and choose the right antihistamine.",
        "content": (
            "<h2>Why allergies flare</h2>"
            "<p>Pollen counts peak in spring and autumn. Exposure triggers histamine release, causing sneezing, itching, and a runny nose.</p>"
            "<h3>Over-the-counter options</h3>"
            "<ul><li><strong>Antihistamines</strong> like cetirizine or loratadine: fast, non-drowsy relief.</li>"
            "<li><strong>Nasal corticosteroid sprays</strong>: best for persistent symptoms.</li></ul>"
            "<h2>Environmental controls</h2>"
            "<p>Keep windows closed on high-pollen days, shower after being outside, and run a HEPA filter. "
            "Start treatment before symptoms appear for the best effect.</p>"
        ),
        "category": "Allergy",
        "read_time_mins": 5,
    },
]


def main():
    db = SessionLocal()
    try:
        for b in BLOGS:
            if db.query(Blog).filter(Blog.title == b["title"]).first():
                continue
            db.add(Blog(**b))
        db.commit()
        print("Blog seeding done.")
    finally:
        db.close()


if __name__ == "__main__":
    from app.models.support import Blog  # noqa: E402
    main()
