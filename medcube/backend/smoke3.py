import json, urllib.request, urllib.error

BASE = "http://127.0.0.1:8000"
def req(method, path, body=None, token=None):
    url = BASE + path
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    if data is not None: r.add_header("Content-Type","application/json")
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

s, ad = req("POST","/api/auth/login",{"email":"admin@medcube.com","password":"admin123"})
tok=ad["access_token"]
s,o = req("POST","/api/admin/offers",{"title":"Welcome Promo","category":"promo","coupon_code":"WELCOME20","discount_pct":20,"in_stock":True},tok)
print("create offer", s, json.dumps(o))
s,o2 = req("POST","/api/admin/offers",{"title":"General Sale","category":"promo","in_stock":True},tok)
print("create offer2", s, json.dumps(o2))
s,m = req("GET","/api/medicines?limit=3")
med=m[0]
s,o3 = req("POST","/api/orders",{"items":[{"medicine_id":med["id"],"variant_id":None,"quantity":2,"unit_price":med["base_price"]}],"patient":{"name":"Demo","age":30,"phone":"1111111111","relation":"self"},"delivery":{"full_address":"123 St","city":"BLR","pincode":"560001","instructions":""},"payment_method":"cash","promo_code":"WELCOME20"},tok)
print("order", s, json.dumps(o3))
print("order create schema check - patient fields")
