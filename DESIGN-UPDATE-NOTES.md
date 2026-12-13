# Marvin & Carmela — Design Update

## What changed
- Added a final guest-facing wedding design layer in `app/approved-wedding-design.css`.
- Applied the supplied pink watercolor background and the existing red rose artwork from `public/assets/`.
- Standardized guest pages to use two coordinated rose clusters (upper-left and lower-right).
- Updated My Invitation to use only the top-left and lower-right rose clusters, one wedding-ring illustration, a double champagne-gold frame, and burgundy typography.
- Removed the extra wedding-ring ornament from the shared guest shell. Home now displays only the single ring artwork in its welcome section.
- Set Alice as the ordinary text family and Halimum as the decorative script family, with graceful fallbacks.
- Updated the Home greeting so the guest's personalized name uses the decorative script family.
- Preserved existing routes, components, Supabase calls, authentication, guest personalization, and data logic.

## Font file note
The uploaded ZIP did not include the actual Halimum font file. The theme is configured to load
`public/fonts/Halimum.woff2`. Add your licensed Halimum webfont at that exact path to use the
exact typeface shown in your reference. Until then, the browser uses the bundled Allura/Great Vibes
fallback. Ordinary text uses Alice.

## Environment file
For safety, `.env.local` was not copied into this updated ZIP because it can contain private
Supabase and Cloudinary credentials. Use `.env.example` as the template and restore your own
environment values in a local `.env.local` file.

## Run locally
1. Open the `Marvin-Carmela-Wedding` folder in VS Code.
2. Restore your own `.env.local` values.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

## Verification
The project source and asset paths were inspected and the edits were checked for the expected
components and files. A full Next.js build/typecheck could not be completed in this environment
because dependency installation did not finish. Please run `npm run typecheck` and `npm run build`
locally after installing dependencies.
