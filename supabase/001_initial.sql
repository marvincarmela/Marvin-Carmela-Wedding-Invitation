-- Run in a NEW Supabase SQL editor project. Never paste a service-role key into browser code.
create extension if not exists pgcrypto;

create table if not exists public.admins (
 id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table if not exists public.guests (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name)) between 2 and 120),
 is_active boolean not null default true,
 invitation_opened_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.guest_credentials (
 guest_id uuid primary key references public.guests(id) on delete cascade,
 pin_digest text not null unique,
 pin_encrypted text not null,
 updated_at timestamptz not null default now()
);
create table if not exists public.guest_sessions (
 id uuid primary key default gen_random_uuid(),
 guest_id uuid not null references public.guests(id) on delete cascade,
 token_hash text not null unique,
 expires_at timestamptz not null,
 created_at timestamptz not null default now()
);
create index if not exists guest_session_lookup on public.guest_sessions(token_hash,expires_at);
create table if not exists public.pin_rate_limits (
 ip_hash text primary key,
 window_start timestamptz not null default now(),
 attempts int not null default 0
);
-- Atomic, distributed rate-limit across Vercel instances. Five attempts per window (see 006_pin_rate_limit_10_seconds.sql for the current window).
create or replace function public.consume_pin_attempt(fingerprint text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_attempts int;
begin
 insert into public.pin_rate_limits(ip_hash,window_start,attempts)
 values (fingerprint,now(),1)
 on conflict(ip_hash) do update
 set window_start = case when pin_rate_limits.window_start < now()-interval '15 minutes' then now() else pin_rate_limits.window_start end,
 attempts = case when pin_rate_limits.window_start < now()-interval '15 minutes' then 1 else pin_rate_limits.attempts + 1 end
 returning attempts into v_attempts;
 return v_attempts <= 5;
end; $$;
revoke all on function public.consume_pin_attempt(text) from public,anon,authenticated;
grant execute on function public.consume_pin_attempt(text) to service_role;

create table if not exists public.wedding_details (
 id int primary key default 1 check(id=1),
 couple_names text not null default 'Marvin & Carmela',
 wedding_date date,
 ceremony_time text,
 reception_time text,
 invitation_message text not null default 'We warmly invite you to celebrate this beautiful occasion with us.',
 dress_code_title text not null default 'Dress Code',
 dress_code_instructions text,
 dress_code_image text,
 reminders text,
 updated_at timestamptz not null default now()
);
insert into public.wedding_details(id) values(1) on conflict(id) do nothing;
create table if not exists public.program_events (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 description text,
 start_time text,
 end_time text,
 sort_order int not null default 0,
 is_published boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.venues (
 id uuid primary key default gen_random_uuid(),
 kind text not null unique check (kind in ('ceremony','reception')),
 name text,
 address text,
 event_time text,
 description text,
 map_url text,
 image_url text,
 updated_at timestamptz not null default now()
);
insert into public.venues(kind) values('ceremony'),('reception') on conflict(kind) do nothing;
create table if not exists public.photos (
 id uuid primary key default gen_random_uuid(),
 album_name text,
 title text,
 public_id text not null unique,
 secure_url text not null,
 is_published boolean not null default false,
 sort_order int not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 admin_id uuid references public.admins(id) on delete set null,
 action text not null,
 resource_id text,
 created_at timestamptz not null default now()
);
-- All app data accessed through verified Next.js server-side API handlers using service role.
-- No direct public table access from clients. RLS blocks browser keys.
alter table public.admins enable row level security;
alter table public.guests enable row level security;
alter table public.guest_credentials enable row level security;
alter table public.guest_sessions enable row level security;
alter table public.pin_rate_limits enable row level security;
alter table public.wedding_details enable row level security;
alter table public.program_events enable row level security;
alter table public.venues enable row level security;
alter table public.photos enable row level security;
alter table public.audit_logs enable row level security;
revoke all on all tables in schema public from anon,authenticated;
