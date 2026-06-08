-- ── Safe re-run: drops existing policies first ───────────────────

-- Connections
create table if not exists public.connections (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id  uuid not null references public.profiles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at   timestamptz not null default now(),
  unique (requester_id, receiver_id)
);
alter table public.connections enable row level security;

drop policy if exists "Users can read own connections"  on public.connections;
drop policy if exists "Users can send connections"      on public.connections;
drop policy if exists "Users can update own connections" on public.connections;

create policy "Users can read own connections"
  on public.connections for select
  using (auth.uid() = requester_id or auth.uid() = receiver_id);

create policy "Users can send connections"
  on public.connections for insert
  with check (auth.uid() = requester_id);

create policy "Users can update own connections"
  on public.connections for update
  using (auth.uid() = requester_id or auth.uid() = receiver_id);


-- Messages
create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  sender_id   uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  content     text not null,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table public.messages enable row level security;

drop policy if exists "Users can read own messages" on public.messages;
drop policy if exists "Users can send messages"     on public.messages;
drop policy if exists "Receivers can mark read"     on public.messages;

create policy "Users can read own messages"
  on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send messages"
  on public.messages for insert
  with check (auth.uid() = sender_id);

create policy "Receivers can mark read"
  on public.messages for update
  using (auth.uid() = receiver_id);
