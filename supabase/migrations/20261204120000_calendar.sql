-- HRC Dublin 2027 calendar: tables, row-level security, stamps and the audit log (Phase 6).
-- Run it once on a new Supabase project (SQL editor, or `supabase db push`). See docs/supabase-setup.md.
--
-- Who gets in: the one shared team login. Its auth user id goes into private.team_users (setup step 5).
-- Every policy asks private.is_team(), so a second account, an anonymous sign-in or a sign-up that slipped
-- through gets nothing, even if sign-ups were left on by mistake.
--
-- Keep the checks in step with src/domain/schemas.ts. The app validates first; these stop a direct API call.

-- 1. The team list and the one question every policy asks -------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table private.team_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);
revoke all on table private.team_users from public, anon, authenticated;

-- security definer: it reads private.team_users, which the API roles can't.
create function private.is_team() returns boolean
  language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from private.team_users where user_id = (select auth.uid()))
$$;
revoke all on function private.is_team() from public;
grant execute on function private.is_team() to authenticated;

-- The app asks this after logging in, to explain a login that isn't on the team list.
create function public.is_team() returns boolean
  language sql stable set search_path = ''
as $$
  select private.is_team()
$$;
revoke all on function public.is_team() from public;
grant execute on function public.is_team() to authenticated;

-- 2. Tables ------------------------------------------------------------------------------------------------

create table public.events (
  id uuid primary key,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  short_title text check (char_length(btrim(short_title)) between 1 and 12),
  start_date date not null check (start_date between '2027-01-01' and '2027-12-31'),
  end_date date not null check (end_date between '2027-01-01' and '2027-12-31'),
  category text not null check (
    category in ('concert', 'sport', 'festival', 'holiday', 'conference', 'cruise', 'tourism_peak', 'hrc_promo', 'private_event')
  ),
  venue text,
  impact text not null check (impact in ('low', 'medium', 'high', 'peak')),
  status text not null check (status in ('confirmed', 'tbc', 'placeholder')),
  expected_attendance integer check (expected_attendance >= 0),
  source_url text check (source_url ~* '^https?://'),
  notes text,
  created_by text not null check (char_length(btrim(created_by)) between 1 and 40),
  updated_by text not null check (char_length(btrim(updated_by)) between 1 and 40),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- Bumped by every write (private.stamp_row). The app saves "where version = the one I last saw", so two
  -- people editing the same row can't overwrite each other unseen.
  version integer not null default 1,
  constraint events_end_after_start check (end_date >= start_date),
  -- CLAUDE.md rule 3: a confirmed event needs a source, except our own promos and private bookings.
  constraint events_confirmed_source check (
    status <> 'confirmed' or category in ('hrc_promo', 'private_event') or source_url is not null
  )
);

create table public.trainings (
  id uuid primary key,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  department text not null check (department in ('FOH', 'BOH', 'Bar', 'Rock Shop', 'Management', 'All')),
  trainer text not null check (char_length(btrim(trainer)) >= 1),
  date date not null check (date between '2027-01-01' and '2027-12-31'),
  -- HH:mm text, not the time type: time comes back as HH:mm:ss, which the app's schema rejects.
  start_time text not null check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time text not null check (end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  location text,
  capacity integer check (capacity > 0),
  attendees text[] not null default '{}',
  mandatory boolean not null default false,
  status text not null check (status in ('planned', 'confirmed', 'done', 'cancelled')),
  notes text,
  created_by text not null check (char_length(btrim(created_by)) between 1 and 40),
  updated_by text not null check (char_length(btrim(updated_by)) between 1 and 40),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version integer not null default 1,
  constraint trainings_end_after_start check (end_time > start_time)
);

-- The "Who's here?" names. Self-reported: an honesty list, not accounts.
create table public.staff_names (
  name text primary key check (char_length(name) between 1 and 40 and name = btrim(name)),
  created_at timestamptz not null default now()
);
create unique index staff_names_lower_name on public.staff_names (lower(name));

-- One row per saved change, written only by the trigger below. Nobody can edit or delete it from the app.
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who text not null,
  entity text not null check (entity in ('event', 'training')),
  row_id uuid not null,
  action text not null check (action in ('insert', 'update', 'delete', 'restore')),
  before jsonb,
  after jsonb not null
);
create index audit_log_at on public.audit_log (at desc);

-- 3. Stamps and the audit log ------------------------------------------------------------------------------

-- Before every write: the server sets the time and the version, and keeps the creator and the id.
create function private.stamp_row() returns trigger
  language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.version := 1;
    new.created_by := coalesce(new.created_by, new.updated_by);
  else
    if new.id <> old.id then
      raise exception 'A row id never changes';
    end if;
    new.version := old.version + 1;
    new.created_by := old.created_by;
  end if;
  return new;
end
$$;

-- After every write: one audit row. security definer, because the API roles can't write audit_log.
create function private.audit_row() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.audit_log (who, entity, row_id, action, before, after)
  values (
    new.updated_by,
    case tg_table_name when 'events' then 'event' else 'training' end,
    new.id,
    case
      when tg_op = 'INSERT' then 'insert'
      when old.deleted_at is null and new.deleted_at is not null then 'delete'
      when old.deleted_at is not null and new.deleted_at is null then 'restore'
      else 'update'
    end,
    case when tg_op = 'UPDATE' then to_jsonb(old) end,
    to_jsonb(new)
  );
  return null;
end
$$;
revoke all on function private.stamp_row() from public;
revoke all on function private.audit_row() from public;

create trigger events_stamp before insert or update on public.events
  for each row execute function private.stamp_row();
create trigger events_audit after insert or update on public.events
  for each row execute function private.audit_row();
create trigger trainings_stamp before insert or update on public.trainings
  for each row execute function private.stamp_row();
create trigger trainings_audit after insert or update on public.trainings
  for each row execute function private.audit_row();

-- 4. Who may do what ---------------------------------------------------------------------------------------

-- Privileges first: anon gets nothing at all, and nobody gets DELETE (rows are soft-deleted with deleted_at).
revoke all on table public.events, public.trainings, public.staff_names, public.audit_log from anon, authenticated;
grant select, insert, update on table public.events, public.trainings to authenticated;
grant select, insert on table public.staff_names to authenticated;
grant select on table public.audit_log to authenticated;

-- Then the rows: only the team login sees or writes any of them.
alter table public.events enable row level security;
alter table public.trainings enable row level security;
alter table public.staff_names enable row level security;
alter table public.audit_log enable row level security;

create policy "Team reads events" on public.events
  for select to authenticated using ((select private.is_team()));
create policy "Team adds events" on public.events
  for insert to authenticated with check ((select private.is_team()));
create policy "Team edits events" on public.events
  for update to authenticated using ((select private.is_team())) with check ((select private.is_team()));

create policy "Team reads trainings" on public.trainings
  for select to authenticated using ((select private.is_team()));
create policy "Team adds trainings" on public.trainings
  for insert to authenticated with check ((select private.is_team()));
create policy "Team edits trainings" on public.trainings
  for update to authenticated using ((select private.is_team())) with check ((select private.is_team()));

create policy "Team reads names" on public.staff_names
  for select to authenticated using ((select private.is_team()));
create policy "Team adds names" on public.staff_names
  for insert to authenticated with check ((select private.is_team()));

create policy "Team reads the audit log" on public.audit_log
  for select to authenticated using ((select private.is_team()));

-- 5. Live updates ------------------------------------------------------------------------------------------

-- Realtime tells other screens which row changed; the app then reads that row through the policies above.
alter publication supabase_realtime add table public.events, public.trainings;
