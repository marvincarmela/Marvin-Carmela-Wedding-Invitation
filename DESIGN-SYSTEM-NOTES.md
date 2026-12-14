# Marvin & Carmela — site-wide design system

One stylesheet controls the identity of every page: `app/design-system.css`
(imported last in `app/layout.tsx`, so it wins over the older theme layers).

## Identity
- Primary maroon: `#560000` (top bars, headings, buttons, pill, admin sidebar/table headers)
- Background: your uploaded pink watercolor → `public/assets/design/pink-watercolor-bg.jpg`
  (only trimmed of the screenshot border; painted on `body::before`, fixed, `cover`)
- Gold accents `#c8a24a`, ivory cards, red roses (cut from your reference with transparency):
  `rose-top-left.png`, `rose-top-right.png`, `rose-bottom-right.png`
- Fonts (self-hosted in `public/fonts`):
  - **Sacramento** → "Marvin" and "Carmela"  (`.cn-name`)
  - **Ephesis** → "&" and every other script text (`.cn-amp`, `.script`, page titles, "Dear …")
  - Playfair Display → headings / top bar / buttons labels;  Figtree → body text
- `components/couple-names.tsx` splits "Marvin & Carmela" so each part gets its own font.

## Pages covered
Splash `/`, Envelope, PIN, Invitation reveal, Home, My Invitation, Program, Timeline,
Venues (+ detail), Dress Code, Gallery (+ lightbox), Reminders, Admin login, Admin dashboard,
Guests, Photos, Program, Dress Code, Details.

## Shared shell
`components/guest-shell.tsx` now draws the same frame, roses, rings and footer on every guest page.
Sizes use container units (`cqw`), so proportions match the reference on any phone width.

No backend, auth, database, API, music or routing logic was changed.

## Round 2 — floral set
- One floral set for every page, cut from the homepage reference with transparency:
  `public/assets/design/rose-top-left.png`, `rose-top-right.png`, `rose-bottom-right.png`.
  The bottom roses are anchored to the bottom of the page container, so they stay complete on long pages.
- Guests are NOT imported through the app (no Excel upload, no `exceljs`). Guests + PINs were added with the
  separate `Marvin-Carmela-Import-Guests.sql` (run once in Supabase SQL Editor, then delete it).

## Round 3 — burgundy opening screens
- Splash (`/`), envelope (`/envelope`) and reveal use the burgundy artwork with the red roses:
  `public/assets/splash-burgundy.jpg`, `envelope-burgundy.jpg`, `envelope-burgundy-reveal.jpg`.
- Names stay live text (Marvin / Carmela = Sacramento, & = Ephesis); buttons sit on the pills drawn in the artwork.
- Styles: "OPENING SCREENS (burgundy)" section of `app/design-system.css`.
- My Invitation page keeps the earlier card design.

## v26 — 7-image scroll
envelope -> PIN -> /home = one scroll of public/assets/scroll/page-1..7.jpg. Replace a page by overwriting the file with the same name. Old content pages (/invitation, /program, /dress-code, /reminders) redirect to /home.

## v32 — petals on every page
`<PetalRain/>` in app/home/page.tsx draws 14 falling rose petals in a fixed layer (`.petal-rain` in design-system.css) over all 8 pages. Edit the `petalSpecs` list to change count/size/speed; hidden when the guest prefers reduced motion.

## v35 — text animations + music
- components/type-on.tsx: `<Typed>` (letter-by-letter typewriter, used for guest name + Marvin & Carmela) and `<Rise>` (rise + fade, used for message and Thank You text). Start when scrolled into view, run once, skipped for reduced motion.
- Music (v36): the song "On This Day" plays from a YouTube player card between page 1 and page 2 (SONG_ID in app/home/page.tsx). The old ambient loop and tap sounds are off on /home so they don't clash.

## v37 — song auto-plays after the PIN
components/song-player.tsx uses the YouTube IFrame API: starts automatically on /home (if the phone blocks sound, the first tap starts it) and a floating Music on/off button lets guests turn it off; the choice is remembered per device (localStorage 'mc-song').

## v38 — soundtrack block layout
Roses (fl-top-a) hang from the top edge, small wine-glasses icon (public/assets/design/wine-glasses.png, cropped from your image 7) above the centred text, then the player card.

