-- ============================================================================
-- CivicLens AI - Safe Additive Migration: Citizen Name & Phone on Complaints
-- Supports hackathon demo complaint submission without login or SMS OTP.
-- Preserves ALL existing complaints, photos, audit history, and notifications.
-- Safe to re-run in Supabase SQL Editor.
-- ============================================================================

alter table public.complaints
  add column if not exists citizen_name text,
  add column if not exists citizen_phone text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'complaints_citizen_name_len'
      and conrelid = 'public.complaints'::regclass
  ) then
    alter table public.complaints
      add constraint complaints_citizen_name_len
      check (citizen_name is null or char_length(trim(citizen_name)) between 2 and 80);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'complaints_citizen_phone_india'
      and conrelid = 'public.complaints'::regclass
  ) then
    alter table public.complaints
      add constraint complaints_citizen_phone_india
      check (citizen_phone is null or citizen_phone ~ '^\+91[6-9][0-9]{9}$');
  end if;
end $$;

-- IMPORTANT PRIVACY NOTE:
-- Do NOT expose citizen_phone to unauthenticated public reads in production.
-- In this app, server Route Handlers return citizenPhone ONLY to authenticated
-- admins (`profiles.role = 'admin'`) and redact it (`null`) for public requests.
-- If your Supabase project exposes the anon key directly to browsers, tighten
-- RLS or use a public view excluding `citizen_phone`.
