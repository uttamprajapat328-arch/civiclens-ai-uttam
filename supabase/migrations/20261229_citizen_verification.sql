-- ============================================================================
-- CivicLens AI - Safe Idempotent Migration: Citizen-Verified Resolution System
-- Preserves ALL existing complaints, photos (including historical rows), and
-- audit history. Safe to re-run multiple times in Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User profiles with server-enforced roles (citizen | admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'citizen' check (role in ('citizen', 'admin')),
  display_name text not null check (char_length(display_name) between 2 and 80),
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);

-- 2. Add citizen-ownership & verification tracking columns to complaints
alter table public.complaints
  add column if not exists created_by_user_id uuid references auth.users(id) on delete set null,
  add column if not exists completion_claimed_by uuid references auth.users(id) on delete set null,
  add column if not exists completion_claimed_at timestamptz,
  add column if not exists resolved_verified_by uuid references auth.users(id) on delete set null,
  add column if not exists resolved_verified_at timestamptz,
  add column if not exists reopened_by uuid references auth.users(id) on delete set null,
  add column if not exists reopened_at timestamptz,
  add column if not exists reopen_count integer not null default 0;

-- Ensure reopen_count check constraint exists idempotently
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'complaints_reopen_count_nonneg'
      and conrelid = 'public.complaints'::regclass
  ) then
    alter table public.complaints
      add constraint complaints_reopen_count_nonneg check (reopen_count >= 0);
  end if;
end $$;

create index if not exists idx_complaints_created_by
  on public.complaints(created_by_user_id);

-- 3. Drop old status CHECK constraints before migrating legacy status labels
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.complaints'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.complaints drop constraint %I', c.conname);
  end loop;

  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.complaint_status_history'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%from_status%'
        or pg_get_constraintdef(oid) ilike '%to_status%'
      )
  loop
    execute format('alter table public.complaint_status_history drop constraint %I', c.conname);
  end loop;
end $$;

-- Preserve data while normalizing any legacy verification/resolved status names
update public.complaints
set status = 'awaiting_citizen_verification'
where status = 'Awaiting Verification';

update public.complaints
set status = 'resolved'
where status = 'Resolved';

update public.complaint_status_history
set from_status = 'awaiting_citizen_verification'
where from_status = 'Awaiting Verification';

update public.complaint_status_history
set from_status = 'resolved'
where from_status = 'Resolved';

update public.complaint_status_history
set to_status = 'awaiting_citizen_verification'
where to_status = 'Awaiting Verification';

update public.complaint_status_history
set to_status = 'resolved'
where to_status = 'Resolved';

-- Add updated status CHECK constraints
alter table public.complaints
  add constraint complaints_status_check check (status in (
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'awaiting_citizen_verification',
    'reopened',
    'resolved',
    'Rejected'
  ));

alter table public.complaint_status_history
  add constraint history_from_status_check check (
    from_status is null or from_status in (
      'Submitted',
      'Under Review',
      'Assigned',
      'In Progress',
      'awaiting_citizen_verification',
      'reopened',
      'resolved',
      'Rejected'
    )
  );

alter table public.complaint_status_history
  add constraint history_to_status_check check (
    to_status in (
      'Submitted',
      'Under Review',
      'Assigned',
      'In Progress',
      'awaiting_citizen_verification',
      'reopened',
      'resolved',
      'Rejected'
    )
  );

-- 4. Update complaint_photos.kind constraint (preserves historical 'repair_evidence')
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.complaint_photos'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%kind%'
  loop
    execute format('alter table public.complaint_photos drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.complaint_photos
  add constraint complaint_photos_kind_check check (kind in (
    'damage',
    'repair_evidence',
    'citizen_verification',
    'citizen_reopen'
  ));

-- 5. Add audit metadata columns to complaint_status_history
alter table public.complaint_status_history
  add column if not exists actor_id uuid references auth.users(id) on delete set null,
  add column if not exists actor_role text,
  add column if not exists action text,
  add column if not exists photo_ids jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'history_actor_role_check'
      and conrelid = 'public.complaint_status_history'::regclass
  ) then
    alter table public.complaint_status_history
      add constraint history_actor_role_check
      check (actor_role is null or actor_role in ('citizen', 'admin', 'system'));
  end if;
