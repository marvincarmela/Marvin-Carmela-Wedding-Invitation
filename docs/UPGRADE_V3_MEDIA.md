# V3 Supabase Wedding System — Visual & Media Upgrade

This upgrade is **based on V3 (Supabase Auth + Supabase PostgreSQL + Cloudinary)**. It is **not** the separate Neon / dual-database V4/V5 branch.

## Upgrade safely

1. Stop `npm run dev` with `Ctrl+C`. Back up your existing project and your `.env.local` (do not publish it).
2. Extract this ZIP to a **new folder**; don't paste V5's `.env` into V3. Copy only your existing **V3** `.env.local` into the extracted project root, alongside `package.json`.
3. In your **existing Supabase project**, open **SQL Editor** and execute **only** `supabase/003_program_images.sql`. This adds `public.program_images`, an additional table; it does not delete the guests, PIN records, wedding data, or opening statuses. Do not re-run the initial setup unless you're creating a fresh database.
4. Ensure these environment values are configured: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PIN_PEPPER_HEX`, `PIN_ENCRYPTION_KEY_HEX`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
5. Run `npm install` and `npm run dev`. Open `http://localhost:3000/admin/login` and sign in using the existing admin account.
6. Confirm Home has four photo-style navigation cards and no square Splash artwork fragments.
7. **Admin → Dress Code:** upload the poster/outfit image and save title/instructions. Guest Dress Code displays that image at natural aspect ratio.
8. **Admin → Wedding Program:** upload one or multiple program images. In the guest site, Program → Program displays all published program images **vertically in order**, scrolling naturally. Images can be reordered or hidden. The previous editable text timeline remains as a fallback when there are no published program images.
9. **Admin → Wedding Program → Venues:** upload one Ceremony image and one Reception image. Details remain editable, and guest venue pages use the pictures.
10. **Admin → Photo Gallery:** choose **up to 100 images per upload batch** (JPG, PNG, WEBP or AVIF, max 10 MB each). Up to three images upload concurrently, progress and failures appear, and uploaded photos remain drafts until you Publish them.
11. Test guest navigation and media presentation on a real cellphone. Test with both fast and slow networks and ensure large uploads fit your Cloudinary plan quotas.

## Media privacy and launch checklist

The V3 scaffold uses **signed Cloudinary uploads** but **public delivery URLs**. Publishing controls which photos appear in the guest gallery, **not** whether a known Cloudinary URL can be opened outside the app. Do not upload private or confidential images until restricted delivery / expiring signed URLs are implemented. Uploaded Dress Code, Venue, Program, and Gallery URLs are currently public Cloudinary URLs.

Only users with Supabase admin sessions may sign uploads and manage images. Cloudinary dynamic folders use signed `asset_folder` and `public_id_prefix` parameters to preserve folder organization and the server-side public ID checks. The signature is computed server-side and Cloudinary API secret is never embedded in browser source. A max of 100 gallery images is a **per-selection cap**, not a promise that uploading 100 images is supported by every account's plan / browser / network. Test with small batches first.

The original Splash → Envelope lock zoom → PIN → first-time reveal → Home, 24h guest session and once-only envelope logic are not intentionally changed. The old project must remain deployed until this upgrade passes full build and end-to-end testing.

**Validation limits:** TypeScript/TSX files have been parsed for syntax, but the complete `npm run build` and live Supabase/Cloudinary integration were **not** run in this packaging environment (package registry dependencies were unavailable here). Run `npm run typecheck` and `npm run build` on your own machine before deployment.
