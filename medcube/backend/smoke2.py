import json, urllib.request, base64

BASE = "http://127.0.0.1:8000"
def req(method, path, body=None, token=None):
    url = BASE + path
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    if data is not None: r.add_header("Content-Type", "application/json")
    if token: r.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(r, timeout=20) as resp:
            raw = resp.read().decode()
            return resp.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try: raw = json.loads(raw)
        except: pass
        return e.code, raw

# Login admin
s, ad = req("POST", "/api/auth/login", {"email":"admin@medcube.com","password":"admin123"})
admin_tok = ad["access_token"]
print("admin login", s, "ok" if admin_tok else "NO")

# Create a promo offer (20% off coupon WELCOME20)
s, offer = req("POST", "/api/admin/offers", {
    "title":"Welcome Promo","category":"promo",
    "coupon_code":"WELCOME20","discount_pct":20,"in_stock":True
}, admin_tok)
print("create offer", s, offer.get("coupon_code") if isinstance(offer,dict) else offer)

# Create a normal offer (no coupon) to test admin-only notif
s, o2 = req("POST", "/api/admin/offers", {
    "title":"General Sale","category":"promo","in_stock":True
}, admin_tok)
print("create offer2 (no coupon)", s)

# Admin notifications should include 2 new_offer
s, an = req("GET","/api/admin/notifications", token=admin_tok)
print("admin notif count total", len(an) if isinstance(an,list) else "err", an if not isinstance(an,list) else "")

# Login as demo user
s, ud = req("POST","/api/auth/login",{"email":"demo@mc.com","password":"demo123"} if False else {"email":"demo@medcube.com","password":"demo123"})
user_tok = ud["access_token"]
print("user login", s, "ok" if user_tok else "NO")

# Fetch a medicine to order
s, meds = req("GET","/api/medicines?limit=3")
print("medicines", s, [m["name"] for m in (meds or [])][:2])
med = meds[0]
unit_price = med["base_price"]
mid = med["id"]

# Validate coupon
s, cp = req("GET","/api/offers/coupon?code=WELCOME20")
print("coupon validate", s, cp)

# Place order with promo code
s, order = req("POST","/api/orders",{
    "items":[{"medicine_id":mid,"variant_id":None,"quantity":2,"unit_price":unit_price}],
    "patient":{"name":"Demo","age":30,"phone":"1111111111","relation":"self"},
    "delivery":{"full_address":"123 St","city":"BLR","pincode":"560001","instructions":""},
    "payment_method":"cash","promo_code":"WELCOME20"
}, user_tok)
print("create order", s, "order_id" in order if isinstance(order,dict) else order)
if isinstance(order,dict):
    print("  total:", order.get("total_amount"), "discount:", order.get("discount_amount"))

# User notifications: should have 1 new_offer (WELCOME20) + (no order-placement notif to self)
s, un = req("GET","/api/notifications", token=user_tok)
print("user notif total:", len(un) if isinstance(un,list) else "err", [n["type"]+":"+n["title"] for n in (un or [])][:8] if isinstance(un,list) else "")

# Admin notifications: new_order + 2 offers
s, ad2 = req("GET","/api/admin/notifications", token=admin_tok)
print("admin notifs after order:", len(ad2) if isinstance(ad2,list) else "err", [(n["type"],n["title"]) for n in (ad2 or [])][:10] if isinstance(ad2,list) else "")

print("\nSMOKE DONE")
