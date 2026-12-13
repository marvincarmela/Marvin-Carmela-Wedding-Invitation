-- ADDITIVE migration for the Supabase V3 project.
-- Safe to run after supabase/001_initial.sql; does not remove timeline data.
create table if not exists public.program_images (
 id uuid primary key default gen_random_uuid(),
 public_id text not null unique,
 secure_url text not null,
 title text,
 sort_order integer not null default 0,
 is_published boolean not null default true,
 created_at timestamptz not null default now()
);
create index if not exists program_images_order on public.program_images(is_published,sort_order,created_at);
alter table public.program_images enable row level security;
revoke all on public.program_images from anon,authenticated;
