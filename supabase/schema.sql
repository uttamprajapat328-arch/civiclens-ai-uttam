-- ============================================================================
-- CivicLens AI - Supabase Postgres Schema (Citizen-Verified Resolution)
-- Run this script in your Supabase SQL Editor for fresh projects.
-- For existing projects, run supabase/migrations/20261229_citizen_verification.sql.
-- Keep Storage bucket `complaint-photos` PRIVATE (public = false).
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User profiles with server-enforced roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'citizen' check (role in ('citizen', 'admin')),
  display_name text not null check (char_length(display_name) between 2 and 80),
  phone text unique,
  phone_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_phone on public.profiles(phone);

-- 2. Complaints table
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  tracking_code text not null unique,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 15 and 2000),
  category text not null check (category in (
    'pothole',
    'road_crack',
    'waterlogging',
    'cave_in',
    'broken_edge',
    'debris_obstruction',
    'other'
  )),
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  language text not null default 'en' check (language in ('en', 'hi', 'gu')),
  latitude double precision check (latitude is null or (latitude between -90 and 90)),
  longitude double precision check (longitude is null or (longitude between -180 and 180)),
  gps_accuracy_meters double precision check (gps_accuracy_meters is null or gps_accuracy_meters >= 0),
  location_captured_at timestamptz,
  address_hint text check (address_hint is null or char_length(address_hint) <= 240),
  status text not null default 'Submitted' check (status in (
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'awaiting_citizen_verification',
    'reopened',
    'resolved',
    'Rejected'
  )),
  ai_generated boolean not null default false,
  ai_model text,
  citizen_reviewed boolean not null default true,
  assigned_to text,
  citizen_name text check (citizen_name is null or char_length(trim(citizen_name)) between 2 and 80),
  citizen_phone text check (citizen_phone is null or citizen_phone ~ '^\+91[6-9][0-9]{9}$'),
  created_by_user_id uuid references auth.users(id) on delete set null,
  completion_claimed_by uuid references auth.users(id) on delete set null,
  completion_claimed_at timestamptz,
  resolved_verified_by uuid references auth.users(id) on delete set null,
  resolved_verified_at timestamptz,
  reopened_by uuid references auth.users(id) on delete set null,
  reopened_at timestamptz,
  reopen_count integer not null default 0 check (reopen_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_complaints_status on public.complaints(status);
create index if not exists idx_complaints_tracking_code on public.complaints(tracking_code);
create index if not exists idx_complaints_created_at on public.complaints(created_at desc);
create index if not exists idx_complaints_created_by on public.complaints(created_by_user_id);

-- 3. Complaint photos (original damage photos + optional citizen verification/reopen photos)
-- Historical 'repair_evidence' rows are preserved in migrated databases,
-- while NEW admin uploads are blocked by trigger.
create table if not exists public.complaint_photos (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  kind text not null check (kind in (
    'damage',
    'repair_evidence',
    'citizen_verification',
    'citizen_reopen'
  )),
  storage_path text not null,
  public_url text,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  caption text,
  uploaded_by text not null check (uploaded_by in ('citizen', 'admin')),
  created_at timestamptz not null default now()
);

create index if not exists idx_complaint_photos_complaint_id
  on public.complaint_photos(complaint_id);

-- 4. Immutable status audit history
create table if not exists public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  from_status text check (from_status is null or from_status in (
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'awaiting_citizen_verification',
    'reopened',
    'resolved',
    'Rejected'
  )),
  to_status text not null check (to_status in (
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'awaiting_citizen_verification',
    'reopened',
    'resolved',
    'Rejected'
  )),
  changed_by text not null,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text check (actor_role is null or actor_role in ('citizen', 'admin', 'system')),
  action text,
  note text,
  photo_ids jsonb not null default '[]'::jsonb,
  evidence_photo_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_status_history_complaint_id
  on public.complaint_status_history(complaint_id, created_at asc);

-- 5. In-app notifications (no fake SMS/WhatsApp)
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

-- 6. Auto-update updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

-- 7. Database-level safeguard: Citizen-Verified Resolution rules
create or replace function public.enforce_citizen_resolution_rules()
returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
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

-- 8. Prevent new admin resolution photo uploads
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

-- 9. Row Level Security
alter table public.profiles enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_photos enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select using (auth.uid() = id);

drop policy if exists "Public read complaints" on public.complaints;
create policy "Public read complaints"
  on public.complaints for select using (true);

drop policy if exists "Public read complaint_photos" on public.complaint_photos;
create policy "Public read complaint_photos"
  on public.complaint_photos for select using (true);

drop policy if exists "Public read status history" on public.complaint_status_history;
create policy "Public read status history"
  on public.complaint_status_history for select using (true);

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
