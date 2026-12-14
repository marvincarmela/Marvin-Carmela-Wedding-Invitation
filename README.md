# V3 Supabase — Image UI and Upload Upgrade

**Start here:** [`docs/UPGRADE_V3_MEDIA.md`](docs/UPGRADE_V3_MEDIA.md).

This is an upgraded Supabase V3 version (not Neon). It adds photo Home cards, a Dress Code admin editor, Ceremony/Reception uploads, multiple scrollable Program images, up to 100 gallery photos per batch, and guest/admin loading feedback. **The existing wedding PIN and 24h session flow is retained.**

---

# Marvin & Carmela — New Wedding Invitation Website

A **NEW** Next.js wedding project, not a modification of an existing repository.

## Status: first runnable development milestone (not production-ready)

Included in this source package:
- Your provided floral reference images, Splash art, and envelope closed/open art.
- Locked-envelope seal zoom before PIN, first-success-only envelope opening, responsive ivory/rose design, floral guest pages.
- Working navigation: Splash > **Closed Envelope > seal zoom > PIN > one-time Invitation Reveal** > Home > My Invitation / Program / Dress Code / Gallery.
- Program > Timeline and Program > Venues > Ceremony / Reception.
- Protected **24-hour, non-sliding guest session** based on admin-assigned 8-digit PINs. Valid returning sessions skip Splash and envelope; expired sessions ask for PIN and skip the opening animation afterward.
- Admin login, dashboard, guest account/PIN management, event ordering and publishing, venue and wedding-details forms.
- Cloudinary signed **uploads**, gallery publication flags, and photo deletion.
- Supabase schema, RLS, atomic distributed PIN rate limit, encrypted admin PIN retrieval, hash-only guest session cookies.

**Before production:** install dependencies, configure secrets and cloud services, run a complete production build/tests, audit all authorization and media privacy, and approve the final artwork/animations. In particular, this milestone uses **public Cloudinary delivery URLs** for uploaded images; hiding an unpublished photo from the application does NOT secure an already-known public Cloudinary URL. Do not upload private/confidential wedding photos until authenticated or expiring signed delivery is implemented. The envelope currently uses layered artwork plus a live DOM invitation-card effect, not fully separated photo-realistic physical envelope pieces. The full detailed program modules (entourage, acknowledgements, etc.) are follow-on work.

## 1. Windows prerequisites

Install Node.js (20.9+ supported by Next.js 16; Node 22 LTS recommended), VS Code, and Git.

Download this project ZIP, extract it, open the `marvin-carmela-wedding` folder in VS Code, and open the integrated terminal.

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. You'll see the Splash artwork and opening envelope even before connecting the database. The PIN step intentionally blocks login until you configure the backend.

To build for production after configuration:

```powershell
npm run typecheck
npm run build
```

## 2. Create the Supabase database

1. Create a **new** Supabase project at https://supabase.com/dashboard.
2. Open SQL Editor and run `supabase/001_initial.sql` (already includes opening status). If upgrading a previous version, also run `supabase/002_first_opening_and_24h_sessions.sql`.
3. Open Project Settings > API, and copy the Project URL, publishable/anon key, and secret service-role key.
4. Open Authentication > Users and use **Add User** to create an admin email/password account. Store these securely.
5. Copy the newly created admin's UUID. In Supabase SQL Editor run (replace the UUID):

```sql
insert into public.admins (id)
values ('PASTE-YOUR-ADMIN-AUTH-USER-UUID-HERE');
```

**Do not insert an admin ID that does not belong to an `auth.users` account.**

## 3. Environment variables (DO NOT COMMIT)

From the project root, create `.env.local` using `.env.example` as a guide:

```powershell
Copy-Item .env.example .env.local
```

Populate these variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
PIN_PEPPER_HEX=64_HEX_DIGITS
PIN_ENCRYPTION_KEY_HEX=64_DIFFERENT_HEX_DIGITS
CLOUDINARY_CLOUD_NAME=your-cloud
CLOUDINARY_API_KEY=your-key
CLOUDINARY_API_SECRET=your-secret
```

Generate each independent 32-byte secret with the command below, run **twice** and use a different result for each `PIN_*` setting:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never share your `.env.local` in a chat or commit it to GitHub. Never lose your `PIN_ENCRYPTION_KEY_HEX`; existing PINs cannot be revealed without it. Changing the pepper breaks the ability to validate issued PINs until they are regenerated.

Restart the dev server after changing environment variables.

## 4. Create and test a guest

1. Visit `http://localhost:3000/admin/login`.
2. Sign in with the admin email and password created in Supabase Auth.
3. Open **Guest Management** > add a guest's real name > Generate PIN & Create Guest.
4. Copy the PIN using the Reveal / Copy controls beside the name.
5. Open a **private/incognito browser window**. Navigate to `http://localhost:3000`.
6. Click **Begin Invitation** > tap **golden wax seal** or **Open Invitation** (it zooms into the lock) > type the guest PIN.
7. First valid PIN opens the envelope and slides an invitation card out before personalized Home. Refresh the public URL during the same 24-hour session: it should skip to Home. After expiry, enter PIN again and go straight Home. Test My Invitation, Program, Dress Code and Gallery.
8. From the admin, set the wedding date, program, venues and dress instructions. Guest pages should reflect saved data.

