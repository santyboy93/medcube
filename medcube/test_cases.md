# Test Cases — MedCube Healthcare Dashboard

## Purpose
Cover functional, negative, and edge-case scenarios for the API and UI. Tests verified manually via Python urllib requests and build verification.

## API Functional Tests

### Auth
| Test | Input | Expected |
|------|-------|----------|
| T1 | `POST /api/auth/login` with `demo@medcube.com`/`demo123` | 200 + JWT token |
| T2 | `POST /api/auth/login` with wrong password | 401 |
| T3 | `POST /api/auth/register` with valid data | 200 + user created |
| T4 | `POST /api/auth/change_password` (old→new≥8) | 200; old token invalidates |
| T5 | `POST /api/auth/change_password` with new<8 | 422 validation error |

### Prescriptions (user)
| Test | Input | Expected |
|------|-------|----------|
| T6 | `POST /api/prescriptions` with file + medicine_name | 200; status=pending |
| T7 | `GET /api/prescriptions` (authenticated user) | 200 + user's prescriptions |
| T8 | Checkout modal: fill all fields, place order | 200; order created; status=paid |
| T9 | Checkout with incomplete fields (missing required) | 422 validation error |

### Prescriptions (admin)
| Test | Input | Expected |
|------|-------|----------|
| T10 | `GET /api/admin/prescriptions` (admin token) | 200 + list |
| T11 | `PATCH /api/admin/prescriptions/{id}` with status=approved, no items | 400 `"Add at least one medicine item..."` |
| T12 | `PATCH /api/admin/prescriptions/{id}` with status=approved, has items | 200 |
| T13 | `POST /api/admin/prescriptions/{id}/items` after approval | 400 `"This prescription is already approved..."` |
| T14 | `DELETE /api/admin/prescriptions/{id}/items/{item_id}` after approval | 400 (backend guard; UI also hides) |

### Offers & Coupons
| Test | Input | Expected |
|------|-------|----------|
| T15 | `GET /api/offers/coupon?code=MEDCUBE20` | 200 `{"coupon_code":"MEDCUBE20","discount_pct":20.0}` |
| T16 | `GET /api/offers/coupon?code=INVALID` | 404 or error detail |
| T17 | Create offer via admin, add to cart, verify `is_offer=true` | 200; item has `is_offer` |
| T18 | Place order with offer items + global coupon | Discount applied only to non-offer subtotal; info toast if cart has offer items |

### Orders
| Test | Input | Expected |
|------|-------|----------|
| T19 | `GET /api/orders` (user) | 200 + user's orders |
| T20 | `GET /api/admin/orders` (admin) | 200 + all orders with `customer_email` |
| T21 | Order total = subtotal + GST - discount (coupon on non-offer) | Correct ₹ amount |

### Admin Promo
| Test | Input | Expected |
|------|-------|----------|
| T22 | `GET /api/admin/promo` (admin token) | 200 `{"code":"MEDCUBE20","discount_pct":20.0,"active":true}` |
| T23 | `PUT /api/admin/promo` discount=25 | 200 updated; `GET` returns 25 |
| T24 | `PUT /api/admin/promo` reset to 20 | 200 reset; `GET` returns 20 |

## Negative Tests (error handling)

| Test | Scenario | Expected |
|------|----------|----------|
| N1 | Login with locked account | 403 or appropriate error |
| N2 | Prescription upload with >5MB file | 400 or 413 Payload Too Large |
| N3 | Prescription upload with disallowed type (e.g., .exe) | 400 invalid file type |
| N4 | Order creation with empty cart | 400 cart is empty |
| N5 | Coupon code not found in GlobalPromo | 404 or error detail from `/api/offers/coupon` |
| N6 | Admin approves prescription with no items | 400 (T11) |
| N7 | Add item to paid prescription | 403 or 400 (backend blocks) |
| N8 | Change password with new<8 chars | 422 validation |
| N9 | Invalid JWT in admin endpoint | 401 |
| N10 | Access `/admin/orders` as regular user | 403 (forbidden) |

## Edge-Case Tests

| Test | Scenario | Expected |
|------|----------|----------|
| E1 | Upload PDF exactly 5MB | 200 accepted |
| E2 | Upload PNG 5.1MB | 413 or 400 rejected |
| E3 | User with `demo123` (7 chars) changes password | 200 (change-password enforces ≥8, but seed bypasses) |
| E4 | Admin with many prescriptions (20+) — list pagination | Scrolls, no crash |
| E5 | Order placed, then user views order list, order appears | 200 + order appears |
| E6 | Admin views orders, sees patient email for own created orders | Correct `customer_email` displayed |
| E7 | Multiple offers in cart; coupon discount calc | Discount = promo% of non-offer subtotal only |
| E8 | Change password, then try old token | 401 token invalidated |
| E8 | Prescription status flow: valid→pending→approved→paid | Each transition correct per rules |
| E8 | Reject approved prescription (if allowed) | Backend may reject; UI behavior noted |
| E9 | Global promo inactive=true → coupon endpoint returns error or discount=0 | As per code logic |
| E10 | Backend restart after migration (create_all + seed) | Tables created; GlobalPromo row seeded; no errors |

## Checklist for Release
- [ ] `npm run build` passes (frontend TypeScript + Vite)
- [ ] Backend uvicorn starts, `/health` → 200, `/api/offers/coupon?code=MEDCUBE20` → 200
- [ ] Admin login with `admin@medcube.com`/`admin123` works
- [ ] User login with `demo@medcube.com`/`demo123` works
- [ ] Prescription upload returns 200, status=pending
- [ ] Approve empty prescription → 400
- [ ] Add item after approve → 400
- [ ] Checkout modal opens, form valid, order created
- [ ] Global promo GET/PUT works from admin
- [ ] Discount applies only to non-offer items
- [ ] Modal readability: no "unreadable text" issue (bg-surface-container-lowest)
- [ ] "Add medicine" hidden when prescription approved in AdminPrescriptions
- [ ] No secrets in code or git history