end $$;

-- 6. In-app notifications table (no fake SMS/WhatsApp)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid references auth.users(id) on delete cascade,
  recipient_role text not null check (recipient_role in ('citizen', 'admin')),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  event_type text not null check (event_type in (
    'work_marked_completed',
    'complaint_reopened',
    'complaint_resolved'
  )),
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_user
  on public.notifications(recipient_user_id, created_at desc);
create index if not exists idx_notifications_recipient_role
  on public.notifications(recipient_role, created_at desc);

-- 7. Remove legacy admin repair-evidence trigger and replace with
--    Citizen-Verified Resolution DB-level constraints
drop trigger if exists trg_enforce_repair_evidence on public.complaints;
drop function if exists public.enforce_repair_evidence_before_resolution();

create or replace function public.enforce_citizen_resolution_rules()
returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    -- Only the original complainant may transition awaiting_citizen_verification -> resolved
    if new.status = 'resolved' then
      if old.status <> 'awaiting_citizen_verification' then
        raise exception 'Complaints can only be resolved from awaiting_citizen_verification';
      end if;
      if old.created_by_user_id is null then
        raise exception 'Cannot verify resolution for a complaint without an owning citizen';
      end if;
      if new.resolved_verified_by is null or new.resolved_verified_by <> old.created_by_user_id then
        raise exception 'Only the original complainant can mark this complaint as resolved';
      end if;
    end if;

    -- Only the original complainant may reopen from awaiting_citizen_verification
    if new.status = 'reopened' then
      if old.status <> 'awaiting_citizen_verification' then
        raise exception 'Complaints can only be reopened from awaiting_citizen_verification';
      end if;
      if old.created_by_user_id is null then
        raise exception 'Cannot reopen a complaint without an owning citizen';
      end if;
      if new.reopened_by is null or new.reopened_by <> old.created_by_user_id then
        raise exception 'Only the original complainant can reopen this complaint';
      end if;
    end if;

    -- Admin cannot reject, override, or bypass reopened / awaiting_citizen_verification
    if old.status = 'reopened' and new.status not in ('In Progress', 'awaiting_citizen_verification') then
      raise exception 'Reopened complaints cannot be rejected or closed directly; work must be completed for citizen re-verification';
    end if;

    if old.status = 'awaiting_citizen_verification' and new.status = 'Rejected' then
      raise exception 'Cannot reject a complaint while awaiting citizen verification';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_citizen_resolution on public.complaints;
create trigger trg_enforce_citizen_resolution
  before update of status on public.complaints
  for each row execute function public.enforce_citizen_resolution_rules();

-- 8. Block any NEW admin resolution/repair evidence photo uploads at DB level
--    (preserves all existing historical rows untouched)
create or replace function public.prevent_admin_resolution_photo_upload()
returns trigger language plpgsql as $$
begin
  if new.uploaded_by = 'admin' or new.kind = 'repair_evidence' then
    raise exception 'Admin repair/resolution evidence photo uploads are disabled under citizen-verified resolution';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_admin_resolution_photo on public.complaint_photos;
create trigger trg_prevent_admin_resolution_photo
  before insert on public.complaint_photos
  for each row execute function public.prevent_admin_resolution_photo_upload();

-- 9. Row Level Security for new tables
alter table public.profiles enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
  on public.notifications for select
  using (
    recipient_user_id = auth.uid()
    or (
      recipient_role = 'admin'
      and exists (
        select 1 from public.profiles
        where profiles.id = auth.uid()
          and profiles.role = 'admin'
      )
    )
  );

-- Note: All writes occur exclusively through server Route Handlers using
-- SUPABASE_SERVICE_ROLE_KEY after verifying Supabase Auth JWT + ownership/role.
-- To promote a registered user to admin in Supabase SQL Editor:
--   update public.profiles set role = 'admin' where id = '<AUTH_USER_UUID>';
