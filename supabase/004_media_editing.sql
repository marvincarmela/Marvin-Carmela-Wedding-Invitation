-- Safe additive migration for V3 media replacement and deletion.
-- Run AFTER 001_initial.sql and 003_program_images.sql.
-- Preserves all existing records and their image URLs.
ALTER TABLE public.wedding_details
 ADD COLUMN IF NOT EXISTS dress_code_image_public_id text;
ALTER TABLE public.venues
 ADD COLUMN IF NOT EXISTS image_public_id text;

-- Existing V3 images with no stored public_id are still displayable.
-- On the next replace/remove, the server attempts cleanup using their Cloudinary URL.