PINs are never supplied by guests via public registration. An authorized administrator creates each guest first. Admin login remains separate.

## 5. Set up Cloudinary photos

1. Create a Cloudinary account at https://cloudinary.com/.
2. Copy the cloud name, API key and API secret into `.env.local`.
3. In Admin > Photo Gallery, upload a small non-sensitive test image. The app requests a server-side signature, then uploads directly to Cloudinary.
4. The image is saved as a **draft**. Click **Publish** to show it in the guest gallery.
5. Click **Delete** to remove both the Cloudinary asset and its database record (CDN cache invalidation may take time).

**Privacy limitation:** this starter uses ordinary public Cloudinary delivery. For genuine guest-only image confidentiality, upgrade uploads to `authenticated` delivery and serve signed expiring access URLs with authorization checked on each request before production launch.

## 6. Deploy to Vercel

After production testing:

1. Initialize a **new** Git repository, and push it to your own new GitHub repository.
2. Import that repository in Vercel.
3. Add server and public environment variables to the Vercel Project settings.
4. Redeploy to apply variables and use the production URL as the public invitation link.
5. Admin always signs in via `/admin/login`; the public URL starts with the Splash screen.

Do not put the service-role key, encryption key, pepper or Cloudinary API secret into any `NEXT_PUBLIC_` environment variable.

## 7. Files

- `app/` — Next.js routes, layouts and API endpoints.
- `components/` — guest pages, PIN form, admin tools and photo gallery.
- `lib/` — Supabase clients, PIN encryption, sessions and data readers.
- `public/assets/` — approved uploaded wedding reference images (copied unchanged).
- `supabase/001_initial.sql` — database schema, RLS and atomic PIN throttling.
- `supabase/007_pin_wrong_attempts_lock.sql` — PIN protection: only wrong PINs count; 5 wrong tries lock that device address for 10 seconds with a live countdown. Run once in the Supabase SQL Editor BEFORE deploying code v73. (006 is superseded.)
- `docs/approved-design-montage.jpg` — your screen design reference.

See `docs/OPENING_FLOW.md` for complete first-time, returning visitor, expiry and opening-state semantics.

## 8. Scope and remaining launch work

This is a **development scaffold with implemented pages and server routes**, not a declared complete or deployed wedding system. This package still requires actual Supabase-connected end-to-end testing and visual review before production. Additional work needed: animated independent envelope layers, cleaner blank floral backgrounds with no embedded lettering, review screen-by-screen against the visual reference, complete ceremony/entourage/acknowledgment modules, Cloudinary authenticated media access, stronger security testing (including origin verification, audit review, expired sessions, repeated requests), complete accessibility and mobile testing.

## Official references

- Next.js installation: https://nextjs.org/docs/app/getting-started/installation
- Supabase SSR authentication: https://supabase.com/docs/guides/auth/server-side
- Cloudinary Upload API: https://cloudinary.com/documentation/image_upload_api_reference

## Version 3 — Sound and PIN design improvements

- PIN page no longer repeats full Splash JPEGs as decoration. The dedicated transparent floral corner asset avoids maroon rectangles, duplicated wording and overlaid text.
- More polished responsive ivory PIN card, soft gradient background, gold details and focus styles.
- Original 8-bar gentle instrumental in `public/audio/wedding-ambient.ogg`, plus original `seal`, `reveal`, `success`, and `tap` sound effects. These are created for this project and are not copies of commercial songs.
- Music starts **only after the first user interaction**, due to browser autoplay restrictions. A persistent Music on/off button appears on guest pages; preference is remembered only for audio. No music on admin screens.
- Audio is intentionally low-volume. To replace the track later, provide your own authorized audio file and update the path in `components/wedding-audio.tsx`.
- No authentication rules changed in this update. The 24-hour PIN session, first-opening status and Supabase prerequisites from V2 remain in place.
- If the PIN page says "Administrator setup needed", populate `.env.local` and configure Supabase per section 2–4. The PIN cannot be tested successfully until that is done.

## V3 Media & Text Editing Upgrade (before GitHub/Vercel)

See [`docs/MEDIA_AND_TEXT_EDITING.md`](docs/MEDIA_AND_TEXT_EDITING.md). After existing setup and `003_program_images.sql`, run **`supabase/004_media_editing.sql`** in your current Supabase project. This preserves guests, pins, 24-hour sessions, and wedding data while adding server-side Cloudinary image replace/delete support for Dress Code and Venue images. Program events, captions, venue details, dress instructions, gallery titles/albums and their photos are now editable in the admin.
