# V3 Supabase — Full media and text editing upgrade

This is an incremental upgrade to the **Supabase V3** wedding project, **not** the Neon database branch. It keeps the existing Splash → closed envelope → PIN → first-time invitation opening → Home flow and existing 24-hour guest sessions.

## Required database migration (no data reset)

1. Back up your current Supabase project and local folder.
2. In Supabase → SQL Editor, confirm you have already run `supabase/001_initial.sql` and `supabase/003_program_images.sql` in this database.
3. Run `supabase/004_media_editing.sql` **once**. It adds two optional public ID columns so that Dress Code and venue photos can be reliably deleted from Cloudinary after replacement/removal. It does not delete existing data.
4. Copy your **existing V3** `.env.local` into this extracted project folder. Do not put secrets in GitHub or send them in chat. Keep the service-role key and Cloudinary secret server-only.
5. Run `npm install`, `npm run typecheck`, `npm run build`, then `npm run dev`.

## Admin functionality

- **Dress Code**: Edit heading and attire/reminder text. Upload a picture, replace it, or remove it. Text is retained when the picture is removed.
- **Wedding Program → Program Images**: Upload up to 50 image files per batch; edit each caption, replace its image, reorder, hide, publish, or delete it. The guest page scrolls vertically through published images.
- **Wedding Program → Text Timeline**: Add, edit **title/start time/end time/description**, reorder, publish/hide, and delete activities. This text timeline is a fallback for when there are no published program images; editing text does **not** edit words printed inside an uploaded picture.
- **Wedding Program → Venues**: Ceremony and Reception independently support **name, full address, time, description, HTTPS maps link**, plus uploading/replacing/removing a picture.
- **Photo Gallery**: Upload up to 100 images per batch; edit **photo title and album name**, replace images without losing the record's publication setting, publish/unpublish, or delete. Existing limits remain: JPEG/PNG/WEBP/AVIF and maximum 10 MB per image; test batches that fit your account's resource limits.
- All forms show loading states, disable controls while saving/uploading, and display success/errors from the server.

## Image deletion behavior

For image replacement, the admin API saves the newly uploaded Cloudinary image to Supabase, then requests deletion of the old image from Cloudinary. For removal, it clears the Supabase reference and requests old-image deletion. If Cloudinary deletion fails after the record was saved, the admin receives an explicit warning that manual Cloudinary cleanup may be required. For earlier V3 pictures whose `public_id` was never recorded, the backend attempts to derive it safely from the known Cloudinary URL; pictures with unrecognizable URLs may require manual deletion in Cloudinary.

The legacy Photo Gallery and Program image Delete buttons still use their existing endpoints, which remove media and database records.

## Important limitations

- Program images are **flat images**: change text embedded within an image by editing the image itself and using **Replace Page Image**. The editable database timeline is separate.
- The V3 app currently stores **public Cloudinary delivery URLs**. Publishing/unpublishing a gallery image changes visibility within the wedding app but does not revoke a known public Cloudinary URL. Do not upload confidential content until the gallery is migrated to restricted/expiring authenticated delivery.
- Supabase and Cloudinary end-to-end tests still require your configured accounts. `npm run build` must pass locally before deploying to Vercel.
- If you are currently viewing Home without Splash, that is expected while an existing 24-hour guest session is still valid. The opening flow was not changed by this upgrade.
