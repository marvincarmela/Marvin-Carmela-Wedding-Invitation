-- Apply after 001-005 in the Supabase SQL editor. Additive only.
alter table public.wedding_details add column if not exists dress_code_colors text;
alter table public.wedding_details add column if not exists gift_note text;
create table if not exists public.rsvps (
 guest_id uuid primary key references public.guests(id) on delete cascade,
 attending boolean not null,
 message text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.rsvps enable row level security;
revoke all on public.rsvps from anon, authenticated;
