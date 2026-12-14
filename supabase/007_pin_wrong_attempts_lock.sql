-- PIN protection: only WRONG PINs are counted.
-- After 5 wrong PINs from the same device address, that address is locked for 10 seconds
-- and the site shows a live seconds countdown. A correct PIN never counts as an attempt.
-- Safe to run more than once. Paste into Supabase -> SQL Editor -> Run.
-- Run this BEFORE deploying the matching code (v73). The old function consume_pin_attempt is left in place.

alter table public.pin_rate_limits add column if not exists locked_until timestamptz;

-- How many seconds is this address still locked? 0 = not locked.
create or replace function public.pin_lock_seconds(fingerprint text)
returns integer language sql security definer set search_path = public as $$
 select coalesce(
  (select ceil(extract(epoch from (locked_until - now())))::integer
     from public.pin_rate_limits
    where ip_hash = fingerprint and locked_until is not null and locked_until > now()),
  0);
$$;

-- Record one WRONG pin. Returns the lock length in seconds if this try triggered (or hit) a lock, else 0.
create or replace function public.pin_record_failure(fingerprint text)
returns integer language plpgsql security definer set search_path = public as $$
declare
 r public.pin_rate_limits%rowtype;
 v_attempts integer;
begin
 insert into public.pin_rate_limits(ip_hash, window_start, attempts)
 values (fingerprint, now(), 0)
 on conflict (ip_hash) do nothing;

 select * into r from public.pin_rate_limits where ip_hash = fingerprint for update;

 -- still locked: do not extend the lock
 if r.locked_until is not null and r.locked_until > now() then
  return ceil(extract(epoch from (r.locked_until - now())))::integer;
 end if;

 -- a finished lock, or no wrong try for 10 minutes: start counting again
 if r.locked_until is not null or r.window_start < now() - interval '10 minutes' then
  v_attempts := 1;
  update public.pin_rate_limits set window_start = now(), attempts = 1, locked_until = null where ip_hash = fingerprint;
 else
  v_attempts := r.attempts + 1;
  update public.pin_rate_limits set attempts = v_attempts where ip_hash = fingerprint;
 end if;

 if v_attempts >= 5 then
  update public.pin_rate_limits set attempts = 0, locked_until = now() + interval '10 seconds' where ip_hash = fingerprint;
  return 10;
 end if;
 return 0;
end; $$;

revoke all on function public.pin_lock_seconds(text) from public, anon, authenticated;
revoke all on function public.pin_record_failure(text) from public, anon, authenticated;
grant execute on function public.pin_lock_seconds(text) to service_role;
grant execute on function public.pin_record_failure(text) to service_role;

-- Clear every counter and lock that exists right now (for example from earlier testing).
delete from public.pin_rate_limits;
