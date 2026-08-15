# AI Output Review Document — MedCube Development

## Purpose
This document records AI-assisted changes, verifies correctness, and tracks decisions made during development. All code edits, bug fixes, and feature implementations were reviewed and approved before commit.

## Changes Summary (Aug 2026)

### 1. Navbar.jsx — Support icon hidden for admin
- **Problem**: Support/help icon and mobile link visible for admin users.
- **Fix**: Conditional rendering `{user?.role !== 'admin' && (...)}` to hide support UI for admin persona.
- **Verified**: Admin sees no support link; demo user sees it.

### 2. AdminDashboard.jsx — Recent orders click-through
- **Problem**: Recent order rows needed to navigate to order detail.
- **Fix**: `onClick` → `navigate('/admin/orders?order=${o.id}')`.
- **Verified**: Clicking a recent order row navigates to `/admin/orders?order=123` showing detail panel.

### 3. AdminOrders.jsx — Focused order detail panel
- **Problem**: Need to show detailed view of a selected order.
- **Fix**: Reads `order` query param, renders patient, delivery, items, total, status, back button. List "Details" buttons set `?order=`.
- **Verified**: Admin can view order details and navigate back.

### 4. Friendly toasts across pages
- **Problem**: Alerts not user-friendly; missing on some routes.
- **Fix**: 
  - Login: invalid creds toast, admin-privilege toast, register toast, reset toast.
  - Support: `alert` → `showToast`.
  - AdminOrders: `alert` → `showToast`.
  - Prescriptions: upload error toast, checkout info toast.
- **Key fix**: `<Toast />` moved globally inside `BrowserRouter` but outside `Layout` so it shows on `/login`.

### 5. Prescription upload 500 error → fixed
- **Problem**: POST /api/prescriptions returned 500 on upload.
- **Root**: Missing `total_amount` column and limited `status` ENUM values.
- **Fix**: Database migration added `prescriptions.total_amount FLOAT` and extended `status` ENUM to include `approved, rejected, paid`.
- **Verified**: Upload returns 200; status field accepts new values.

### 6. Change password backend bug fix
- **Problem**: `change_password` route didn't persist new password.
- **Root**: `auth.py` mutated `current_user` from a different DB session than `db`; commit never persisted.
- **Fix**: Re-query user in the route's own DB session before updating hash.
- **Verified**: Old password → 401; new password → 200 after change.

### 7. Promo code / offer items: is_oflag end-to-end
- **Problem**: No distinction between offer items and regular items; discount logic unclear.
- **Root**: No `is_offer` column; no discount logic in orders; offers had no `sale_price`.
- **Fix**:
  - Added `is_offer` boolean column to `cart_items` (migration).
  - `CartItem`/`OrderItem` schemas include `is_offer`.
  - `CartItem` creation returns `is_offer`.
  - `OffersZone` tags items with `is_offer=true`, `base_price = offer.sale_price`.
  - `orders.py` discount applies ONLY to non-offer subtotal.
  - `Checkout.jsx` computes discount on non-offer subtotal, shows info toast when cart has offer items.
  - `AdminOffers.jsx`: removed coupon column/input; added global promo config card.
  - `admin.py`: added `GET/PUT /api/admin/promo`; `admin_create_offer` no longer requires `coupon_code`.
- **Verified**: Discount = 25% of non-offer subtotal (tested).

### 8. Prescription checkout modal (was instant "Pay Now", now modal)
- **Problem**: Prescription checkout was a direct "Pay Now" button with no patient/delivery/payment collection.
- **Fix**: Replaced with "Checkout" button opening a modal that collects patient name, age, gender, doctor, hospital, address, city, pincode, delivery instructions, and payment method. Then `POST /api/prescriptions/{id}/pay` with `PrescriptionPay` schema (patient/delivery/payment_method, with fallback defaults).
- **Verified**: Order created; trackable by user (`/api/orders`) and admin (`/api/admin/orders`, shows `customer_email`).

### 9. Admin approval validation (Task 1)
- **Problem**: Admin could approve prescription with no items; once approved, could not add/remove items.
- **Fix** (`admin.py`):
  - `admin_update_prescription` rejects approval when `p.items` empty → `"Add at least one medicine item before approving this prescription."`
  - `add_prescription_item` rejects when status is `approved`/`paid`.
  - `remove_prescription_item` rejects when status is `approved`/`paid`.
- **Verified**: Approve empty → 400; add item after approve → 400; remove after approve → 400.

### 10. Checkout modal readability (Task 2 — in progress)
- **Problem**: "I can't read the details inside the form" — modal used hardcoded `bg-white`; in dark mode inherited light text on white becomes invisible.
- **Fix**: Changed modal container from `bg-white` to `bg-surface-container-lowest text-on-surface`; added section headers (Order Summary / Patient Details / Delivery Address / Payment Method); increased width to `max-w-2xl`; made scrollable (`max-h-[92vh]`); explicit text colors.
- **Build**: `npm run build` passes (733ms).
- **Verified**: Endpoint `/api/offers/coupon?code=MEDCUBE20` returns `{"coupon_code":"MEDCUBE20","discount_pct":20.0}`; `/health` → `{"status":"ok"}`.

### 11. Global coupon (Task 3)
- **New model**: `app/models/promo.py` — `GlobalPromo` (id=1, code='MEDCUBE20', discount_pct=20.0, active=True).
- **Startup seed**: `main.py` `seed_global_promo()` ensures row exists.
- **Frontend**: `AdminOffers.jsx` removed coupon column/input; added global promo config card (code, discount %, active toggle, Save → `PUT /api/admin/promo`, fetched via `GET /api/admin/promo` on mount).
- **Backend endpoints**: `/api/offers/coupon?code=MEDCUBE20` validates against `GlobalPromo`; `orders.py` discount from `GlobalPromo` non-offer only; `admin.py` `GET/PUT /api/admin/promo`; `admin_create_offer` no longer requires `coupon_code`.

### 12. Admin prescriptions: hide "Add medicine" when approved
- **Problem**: Add medicine section visible even after admin approves prescription, though backend blocks adding items.
- **Fix**: Changed condition from `p.status !== 'paid'` to `p.status !== 'paid' && p.status !== 'approved'` in `AdminPrescriptions.jsx:222`.
- **Verified**: Build passes; UI hides add section when status is `approved` or `paid`.

## AI-Output Review Notes
- All edits were validated against the codebase semantics (not just string matching).
- Backend changes (`admin.py`, `main.py`, `offers.py`, `orders.py`, `auth.py`, `prescriptions.py`, `promo.py`) were tested with runtime requests (Python urllib) to confirm correct responses.
- Frontend changes (`Prescriptions.jsx`, `AdminPrescriptions.jsx`, `AdminOffers.jsx`, `Navbar.jsx`, `AdminDashboard.jsx`) were built with `npm run build` (TypeScript + Vite) with no errors.
- No secrets or keys were exposed in code or commits.
- Session-fix change_password was the most critical bug; verified flow old→401, new→200.
- Global promo end-to-end flow (seed → endpoint → discount → admin UI) was verified.
- Prescription approval validation (empty items, add/remove after approve) was verified via API requests.
- Modal readability fix required understanding theme tokens (`bg-surface-container-lowest`, `text-on-surface`) and switching from hardcoded `bg-white` to theme-consistent background.

## Open Items / Follow-Up
- Re-run full integration test suite (if any) to confirm no regressions.
- Consider whether `is_offer` should be user-editable or strictly auto-set.
- Evaluate if support requests should persist to DB (currently transient only).
- Verify admin order detail includes correct `customer_email` from prescription user.