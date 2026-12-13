-- Apply after migrations 001 through 004 in the Supabase SQL editor.
-- Additive only. No guest PINs, draft content or photos are ever broadcast.
create table if not exists public.wedding_content_revision (
 id smallint primary key check(id=1),
 revision bigint not null default 0,
 updated_at timestamptz not null default now()
);
insert into public.wedding_content_revision(id) values (1) on conflict(id) do nothing;
alter table public.wedding_content_revision enable row level security;
revoke all on public.wedding_content_revision from anon, authenticated;

create or replace function public.signal_wedding_content_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
 update public.wedding_content_revision
 set revision=revision+1, updated_at=now()
 where id=1;

 -- Public signal carries NO wedding data or identifiers.
 -- Actual guest content remains behind the protected Next.js server routes.
 -- A missed/disconnected Realtime event is recovered by version polling.
 begin
  perform realtime.send(
   payload => '{}'::jsonb,
   event => 'content_changed',
   topic => 'mc_public_content',
   private => false
  );
 exception when others then
  -- An unavailable Realtime service must never block saving wedding content.
  null;
 end;
 return null;
end; $$;
revoke all on function public.signal_wedding_content_change() from public, anon, authenticated;

drop trigger if exists wedding_details_content_changed on public.wedding_details;
create trigger wedding_details_content_changed after insert or update or delete on public.wedding_details
for each statement execute function public.signal_wedding_content_change();
drop trigger if exists venues_content_changed on public.venues;
create trigger venues_content_changed after insert or update or delete on public.venues
for each statement execute function public.signal_wedding_content_change();
drop trigger if exists program_events_content_changed on public.program_events;
create trigger program_events_content_changed after insert or update or delete on public.program_events
for each statement execute function public.signal_wedding_content_change();
drop trigger if exists program_images_content_changed on public.program_images;
create trigger program_images_content_changed after insert or update or delete on public.program_images
for each statement execute function public.signal_wedding_content_change();
-- Use statement-level transition tables for Gallery changes.
-- Draft-only uploads/edits must not cause unnecessary guest refreshes.
-- Bulk publishing 100 photos emits just one guest-visible change event.
create or replace function public.signal_gallery_content_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare visible_change boolean;
begin
 if TG_OP='INSERT' then
  select exists(select 1 from new_rows where is_published=true) into visible_change;
 elsif TG_OP='DELETE' then
  select exists(select 1 from old_rows where is_published=true) into visible_change;
 else
  select
   exists(select 1 from old_rows where is_published=true)
   or exists(select 1 from new_rows where is_published=true)
   into visible_change;
 end if;
 if visible_change then
  update public.wedding_content_revision
  set revision=revision+1,updated_at=now() where id=1;
  begin
   perform realtime.send(
    payload => '{}'::jsonb, event => 'content_changed',
    topic => 'mc_public_content', private => false
   );
  exception when others then null;
  end;
 end if;
 return null;
end; $$;
revoke all on function public.signal_gallery_content_change() from public,anon,authenticated;

drop trigger if exists photos_content_changed on public.photos;
drop trigger if exists photos_content_insert on public.photos;
drop trigger if exists photos_content_update on public.photos;
drop trigger if exists photos_content_delete on public.photos;
create trigger photos_content_insert
 after insert on public.photos referencing new table as new_rows
 for each statement execute function public.signal_gallery_content_change();
create trigger photos_content_update
 after update on public.photos referencing old table as old_rows new table as new_rows
 for each statement execute function public.signal_gallery_content_change();
create trigger photos_content_delete
 after delete on public.photos referencing old table as old_rows
 for each statement execute function public.signal_gallery_content_change();
drop trigger if exists guests_content_changed on public.guests;
create trigger guests_content_changed after insert or update or delete on public.guests
for each statement execute function public.signal_wedding_content_change();
