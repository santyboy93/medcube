# Business Rules and Validation Document — MedCube

## Prescription Status Enumeration
Valid statuses: `valid`, `expired`, `pending`, `approved`, `rejected`, `paid`

### Status Transition Rules
- `valid`/`expired` → `pending` (via upload, auto-sets status)
- `pending` → `approved` (admin only, requires ≥1 medicine item)
- `pending` → `rejected` (admin only)
- `approved` → `paid` (user via checkout, creates order)
- Once `paid`, no further status changes allowed
- `rejected` can be re-uploaded (new prescription)

### Backend Validation Rules
1. **Approve without items** — Reject with: `"Add at least one medicine item before approving this prescription."`
2. **Add item to approved prescription** — Reject with: `"This prescription is already approved. Items can no longer be added."`
3. **Add item to paid prescription** — Reject (enforced by `p.status !== 'paid'` in UI + backend guard)
4. **Remove item from approved prescription** — Reject with: `"Items can no longer be removed after approval."` (backend check needed)
5. **Checkout without patient/delivery/payment** — Frontend requires all fields; backend `pay_prescription` uses fallback defaults if any field missing

## Offer & Coupon Rules
1. **`is_offer` flag** — `CartItem` and `OrderItem` have `is_offer` boolean. OffersZone tags items with `is_offer=true`.
2. **Discount applies only to non-offer subtotal** — `orders.py` computes: `discount = global_promo.discount_pct% of (subtotal_of_non_offer_items)`.
3. **Global promo** — Single row in `GlobalPromo` table (code, discount_pct, active). Seeded on startup with code `MEDCUBE20`, discount 20%, active=true.
4. **Offer items exclude from global coupon** — When coupon applied, discount only reduces non-offer subtotal; order info toast notifies if cart has offer items.
5. **`is_offer` stored per cart item** — Frontend sets `is_offer` when adding via OffersZone; also set during cart persistence.

### Discount Computation (orders.py)
```
non_offer_subtotal = sum(item.total_price for item in cart_items if not item.is_offer)
tax = non_offer_subtotal * 0.18 (18% GST)
discount = global_promo.discount_pct% of non_offer_subtotal (if valid coupon)
total = non_offer_subtotal + tax - discount
```

## Change Password Rules
- Old password must match user's current hash (re-queried from DB in the route session).
- New password must be ≥8 characters (enforced by form validation; seed data `demo123` is 7 chars but bypassed in seed).
- After change, old token is invalidated; user must re-login.

## Order Rules
- Each order has: `customer_email`, `delivery_name`, `delivery_address`, `delivery_instructions`, `payment_method`, `status` (default `pending`), `total_amount`, `created_at`.
- Orders are listable by user (`GET /api/orders`) and admin (`GET /api/admin/orders`).
- Admin order list shows `customer_email` column.
- Order total includes: subtotal + GST (18%) - discount (if coupon applied).

## Support/Ticket Rules
- Support form sends an `alert` which frontend converts to `showToast`.
- No persistent ticket storage in MVP; alert messages are transient.