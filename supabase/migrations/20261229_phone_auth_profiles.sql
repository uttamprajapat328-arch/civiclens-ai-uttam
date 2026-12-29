-- ============================================================================
-- CivicLens AI - Safe Additive Migration: Phone OTP Metadata on Profiles
-- Preserves ALL existing profiles, complaints, photos, audit history, and
-- notifications. Safe to re-run in Supabase SQL Editor.
-- ============================================================================

alter table public.profiles
  add column if not exists phone text,
  add column if not exists phone_verified_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_phone_unique'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_phone_unique unique (phone);
  end if;
end $$;

create index if not exists idx_profiles_phone on public.profiles(phone);
