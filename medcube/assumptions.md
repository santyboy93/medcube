# Assumptions and Ambiguous Requirements

## Assumptions
1. **MySQL 8.x on localhost:3306** — The README and backend config assume MySQL reachable at `127.0.0.1:3306` with root user and no password (or password set in `.env`). If MySQL uses a different host/user/password, the `.env` `DATABASE_URL` must be updated.
2. **Demo accounts exist** — `demo@medcube.com`/`demo123` and `admin@medcube.com`/`admin123` are pre-seeded. Other users must register themselves.
3. **Frontend runs on port 5173, backend on port 8000** — Vite dev server HMR on 5173; uvicorn on 8000. API base in `frontend/src/api/client.js` is `http://localhost:8000`.
4. **One global promo row** — Only a single `GlobalPromo` row is expected (id=1). No multi-row or per-user promo logic.
5. **File uploads stored locally** — Prescription files are stored on disk under `backend/uploads/` and served at `/uploads/`. No cloud storage (S3) integration.
6. **Tailwind CSS configured** — Frontend uses Tailwind with theme tokens (`bg-surface`, `text-on-surface`, etc.) defined in `tailwind.config.js` or `style.css` `:root` variables.
7. **JWT auth stateless** — Access token persists until expiry; refresh token flow not implemented.
8. **Single admin account** — Admin privileges are role-based (`role='admin'` in user table). No separate admin super-user logic.
9. **Prescription file types** — Accepted: PDF, PNG, JPG. Other types may not preview correctly; backend validates MIME type.
10. **GST 18%** — Tax rate is hardcoded as 18% in `orders.py`. Not configurable via UI.

## Ambiguous Requirements
1. **"Readable checkout modal"** — User reported text unreadable inside the form. Investigation revealed the modal used hardcoded `bg-white` while the app theme uses surface tokens; switching to `bg-surface-container-lowest` with `text-on-surface` resolves contrast in both light and dark themes. Final UI decision may vary.
2. **Coupon: product-specific vs global** — Original design had `coupon_code` on `Offer` model (product-specific). Changed to a separate `GlobalPromo` table so one code applies to entire cart. The transition left some ambiguity: whether old offer-level coupons should be migraded or simply deprecated.
3. **`is_offer` flag origin** — Unclear whether `is_offer` should be set manually by the user or auto-detected when an offer is added via `OffersZone`. The current implementation sets it in the `OffersZone` cart-adding logic; manual cart entry may need explicit flag.
4. **Password minimum length** — Seed data uses `demo123` (7 chars) which violates ≥8 requirement. The register route appears to bypass validation (or password hashing tolerates shorter). The change-password route enforces ≥8. Ambiguous whether registration should also enforce ≥8.
5. **Support ticket persistence** — Requirement is unclear: should support requests be stored in DB (as tickets) or only show transient alerts? Current implementation uses transient `showToast` with no DB model.
6. **Admin order detail scope** — Whether admin order list should include full patient details (address, payment) or just summary (email, total, status) is not fully specified. Current implementation shows full detail panel on row click.
7. **Prescription item removal after approval** — Backend currently blocks removal when status is `approved`/`paid` (validation added in admin.py). UI also hides add section. Ambiguous whether removal should also be blocked in UI (currently not explicitly blocked, only add is hidden).
8. **`mc-input` token resolution** — The `mc-input` CSS class uses `@apply` for theme tokens (`bg-surface-container-lowest`, `text-on-surface`). Ambiguous whether these tokens are defined in Tailwind config or CSS `:root`; may vary across theme light/dark modes.