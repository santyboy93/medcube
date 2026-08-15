# Known Issues and Limitations — MedCube

## Backend

1. **Startup crash if `app` referenced before definition** — Fixed Aug 2026. Earlier edit placed `seed_global_promo()` `@app.on_event("startup")` before `app = FastAPI()`, causing `NameError`. Relocated startup hook after `app` definition; restarted backend to resolve.

2. **Backend hangs on requests after prolonged uptime** — The uvicorn server (PID 24148 originally) accumulated many CLOSE_WAIT connections, causing new HTTP requests to hang. Restarting the backend (kill + `uvicorn app.main:app --reload --port 8000`) resolves. Likely related to frontend HMR opening many connections without closing.

3. **`demo123` password is 7 chars, below ≥8 requirement** — Seed data bypasses registration validation; change-password enforcement is ≥8. New users registering must provide ≥8 char password; `demo123` is a pre-seeded demo edge case.

4. **No refresh-token flow** — JWT access tokens are stateless; once expired, user must re-login. No `/api/auth/refresh` endpoint implemented.

5. **Prescription item removal after approval not blocked in UI** — Backend rejects `DELETE /api/admin/prescriptions/{id}/items/{item_id}` when status is `approved`/`paid` (validation added). However, the AdminPrescriptions.jsx UI only hides the "Add medicine" section; the remove item button may still appear in the expanded detail view and the backend will reject it with 400. Consider also hiding remove button when approved.

6. **`GlobalPromo` single-row assumption** — Only one global promo row exists (id=1). No per-user or time‑limited promos. If need arises for multiple codes, schema requires extension.

7. **File upload MIME validation may be lenient** — Backend accepts PDF/PNG/JPG; other types may upload but could fail to preview. No server‑side virus scan.

## Frontend

8. **Modal readability in light vs dark theme** — The fix switched from `bg-white` to `bg-surface-container-lowest` with `text-on-surface`. This works for dark mode (contrast correct). In light mode, the same tokens produce a dark-surface panel on a light page — visually different but still readable. No visual design mockup was provided; pixel-perfect match may vary.

9. **`mc-input` token resolution depends on Tailwind config** — The `bg-surface-container-lowest` and `text-on-surface` CSS classes are `@apply`d from Tailwind theme. If the project's Tailwind config redefines or omits these tokens, the modal may fall back to unstyled elements. Verified working with current config.

10. **Support alerts are transient** — No persistent ticket storage; page reload or navigation away loses the message. Noted in assumptions.

11. **Admin order detail shows full patient email** — If privacy regulations apply, displaying full `customer_email` in the admin order list may need masking (e.g., `user@********.com`). Not implemented.

## Assumptions (repeated for visibility)

- MySQL 8.x on localhost:3306
- Frontend on port 5173, backend on port 8000
- Demo accounts: `demo@medcube.com`/`demo123`, `admin@medcube.com`/`admin123`
- One global promo row seeded at startup
- Tailwind theme tokens: `bg-surface`, `bg-surface-container-lowest`, `text-on-surface`, etc.
- One admin account with `role='admin'`
- GST 18% hardcoded
- No cloud storage for prescription files

## Future Considerations

- Persistent support tickets (DB model + status tracking).
- Refresh-token endpoint for JWT.
- Multiple/global promo codes (extend `GlobalPromo` or add `Offer.coupon_code` migration).
- Admin remove-item blocking in UI (match backend validation).
- Theme switchable (light/dark) — ensure contrast in both modes.
- Admin order list pagination for large datasets.
- Password policy enforcement at registration (≥8 chars).