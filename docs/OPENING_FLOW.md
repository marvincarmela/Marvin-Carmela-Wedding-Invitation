# Approved opening flow — v0.2

## New guest, first PIN verification

1. `GET /` displays floral Splash artwork (no authentication cookie and no prior-use UI hint).
2. Begin Invitation -> `GET /envelope` shows the CLOSED envelope.
3. Tap golden seal or Open Invitation -> seal zoom/lock transition -> `GET /pin`.
4. PIN submitted to `POST /api/guest/login`; no PIN is checked in client code.
5. Server verifies the PIN, creates a guest session that expires **24 hours from issuance** (non-sliding), and returns `firstOpening: true` only if `guests.invitation_opened_at` is null.
6. UI navigates to `GET /invitation-reveal`. After success, envelope opens and an HTML invitation card slides out.
7. `POST /api/guest/opened` (valid guest session required) records `invitation_opened_at`.
8. Guest goes to `/home`.

## Returning guest, same browser / same browser profile

- During valid 24-hour session, public URL `/` redirects straight to `/home`.
- After exactly 24 hours, guest session is expired and `GET /` redirects straight to `/pin` using a non-authentication browser cookie `mc_invitation_seen` (365-day lifetime).
- Once a correct PIN is entered again, server sees `invitation_opened_at`, returns `firstOpening: false`, and UI goes straight to `/home`. The opening animation is never repeated.
- Expired sessions are rejected server-side even if a browser retains cookies.
- If the guest clears browser storage or changes browser, the Splash can appear again. The database still remembers envelope opening; after PIN, goes straight to Home.
- If PIN is wrong, no session is created, envelope stays closed and PIN screen displays an error.
- If PIN is revoked or account disabled, deny access even with an old cookie.

## Security notes

- `mc_invitation_seen` is **not** an authentication mechanism: it only avoids replaying onboarding UI. An attacker can set it without gaining access.
- Real session = random 32-byte cookie token (HttpOnly, SameSite=Lax, Secure in production), only its SHA-256 digest stored server-side. Both cookie and database session expire in 24h (not renewable through page visits).
- `guests.invitation_opened_at` is per guest account, not per phone. This implements "only open once" consistently across devices.
- Same phone using different browsers, incognito, or cleared cookies does NOT share login — that is expected secure browser behavior.
- If an invitation was opened but the final opened-status API cannot complete, the reveal is retried after PIN rather than silently treating it as opened.

## Existing database upgrade

Run `supabase/002_first_opening_and_24h_sessions.sql` once. It safely adds the new column, then clears earlier 7-day sessions so they cannot bypass the updated 24-hour policy.

## Remaining work

- The starter currently uses image cross-fades and a layered HTML invitation card. For a true 3D envelope, hand-cut independent layered assets (back/flap/front/seal) based on approved artwork; do not treat full-screen artwork as separated physical layers.
- Test against a real Supabase database and mobile browser after configuring `.env.local`.