## v39 — typewriter reveal for the script text in pages 2-7
- The script-font words (Marvin & Carmela, semi-formal attire, Entourage labels, WEDDING timeline, the days, See you there!, Celebration, Los Compañeros Garden) were cut out of the page pictures: page-2..7.jpg now have that text removed, and each word is a transparent PNG in public/assets/scroll/txt/.
- lib/script-text.json lists every PNG with its position, letter count and speed; components/script-wipe.tsx reveals it left to right in steps when it scrolls into view.
- If you replace page-2..7.jpg with a new picture, clear lib/script-text.json (set the page's list to []) or the old words will be drawn over the new picture.

- Page 4 (Wedding Entourage) is intentionally NOT animated: it uses the original picture, unchanged.

## v41 — music starts from the PIN button
components/global-song.tsx keeps ONE YouTube player in the layout. The "Unlock My Invitation" tap starts it (a real user gesture, so phones allow the sound), it keeps playing on /home and /gallery, and it is drawn over the soundtrack card (#song-slot). If the PIN is wrong it is paused again. Floating Music on/off button; choice remembered per device. Song id: lib/song.ts.

## v42 — animations replay
Text animations (typewriter, rise, script wipe) now reset when the text has fully left the screen and play again each time it scrolls back into view (components/type-on.tsx, useInView).

## v43
Removed the "Scroll to see the details" button on page 1 and the animation on the WEDDING timeline heading (page 5 is the original picture again).

## v44
The script word "timeline" was removed from the page 5 heading (it overlapped the D of WEDDING); the heading is now just WEDDING, and the second D was rebuilt cleanly.

## v45 — the song is a real video
Put your video at public/video/on-this-day.mp4 (H.264 + AAC, ideally 10-25 MB). It starts after the PIN and the Music on/off button turns the video AND its sound on/off. Until the file exists the YouTube version (lib/song.ts) is used.

- v46: the video is shown whole (object-fit: contain) so lyrics or text near its edges are never cropped.

- v47: real video placed at public/video/on-this-day.mp4 (H.264/AAC, 1080p, 3:49, 6.4 MB). New optional lyrics panel under the video card (components/lyrics-panel.tsx): reads public/video/lyrics.vtt or lyrics.lrc supplied by the owner and follows the video time via window.mcSong.time(); no file = nothing shown. No song text is included in the code.

- v48: tools/lyrics-maker.html (offline helper, not part of the site) - paste your own lyrics, stamp each line while the video plays, download public/video/lyrics.vtt. No lyrics are included in the project.

- v49: the "Our soundtrack" block (video card, roses, glasses, lyrics) was removed. The song is audio only now (public/audio/on-this-day.m4a, 3.7 MB, extracted from the owner video), played by components/global-song.tsx with an Audio element; YouTube/video code and the lyrics panel + lyrics-maker tool were deleted. Music on/off button, start after PIN, loop - unchanged.

- v50: the song was changed to public/audio/wedding-song.mp3 (owner-supplied mp3, re-encoded 128 kbps, ~3.7 min); lib/song.ts SONG_AUDIO points to it. Player behaviour unchanged.

- v51: soft seams - each page after the first overlaps the previous one by 12% of the width and its top edge fades in (CSS mask in design-system.css, "v51" block), so there is no flat cut line between pages. Thank-you page uses the same fade on the whole block.

- v52: song made louder: public/audio/wedding-song.mp3 re-encoded from the original with gentle compression + gain + limiter (about +2.6 LU: -15.3 -> about -12.7 LUFS, true peak under -0.9 dBFS). Player volume stays at 1.0 (the maximum an <audio> element allows); to change the level again, re-encode the file.

- v53: owner flower (public/assets/design/seam-flower.png, white background removed) laid across 6 page joints; placement table `seams` in app/home/page.tsx (side, x, w, rot, dy, flip), CSS `.seam-flower` in design-system.css. The joint into the Thank-you page has no flower. Delete an entry from `seams` to remove one flower.

- v54: page joints reworked. (1) The end of each page picture fades out to pink and the top of the next fades in (7cqw each, no overlap - CSS block "v55"); (2) a garland of two whole owner flowers (seam-flower.png) lies across the joints that have roses (`seams` in app/home/page.tsx; the joint into the Dress code page is pink/pink so it has none); (3) `.scroll-column{overflow-x:clip}` so the flowers hanging past the edge never create sideways scrolling. A mirrored-edge trick was tried and dropped (looked like a kaleidoscope).

- v55: two silent looping videos (public/video/toast.mp4 champagne toast, cake.mp4 cake cutting; posters *-poster.jpg) in tilted photo frames in a new block just before "The Celebration continues" (components/polaroid-video.tsx + `.memories` CSS, v56 block). They start by themselves when scrolled into view, loop, have no controls and ignore touches (pointer-events none; if something pauses them while visible they restart), pause when off screen. Music (wedding-song.mp3, on/off, auto after PIN) is unchanged and independent. The YouTube soundtrack block stays removed.

- v55 (REBUILD from the Canva screen recording): /home is now ONE continuous page (no stacked picture pages, so no joints/seams): Welcome -> flower garland + "Marvin / & / Carmela" -> invitation details -> dress code -> two moving photos + reception -> maroon Wedding Entourage card -> Gentle reminders -> Counting down / See you there. All text is live HTML (fonts: Allison for the thin script text, Bodoni Moda for the serif text - public/fonts), placed at the exact positions measured from the video. Layout = app/home/page.tsx (positions in "design px" of an 886-wide layout; 1 unit = 1/886 of the phone width). Font sizes / letter spacing measured against the video are in app/home/flow-sizes.json (edit a number there to make a text bigger/smaller). Pictures: public/assets/flow/ (flow-bg.jpg = continuous pink watercolor background; garland / clusters / silhouette are cut-outs taken from the video). The YouTube soundtrack block, the timeline page and the old Thank-you page are NOT in the Canva video, so they are gone. Guest name is now plain italic serif like the video (the Allison script version can be restored in page.tsx: the line with id="guest"). The two videos (public/video/toast.mp4, cake.mp4) autoplay while scrolling, loop, cannot be paused. Falling petals and the music button/auto-play after the PIN are unchanged. The old page pictures (public/assets/scroll) and components script-wipe/scroll-image are no longer used by /home.
- v57: the handwriting texts (Marvin & Carmela, Marvin / Carmela, semi-formal attire, Celebration, Wedding Entourage, the days, See you there!) are now exact pictures taken from the Canva video (public/assets/flow/script-*.webp), written out left to right when they scroll into view (components/script-wipe.tsx). All other text stays live text.
- v58: background = the owner's own watercolor picture (public/assets/flow/flow-bg.jpg is built from it: random zoomed crops soft-blended into one long page, no seams). The empty stretches between the parts are shortened (CUTS / Y() at the top of app/home/page.tsx: each [line, amount] removes that much space below that line - make the numbers smaller to get the Canva distances back). Petals: 20 big + 42 small + a few white ones.
- v59: falling petals are now the real petals of the Canva video (8 pictures public/assets/flow/petal-a..h.webp, cut out of the video), 13 petals in 3 sizes (big / medium / small) - not too many. List + sizes: `petalSpecs` at the top of app/home/page.tsx (add or delete a line to have more or fewer petals).

## v60 - PIN + envelope restyle
- /pin: corner roses enlarged (top-left min(62vw,360px); bottom-right is the same rose cluster rotated 180deg, min(54vw,312px)). Back button and card unchanged.
- /envelope: new artwork `public/assets/envelope-pink.jpg` (969x1624, same coordinates as the old burgundy art so seal hit area 50.6%/59.7% and CTA 88.4%/6.6% still match) = pink watercolor (crop of flow/flow-bg.jpg) + our red rose clusters + the envelope/laurels/ribbon/wax seal and the 4 pink petals cut out of the old art. Only the `.locked-scene` is changed (scoped with `:has(.locked-scene)`); splash and reveal pages still use the burgundy art.
- Text is live and recoloured for the pink design: eyebrow "YOU'RE INVITED" (Bodoni, tracked, maroon), title in Allison script maroon, the instruction line is visible again (italic Bodoni, maroon), and "Open Invitation" is a maroon pill with a gold border (the baked pill frame is gone).

## v61 - /envelope redone: "A love letter from Marvin & Carmela" (animated pink lace envelope)
- New page layout (replaces the burgundy picture + wax-seal zoom): "A LOVE LETTER FROM" / Marvin & Carmela (v62: the same hand-lettered picture as the top of /home, public/assets/flow/script-title.webp, revealed left to right) / pink lace envelope / "CLICK ENVELOPE TO OPEN". Background = our pink watercolor (`public/assets/envelope/env-bg.jpg`, crop of flow/flow-bg.jpg) + the red rose corners.
- Envelope is our own render (not a copy of any photo): 4 layers in `public/assets/envelope/` (env-back, env-front pocket, env-flap lace + baked shadow, env-flap-in inner face), all 1200x790, drawn procedurally (floral lace) so the flap can move. Cream wax seal "M&C" is inline SVG.
- Animation (components/locked-envelope.tsx + app/envelope/envelope.css, state classes is-closed / is-opening / is-open): click -> seal fades, flap rotates 180deg in 3D about its top edge, the letter slides out of the pocket, then the envelope drops away and the letter settles in the middle of the screen (JS only measures distances and sets --rise / --ty-final / --sc-final; OPENING_MS = 1900 must match the CSS delays).
- The letter IS the PIN form: `<PinForm configured/>` is rendered inside it (inert + hidden until opened), so login, music start (window.mcSong.start) and redirect to /home are unchanged. "<- Back" closes the envelope again. prefers-reduced-motion = no animation, letter appears at once.
- /pin stays as the quick PIN page for returning guests (cookie mc_invitation_seen) and as the redirect target for expired sessions. Old locked-scene CSS removed from design-system.css (a few unused rules remain in globals.css, harmless).

## v64 - admin reduced to 3 sections
- Sidebar (components/admin-shell.tsx) shows only Dashboard, Guest Management, Photo Gallery + Sign Out. The dashboard cards for Program Events / Dress Code / Wedding Details are gone.
- /admin/program, /admin/dress-code and /admin/details now just redirect to /admin (components, API routes and database content are untouched, so the guest pages keep showing what is already saved). To bring a section back: add it to `nav` in admin-shell.tsx and restore its page.tsx (it was `adminOnly()` + `<AdminShell>` + the *-admin component).
- Desktop sidebar is sticky and full height so it still looks right with only 3 links.

## v65 - entourage: Principal Sponsors in two columns
- As in the user's own picture: the 6 men (centred in the left column, x=62..422) and the 6 women (left-aligned in the right column, from x=454) sit side by side under "Principal Sponsors" instead of one list under the other.
- Best Man / Maid of Honor and Groom's Men / Bride's Maids now share the same two column centres (245 and 606) with boxes wide enough (380) that no name overflows (an overflowing centred line starts at the box edge and looks left-aligned).
- Because the block is ~209 design px shorter: new cut `[8690, 1769]` in CUTS (everything below moves up), later cuts +209, card height 1598 -> 1389.

## v66 - /home invitation: highlighted time + church picture
- "At one o'clock in the afternoon" is now a highlighted white + baby-pink badge (`.fl-time`, bold Bodoni, soft pulsing glow; no animation for reduced motion).
- New picture `public/assets/flow/church.webp` (Archdiocesan Shrine of the Immaculate Heart of Mary) in a white rounded frame with a "VIEW LOCATION" tag; tapping it opens the shrine in Google Maps (search link `MAPS_URL` in `app/home/page.tsx`).
- Order now: date -> time badge -> church picture -> venue name + address.
- `CHURCH = 535` in `app/home/page.tsx` is the extra height added for the picture; every cut below the invitation is reduced by it (the first one moved to 4100), so everything lower on the page moves down by the same amount.

## v67 - red welcome screen removed
- The red "The Wedding of Marvin & Carmela / Begin Invitation" splash at `/` is gone (`app/page.tsx` deleted).
- `next.config.ts` now redirects `/` to `/envelope` (HTTP 307). `/envelope` still sends a signed-in guest to `/home` and a returning guest (cookie `mc_invitation_seen`) to `/pin`; logout (which redirects to `/`) therefore ends on `/pin`.
- The ambient music chip and "start on first tap" behaviour are unchanged (the first tap is now the envelope).
- The old splash CSS classes (`opening-*`, `splash-*`) are still in the stylesheets but nothing uses them.

## v68 - bigger venue + Gentle Reminders text
- The venue name/address and the Gentle Reminders (title + 4 reminders) now use the same size as the "Thank you for being such a..." text (33 design px; regular weight, not bold; the title is 36, bold as before).
- Because the text is bigger, the lines are re-wrapped (venue = 4 lines, reminders = 3 / 3 / 4 / 2 lines, a small gap between reminders). No line is wider than 755 of 886 design px.
- `CHURCH = 600` (room for the church picture + bigger venue text) and `REM = 270` (room for the bigger reminders) in `app/home/page.tsx`: every cut below those parts is reduced by them, so everything lower moves down by the same amount. The cut positions moved to 4160 and 10500.
- Guest sessions are unchanged and already work as wanted: PIN login = 24 hours (cookie maxAge + `guest_sessions.expires_at`, fixed from login time, not renewed). Within 24 h on the same phone `/`, `/envelope` and `/pin` go straight to `/home`; after that `/home` and `/envelope` send the guest to `/pin` (cookie `mc_invitation_seen`, 1 year). A phone that never entered a PIN starts at the envelope. The same PIN can be used on several phones (a new login does not revoke other sessions).

## v69 - live countdown
- New `components/wedding-countdown.tsx`, shown under "Counting Down / the days" on /home: four white + baby-pink tiles (days / hours / minutes / seconds) that tick every second.
- Target = 8 January 2027, 1:00 PM Philippine time (`2027-01-08T13:00:00+08:00`), so every phone shows the same time left. To change the date or time, edit `CEREMONY`, `DAY_START` and `DAY_END` at the top of that file.
- From 12:00 AM on 8 January until 1:00 PM the tiles become a card "Today is the day! The ceremony begins in HH:MM:SS"; from 1:00 PM until midnight "It's our wedding day!"; from 9 January "Thank you! for celebrating our wedding with us".
- `COUNT = 210` in `app/home/page.tsx` is the extra room for the countdown (a new cut at 10810; everything below moves down).
- NOTE: 8 January 2027 is a FRIDAY, so the date line on /home (`d1`) says "FRIDAY" (it said "THURSDAY" before v70; the couple confirmed Friday).

## v70 - weekday fixed + date line aligned
- The date line on /home now reads "FRIDAY | 8 | JAN 2027" (8 January 2027 is a Friday).
- The date line is symmetric around the 8: the 8 is centred on the page and both "|" dividers are the same distance (about 39 design px) from it; the weekday box (`d1`, right-aligned, `w={393.2}`) and the month box (`d2`, `x={501.5}`) were moved to do that, and the text row sits on the same centre line as the 8. Measured on screenshots at 360 / 390 / 430 px.

## v71 - bigger small text + bigger guest name + Ricabo
- Sizes in `app/home/flow-sizes.json` raised about 20% for the small text on /home: welcome lines `w1..w3` 30 (were 26.3/25/24.6), `tw` (TOGETHER WITH THEIR FAMILIES) 26 (was 20), `inv` (JOYFULLY INVITE...) 29 (was 24), `dt` (FRIDAY / JAN 2027) 26 (was 21), reception `r1` 29 / `r2` (Los Compañeros Garden) 48 / `r3` 28 (were 22.5 / 41.4 / 23.4), `theme` 31 (was 27). Line positions (`cy`) were spread so nothing overlaps.
- The guest's name under WELCOME! is now 58 design px (was 40). Names longer than 24 characters shrink in proportion (min 30) so they always stay on one line (a 39-character name = 35 px, 644 of 886 wide).
- The date line (FRIDAY | 8 | JAN 2027) was re-aligned for the new size: dividers 40 design px from the 8 on both sides (`d1` `w={395.4}`, `d2` `x={501.5}`, both `cy={3321}`).
- Wedding Entourage text was NOT enlarged (its two-column format is tight); only the spelling "Mr. Dave Recabo" -> "Mr. Dave Ricabo" (Groom's Men).

## v72/v73 - PIN lock
- v72 shortened the throttle to 5 tries / 10 seconds (006, now superseded).
- v73: only WRONG PINs count (a correct PIN never uses a try). 5 wrong PINs lock that device address for 10 seconds; `/api/guest/login` answers 429 + `retryAfter`, and `components/pin-form.tsx` shows a live "Try again in Ns" countdown and disables the button. SQL: `supabase/007_pin_wrong_attempts_lock.sql` (functions `pin_lock_seconds`, `pin_record_failure`, column `pin_rate_limits.locked_until`). A correct PIN is not accepted while locked; a correct login does not reset the wrong-try counter (so a guest cannot use their own PIN to reset it). The old `consume_pin_attempt` function is no longer called.
