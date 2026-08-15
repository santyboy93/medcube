# Requirement Analysis — MedCube Healthcare Dashboard

## Project Overview
A full-stack healthcare platform with two personas:
- **Regular users** can upload prescriptions, view their prescription list, and checkout (placing orders).
- **Admins** can approve/reject prescriptions, manage offers/coupons, and view orders.

## Core Features
1. **Prescription Upload** — Users upload prescription files (PDF/PNG/JPG, max 5MB). Backend validates file type and stores file path.
2. **Prescription Approval** — Admins review prescriptions; can add/remove medicine items before approving. Once approved, items can no longer be added.
3. **Prescription Checkout** — After approval, users pay via the prescription checkout modal, providing patient details, delivery address, and payment method. This creates an order trackable by both user and admin.
4. **Offer/Coupon System** — Offers can be added to cart (OfferZone). Discounts apply only to non-offer items. A globally configurable coupon (GlobalPromo) can be applied at checkout.
5. **User Authentication** — Login/register with email/password. Password change with session fix. Demo accounts provided.
6. **Admin Dashboard** — View recent orders, focused order detail panel, prescription management, global promo configuration.

## API Resources
- `/api/auth/*` — Login, register, change password, reset password
- `/api/prescriptions/*` — User upload, list own prescriptions, checkout
- `/api/admin/prescriptions/*` — Admin list, approve/reject, add/remove items
- `/api/orders/*` — Create orders, user order list, admin order list with customer email
- `/api/offers/*` — Create offers, validate coupon code
- `/api/admin/promo` — GET/PUT global promo code configuration
- `/api/support` — Support contact form

## Persona Flows
### User Flow
1. Register/Login
2. Upload prescription (file + medicine name)
3. Prescription status: `pending` → admin approves/rejects
4. After approval: "Checkout" button appears → modal opens → fill patient/delivery/payment → place order
5. Order appears in user's order list; admin can see customer email

### Admin Flow
1. Login with admin creds
2. View prescriptions awaiting approval
3. Add medicine items (blocked if approved/paid)
4. Approve prescription (blocked if no items)
5. After approval: user can checkout
6. View all orders with patient details
7. Configure global coupon code and discount %
8. Manage offers (add to cart, validate coupon)