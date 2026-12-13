# Real-time Wedding Content + Gallery Operations (review branch)

## Scope
Preserves the existing Next.js layout, CSS theme, login sessions, opening effects and guest/admin navigation.

- Admin changes to wedding details, Dress Code (text/poster), photos, program events/images, venues and guest display names trigger a lightweight update signal.
- Authenticated guest screens refresh *only Next.js server-rendered data*, not the browser document. No envelope re-opening.
- Supabase Realtime **public broadcast contains only an empty notification**; protected content is read from existing authenticated server components. No photos, PINs, private records or guest names are broadcast.
- A 30-second authenticated revision check recovers missed notifications and reconnects. If migration is missing or temporarily unavailable, a 30-second client-side refresh is used.
- Guest gallery has album/category tabs determined by published photo records, plus a per-photo Save Photo link authorized by the guest session.
- Admin Photo Gallery has Publish All / Delete All **for the selected album name**. Delete All asks for confirmation, then safely processes batches of up to 10 photos. Existing individual actions remain unchanged.
- Official Program images remain in /program/timeline and are not mixed into Photo Gallery albums.

## Setup required (before expecting Realtime)
Run `supabase/005_live_content_updates.sql` in the correct Supabase SQL Editor after migrations 001–004. This creates an RLS-protected revision counter and non-sensitive Realtime broadcast triggers. No destructive migration. Check the Supabase Realtime service is enabled.

## Verification checklist
1. Log in as guest on one phone/browser; open Gallery and Dress Code; keep page open.
2. From a separate admin session, publish, replace, unpublish and delete gallery photos. Guest view updates automatically without manual refresh.
3. Edit Dress Code title/instructions/poster; check guest Dress Code updates.
4. Update Program images, timeline, venues, reminders, wedding date; check the respective guest page updates.
5. Create albums via photo album names; select guest album tabs and verify only published photos appear. Rename the album of a photo and verify grouping changes.
6. Try guest Save Photo; verify file downloads to Android Downloads (Gallery indexing varies by phone/browser).
7. Use Publish All / Delete All on a specific album and verify photos in other albums and official Program images are untouched.
8. Check confirmation cancellations and partial Cloudinary deletion failures. No credentials or photo bytes are logged.
9. Verify guests without a valid PIN session cannot access image download endpoint or revision API.
10. Check mobile and desktop, run `npm ci && npm run typecheck && npm run build` before merging.

## Review and deployment
Do **not** merge directly to `main` or deploy production without review.
