# Home screen — matched to Designer.png

Changed files:
- `app/home-reference.css` (NEW, loaded last in `app/layout.tsx`) — all Home layout, sizes, fonts, pill.
- `app/home/page.tsx` — ornament + divider now SVG images.
- `components/guest-shell.tsx` — Home-only decoration layer (frame, circles, roses) and footer heart.
- `app/layout.tsx` — imports `home-reference.css`.
- New assets in `public/assets/home-ref/` (roses cut from the reference with transparency, SVG ornaments).
- Self-hosted fonts in `public/fonts/` (Great Vibes script, Cormorant Garamond, Figtree, Alice).

Notes:
- Only the Home route (`/home`) is restyled; other pages are unchanged.
- Sizes use container units (cqw), so the layout keeps the reference proportions on any phone width.
- No data, auth, Supabase, or admin logic was touched.
