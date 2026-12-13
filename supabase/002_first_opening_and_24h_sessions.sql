-- Apply to an EXISTING database after 001_initial.sql.
-- On a brand-new project, 001_initial.sql already includes invitation_opened_at,
-- so the ADD COLUMN remains safe to rerun.
ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS invitation_opened_at timestamptz;

-- Old seven-day sessions must NOT remain valid after switching to 24 hours.
-- Clear existing sessions once during this upgrade; guests then enter their PIN again.
DELETE FROM public.guest_sessions;
