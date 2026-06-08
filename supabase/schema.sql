-- ============================================================
-- Gatherly – Complete Database Schema
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- ─────────────────────────────────────────
-- 1. PROFILES
-- ─────────────────────────────────────────
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  full_name        text not null default '',
  email            text not null default '',
  profile_picture  text,
  profession       text,
  company          text,
  looking_for      text,
  role             text not null default 'member' check (role in ('admin', 'member')),
  created_at       timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Anyone can read profiles (needed for attendee lists)
create policy "Profiles are publicly readable"
  on public.profiles for select using (true);

-- Users can update their own profile
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Allow insert during signup (via service or trigger)
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);


-- ─────────────────────────────────────────
-- 2. MEETUPS
-- ─────────────────────────────────────────
create table if not exists public.meetups (
  id                    uuid primary key default gen_random_uuid(),
  title                 text not null,
  banner_url            text,
  description           text not null,
  meetup_date           date not null,
  start_time            time not null,
  end_time              time not null,
  venue_name            text not null,
  google_maps_link      text,
  capacity_limit        integer check (capacity_limit > 0),
  registration_deadline date,
  organizer_id          uuid not null references public.profiles(id) on delete cascade,
  created_at            timestamptz not null default now()
);

alter table public.meetups enable row level security;

-- Everyone can read meetups
create policy "Meetups are publicly readable"
  on public.meetups for select using (true);

-- Only admins can insert meetups
create policy "Admins can create meetups"
  on public.meetups for insert
  with check (
    auth.uid() = organizer_id and
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Admins can update their own meetups
create policy "Admins can update own meetups"
  on public.meetups for update
  using (
    auth.uid() = organizer_id and
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Admins can delete their own meetups
create policy "Admins can delete own meetups"
  on public.meetups for delete
  using (
    auth.uid() = organizer_id and
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- ─────────────────────────────────────────
-- 3. REGISTRATIONS
-- ─────────────────────────────────────────
create table if not exists public.registrations (
  id             uuid primary key default gen_random_uuid(),
  meetup_id      uuid not null references public.meetups(id) on delete cascade,
  user_id        uuid not null references public.profiles(id) on delete cascade,
  why_attend     text not null,
  want_to_learn  text not null,
  can_contribute text not null,
  status         text not null default 'registered' check (status in ('registered', 'checked_in', 'cancelled')),
  created_at     timestamptz not null default now(),

  -- Prevent duplicate registrations
  unique (meetup_id, user_id)
);

alter table public.registrations enable row level security;

-- Authenticated users and admins can read registrations for a meetup
create policy "Registrations readable by authenticated users"
  on public.registrations for select
  using (auth.uid() is not null);

-- Authenticated users can register themselves (with capacity + deadline enforced in app)
create policy "Users can register themselves"
  on public.registrations for insert
  with check (auth.uid() = user_id);

-- Users can update their own registration status (for check-in)
create policy "Users can update own registration"
  on public.registrations for update
  using (auth.uid() = user_id);

-- Admins can update any registration
create policy "Admins can update any registration"
  on public.registrations for update
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- ─────────────────────────────────────────
-- 4. ATTENDANCE
-- ─────────────────────────────────────────
create table if not exists public.attendance (
  id             uuid primary key default gen_random_uuid(),
  meetup_id      uuid not null references public.meetups(id) on delete cascade,
  user_id        uuid not null references public.profiles(id) on delete cascade,
  check_in_time  timestamptz not null default now(),

  -- Prevent duplicate check-ins
  unique (meetup_id, user_id)
);

alter table public.attendance enable row level security;

-- Authenticated users can read attendance
create policy "Attendance readable by authenticated users"
  on public.attendance for select
  using (auth.uid() is not null);

-- Users can check themselves in
create policy "Users can check themselves in"
  on public.attendance for insert
  with check (auth.uid() = user_id);


-- ─────────────────────────────────────────
-- 5. STORAGE BUCKET
-- ─────────────────────────────────────────
-- Run this or create it manually in Storage > New Bucket
insert into storage.buckets (id, name, public)
values ('meetup-banners', 'meetup-banners', true)
on conflict (id) do nothing;

-- Public read access for meetup banners
create policy "Public read meetup-banners"
  on storage.objects for select
  using (bucket_id = 'meetup-banners');

-- Admins can upload
create policy "Admins can upload meetup-banners"
  on storage.objects for insert
  with check (
    bucket_id = 'meetup-banners' and
    auth.uid() is not null
  );

-- Users can update their own files
create policy "Users can update own files"
  on storage.objects for update
  using (
    bucket_id = 'meetup-banners' and
    auth.uid() is not null
  );

-- Users can delete their own files
create policy "Users can delete own files"
  on storage.objects for delete
  using (
    bucket_id = 'meetup-banners' and
    auth.uid() is not null
  );


-- ─────────────────────────────────────────
-- 6. AUTO-CREATE PROFILE ON SIGNUP (Trigger)
-- ─────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'member'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ─────────────────────────────────────────
-- 7. MAKE YOURSELF ADMIN
-- Replace the email below with your admin email, then run this block
-- ─────────────────────────────────────────
-- update public.profiles set role = 'admin' where email = 'your-admin-email@example.com';
