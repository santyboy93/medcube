import json, urllib.request, urllib.error

BASE = "http://127.0.0.1:8000"
def req(method, path, body=None, token=None):
    r = urllib.request.Request(BASE+path, data=(json.dumps(body).encode() if body is not None else None), method=method)
    if body is not None: r.add_header("Content-Type","application/json")
    if token: r.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(r, timeout=20) as resp:
            raw=resp.read().decode(); return resp.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw=e.read().decode()
        try: raw=json.loads(raw)
        except: pass
        return e.code, raw

s,ad = req("POST","/api/auth/login",{"email":"admin@medcube.com","password":"admin123"})
tok=ad["access_token"]; print("admin login", s)

s,o = req("POST","/api/admin/offers",{"title":"Welcome Promo","category":"promo","coupon_code":"WELCOME20","discount_pct":20,"in_stock":True,"offer_type":"percent"},tok)
print("create offer (global promo)", s, json.dumps(o))

s,o2 = req("POST","/api/admin/offers",{"title":"General Sale","category":"promo","in_stock":True,"offer_type":"percent"},tok)
print("create offer2 (admin-only)", s, json.dumps(o2)[:120])

# validate coupon (public)
s,cp = req("GET","/api/offers/coupon?code=WELCOME20")
print("coupon validate", s, json.dumps(cp)[:100])

# medicines
s,m = req("GET","/api/medicines?limit=3"); med=m[0]
print("picked medicine", med["name"], "price", med["base_price"])

# place order as demo user
s,ud = req("POST","/api/auth/login",{"email":"demo@medcube.com","password":"demo123"})
utok=ud["access_token"]; print("user login", s)
s,order = req("POST","/api/orders",{
    "items":[{"medicine_id":med["id"],"variant_id":None,"quantity":2,"unit_price":med["base_price"]}],
    "patient":{"patient_name":"Demo","age":30,"phone":"1111111111","relation":"self"},
    "delivery":{"full_address":"123 St","city":"BLR","pincode":"560001","instructions":""},
    "payment_method":"cash","promo_code":"WELCOME20"
}, utok)
print("create order", s)
if isinstance(order,dict):
    print("  total_amount:", order.get("total_amount"), "discount_amount:", order.get("discount_amount"))
    # expected total = (subtotal*0.8)*1.18
    sub = med["base_price"]*2
    exp = round((sub - sub*0.2)*1.18, 2)
    print("  expected total:", exp)

# admin notifications (via /api/notifications, role-scoped = admin's own)
s,an = req("GET","/api/notifications", token=tok)
print("admin notifs:", len(an) if isinstance(an,list) else "ERR:", an, "=>", [(n["type"],n["title"]) for n in (an or [])][:10] if isinstance(an,list) else "")

# user notifications
s,un = req("GET","/api/notifications", token=utok)
print("user notifs:", len(un) if isinstance(un,list) else "ERR:", un, "=>", [(n["type"],n["title"]) for n in (un or [])][:10] if isinstance(un,list) else "")

print("\nSMOKE DONE")
