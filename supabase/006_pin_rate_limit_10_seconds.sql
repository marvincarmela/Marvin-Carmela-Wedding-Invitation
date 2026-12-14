-- SUPERSEDED by 007_pin_wrong_attempts_lock.sql (kept only for history; the code no longer calls consume_pin_attempt).
-- PIN attempt limit: 5 attempts per 10 seconds per device address (was 5 per 15 minutes).
create or replace function public.consume_pin_attempt(fingerprint text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_attempts int;
begin
 insert into public.pin_rate_limits(ip_hash,window_start,attempts)
 values (fingerprint,now(),1)
 on conflict(ip_hash) do update
 set window_start = case when pin_rate_limits.window_start < now()-interval '10 seconds' then now() else pin_rate_limits.window_start end,
 attempts = case when pin_rate_limits.window_start < now()-interval '10 seconds' then 1 else pin_rate_limits.attempts + 1 end
 returning attempts into v_attempts;
 return v_attempts <= 5;
end; $$;
revoke all on function public.consume_pin_attempt(text) from public,anon,authenticated;
grant execute on function public.consume_pin_attempt(text) to service_role;
-- Clear any lock that is active right now (for example the 15-minute lock from earlier testing).
delete from public.pin_rate_limits;
