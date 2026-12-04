# Phase 6: The shared calendar (Supabase), team login, "Who's here?", audit log

**Model:** Sonnet 5.5, effort high (recommended: this phase handles the login and the database's security rules)
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-6.md and execute it exactly. If that file is missing, first run: git fetch origin claude/phase-5v-review-phase-6-handoff-irjuoc && git merge --ff-only FETCH_HEAD`

## Goal
At the end of this phase:
- **One shared calendar.** The team's events and training live in one Supabase database. Everyone sees the same rows, and sees other people's changes within seconds, without reloading.
- **The way in.** The page asks for the one shared **team password**, then **"Who's here?"** (pick your name or add it). Every save is stamped with that name, and the database writes an **audit log** entry for it.
- **Nothing without the login.** Row-level security (RLS) keeps every table closed to anyone who isn't on the team list. Tests prove it on a real Postgres engine (PGlite), in-process.
- **Safe edits.** Deletes stay soft. Every save says which version it changes, so two people can't silently overwrite each other: the second one is told, and sees the other version.
- **Backup.** The Dashboard gets **Export backup** and **Import backup** (JSON). On the shared calendar it also lists **Recent changes** from the audit log.
- **Sample data unchanged.** `/?sample` works as today, with edits kept in the tab. The tests and the poster snapshot use it.
- **The researched JSON leaves the bundle.** It would put the whole calendar in a public page, past the login. The user imports it once with Import backup.

The user creates the Supabase project afterwards, with `docs/supabase-setup.md` (written in step 5). **This chat never creates a Supabase project, never asks for keys or the password, and never deploys.**

## How to use this handoff
R5V built this phase once and verified it end to end. **Every code block below is that verified code.** The checks were:
- `npm run check` after every step: 371, 390, 414, 429, 429 unit tests, with 0 lint warnings;
- the e2e suite after steps 4 and 5 (28, then 29 tests), with the poster snapshot unchanged;
- unit tests in the Los Angeles and Auckland time zones;
- the security rules tested as anon, as a logged-in stranger and as the team, then **mutation-tested**: each policy, grant and trigger was broken on purpose to see a test fail. The sync tests were mutation-tested the same way;
- the migration also applied cleanly to a real PostgreSQL 16 server;
- the blocks below were applied by script to the R5V commit, step by step, with `npm run check` green after each step, and the result matched the verified code **byte for byte**.

How to apply the blocks:
- **Copy each block exactly**, comments included. Don't reformat, rename, reorder or "improve" anything.
- A block marked **full file** replaces the whole file, or creates it if it is new.
- A block marked **diff** shows changes in place:
  - lines with `-` go, lines with `+` come in;
  - unmarked lines are context that must already be there;
  - an `@@` line only says roughly where the change is.

  Apply diffs by editing; don't paste the `+`/`-` signs.
- Diffs apply in step order.
- `package.json` and `package-lock.json` change only through the two `npm install` commands in step 0.
- If a check fails, first compare your file with the block line by line. Most failures are copy slips.

## Read first
- `CLAUDE.md`: all rules. These matter most here:
  - rule 1 (scope) and rule 2 (green check);
  - rule 4 (never deploy);
  - rule 7 (zod at every boundary: Supabase rows too);
  - rule 8 (secrets never in the repo).
- `docs/ROADMAP.md`: the **Editing**, **Access** and **Supabase** (R5V) decisions, and the R5V log.
- The code you change most: `src/App.tsx`, `src/domain/history.ts` and `src/data/loadData.ts`. Also read `src/domain/schemas.ts`: the database's checks mirror it.

## Scope (do exactly this)
1. **The database.** One migration (tables, checks, RLS, privileges, triggers, the realtime publication). A row mapper (`dbRows.ts`). PGlite tests of every rule.
2. **Domain logic.** Two history actions: `remote` (someone else's save) and `reset` (a fresh load). Pure backup and audit helpers.
3. **The Supabase layer.** Settings from `.env.local`, the remembered name, `LiveBackend` (everything the app asks of Supabase) and `RemoteSync` (the save queue and live updates).
4. **Screens and wiring.**
   - The loader becomes sample-only.
   - New screens: Not connected, Log in, Who's here, Not on the team list, Can't open.
   - The app bar's account bar, the offline dialog, the Backup panel and Recent changes.
   - `App` gets a live mode. `Root` picks sample, not connected or live.
   - The e2e default-page test changes, and Playwright builds with blank settings.
5. **Backup e2e test and docs:** `docs/supabase-setup.md`, `.env.example`, README and CLAUDE.md.
6. **Screenshots** for the user.
7. **Finish.**

## Out of scope (do NOT do)
- **Creating or touching a real Supabase project.** Don't run the migration anywhere but the tests, and don't ask the user for keys or the password. The user follows `docs/supabase-setup.md` after this phase.
- **Reading `.env.local`.** If it exists, don't read, print or commit it.
- **Deploying, Netlify, or `netlify` commands** (rule 4).
- Per-person accounts, roles, magic links, OAuth or CAPTCHA.
- A trash or restore view, merging conflicting edits (a conflict reloads), or saving offline to send later.
- Changing `src/domain/schemas.ts`, the event data files or the sample data.
- The Supabase CLI, a local Supabase in Docker, or generated database types.
- Code splitting. The bundle stays over 500 kB; Phase 8 looks at it.
- Any change to the poster's look. The poster snapshot must not change.

If something seems needed but is listed here, stop and write it under **Questions for Opus**.

## Why the code looks like this (R5V decisions)
**Who gets in**
- **One team login, plus a team list.** The team shares one Supabase Auth user (email and password). Its email is a setting (`VITE_TEAM_EMAIL`), so the login screen asks only for the password.
- **Every policy asks `private.is_team()`**: is the logged-in user on `private.team_users`? A sign-up, an anonymous sign-in or any other account gets nothing.
- **The team list is in a `private` schema** that the API can't reach. `public.is_team()` lets the app say "Not on the team list" instead of showing an empty calendar.
- **Privileges as well as policies.** The migration revokes everything from the API roles, then grants only `select`, `insert` and `update` on events and trainings. **No role may delete**: deletes are soft (`deleted_at`). The audit log is read-only to the team. The database writes it in a trigger.

**What the database does**
- **Stamps.** A trigger sets `updated_at` and raises `version` on every save, and keeps `id` and `created_by` unchanged. The app sends the "Who's here?" name as `created_by` / `updated_by`, and a check keeps it 1 to 40 characters.
- **Checks mirror the zod schemas**, so a direct API call can't store a row the app would refuse.
  - Times are stored as text `HH:mm`. A Postgres `time` would come back as `HH:mm:ss` and fail the schema.
  - Dates are `date` columns, which come back as `YYYY-MM-DD`.
- **The audit log.** One row per insert, update, delete (setting `deleted_at`) or restore. It holds who, when, and the row before and after.

**How the app saves**
- **Each change shows at once, as now, and is then saved.** `RemoteSync` saves in order, one at a time. The app bar says **All changes saved**, **Saving…** or **Not connected**.
- **Versions catch conflicts.** An update runs only `where id = … and version = <the version this screen last saw>`. No row back means someone else saved first. Then:
  - the queue is dropped and every row is read again;
  - a notice says what wasn't saved: "Not saved: someone else changed X first. You now see their version."

  Nothing is merged. (`maybeSingle()` returns no data for zero rows; that is the conflict signal.)
- **When a save fails and the reload fails too**, a modal "Can't reach the calendar" stops editing until **Try again** works.
- **Undo and redo are saved like any edit.** Undoing an add saves the row soft-deleted.
- **Someone else's save drops this screen's undo steps for that row**, so an undo can't silently overwrite their edit. The steps stay if their save changed nothing.

**Live updates**
- Realtime only says *which row* changed. The app then reads that row through the API, so it passes RLS and zod like any load.
- **Versions recognise our own saves** coming back. A newer copy of a row waits while that row's save is still in flight.
- **When live updates (re)connect**, a quiet catch-up reads every row and takes only the newer ones.
- **During an import**, row-by-row updates are ignored, and everything is read once at the end.

**Data and backup**
- **`/` is now the shared calendar**, or "Not connected yet" when `.env.local` has no Supabase settings. `/?sample` is unchanged.
- **The researched files stay in `data/`** as the research record. The user imports them once with **Import backup**.
- **Import adds and replaces rows; it never deletes.** It takes a backup file or a bare research list. Unchanged rows aren't written, so there is no audit noise.
- **"Who's here?" is remembered on the device** (localStorage) until logout. New names go into `staff_names`, which is unique ignoring case.

**Testing without a server**
- `database.test.ts` runs the real migration on **PGlite** (Postgres compiled to WebAssembly). It adds stand-ins for Supabase's roles, `auth.uid()` and the realtime publication, then checks every rule as anon, as a stranger and as the team.
- `remote.test.ts` runs the real supabase-js against a fake `fetch`.
- The app tests use `src/test/fakeBackend.ts`.
- **The e2e tests build with blank settings**, so they never reach a database, whatever `.env.local` holds.

## Files to create / change
| Step | File | What |
|---|---|---|
| 1 | `supabase/migrations/20261204120000_calendar.sql` (new) | Tables, checks, RLS policies, privileges, stamp and audit triggers, realtime. |
| 1 | `src/data/dbRows.ts` (new) | Turns an event or training into the columns of its table, stamped with the name. |
| 1 | `src/data/database.test.ts` (new) | The security and data rules, on PGlite. Runs in the node environment. |
| 1 | `src/test/setup.ts` (change) | The dialog stand-in is skipped where there is no DOM (the database tests). |
| 2 | `src/domain/history.ts` (change) | `remote` and `reset` actions; `sameContent`. |
| 2 | `src/domain/history.test.ts` (change) | Tests for both actions. |
| 2 | `src/domain/backup.ts` (new) | Export file, import plan (new / changed / unchanged / skipped), merge. |
| 2 | `src/domain/backup.test.ts` (new) | Tests. |
| 2 | `src/domain/audit.ts` (new) | The audit row schema and "Changed dates and impact of X". |
| 2 | `src/domain/audit.test.ts` (new) | Tests. |
| 3 | `src/data/supabase.ts` (new) | Settings from `.env.local`, and the client. |
| 3 | `src/data/who.ts` (new) | The remembered "Who's here?" name. |
| 3 | `src/data/remote.ts` (new) | `LiveBackend` and `createLiveBackend`: login, reads (zod), versioned writes, import, realtime, names, audit. |
| 3 | `src/data/remote.test.ts` (new) | The real supabase-js against a fake fetch: the requests it sends and how replies are read. |
| 3 | `src/data/remoteSync.ts` (new) | `RemoteSync`, `savedRow`, `remoteNotice`. |
| 3 | `src/data/remoteSync.test.ts` (new) | Saving, conflicts, offline, live updates, catch-up, import. |
| 4 | `src/data/loadData.ts` (change) | `loadData` becomes `loadSampleData`; the researched JSON is no longer imported. |
| 4 | `src/data/loadData.test.ts` (change) | Reads the researched files directly. |
| 4 | `src/data/events2027.test.ts` (change) | Reads the researched files directly. |
| 4 | `src/components/TrainingDrawer.test.tsx` (change) | `loadSampleData`. |
| 4 | `src/domain/training.test.ts` (change) | `loadSampleData`. |
| 4 | `src/views/Dashboard.test.tsx` (change) | `loadSampleData`. |
| 4 | `src/views/DayView.test.tsx` (change) | `loadSampleData`. |
| 4 | `src/views/TrainingView.test.tsx` (change) | `loadSampleData`. |
| 4 | `src/views/YearPoster.test.tsx` (change) | `loadSampleData`. |
| 4 | `src/components/GateScreen.tsx` (new) | The frame of every screen before the calendar. |
| 4 | `src/components/NotConnected.tsx` (new) | "Not connected yet", with a link to the sample data. |
| 4 | `src/components/LoginForm.tsx` (new) | The team password. |
| 4 | `src/components/WhoPicker.tsx` (new) | "Who's here?": pick a name or add one. |
| 4 | `src/components/AccountBar.tsx` (new) | Save status, the name, "Who's here?" and Log out, in the app bar. |
| 4 | `src/components/OfflineDialog.tsx` (new) | "Can't reach the calendar", with Try again. |
| 4 | `src/components/BackupPanel.tsx` (new) | Export backup and Import backup, on the Dashboard. |
| 4 | `src/components/BackupPanel.test.tsx` (new) | Tests. |
| 4 | `src/components/RecentChanges.tsx` (new) | The newest 30 audit entries, on the Dashboard of the shared calendar. |
| 4 | `src/components/AppBar.tsx` (change) | An `account` slot. |
| 4 | `src/components/EditBar.tsx` (change) | The hint says where edits go. |
| 4 | `src/App.tsx` (change) | `data` and `live` props; saving, remote changes, import, the account bar and the offline dialog. |
| 4 | `src/App.test.tsx` (change) | Renders App with the sample data. |
| 4 | `src/test/fakeBackend.ts` (new) | A `LiveBackend` for tests, answering from the sample data. |
| 4 | `src/App.live.test.tsx` (new) | App on the shared calendar. |
| 4 | `src/LiveGate.tsx` (new) | Log in, Who's here, Not on the team list, Can't open, then the calendar. |
| 4 | `src/LiveGate.test.tsx` (new) | Tests. |
| 4 | `src/Root.tsx` (new) | Sample data, "Not connected yet" or the login. |
| 4 | `src/main.tsx` (change) | Renders `Root`. |
| 4 | `playwright.config.ts` (change) | Builds with blank Supabase settings, whatever `.env.local` holds. |
| 4 | `e2e/poster.spec.ts` (change) | The default page is now "Not connected yet". |
| 5 | `e2e/backup.spec.ts` (new) | Export, change, import, see the change. |
| 5 | `docs/supabase-setup.md` (new) | The user's step-by-step Supabase setup. |
| 5 | `.env.example` (change) | The three settings, and where they come from. |
| 5 | `README.md` (change) | Data and Environment sections. |
| 5 | `CLAUDE.md` (change) | Layout and cheat-sheet lines for Phase 6. |
| 0 | `package.json`, `package-lock.json` (change) | Only through the two `npm install` commands. |
| 7 | `docs/ROADMAP.md` (change) | Tick Phase 6. |

## Shared rules for all code
- **Design tokens only.** No hex values in components (rule 5).
- **Only `src/data/clock.ts` reads the clock or makes ids.** The new code takes `nowIso()`, `todayIso()` and `newId()` from it.
- **Every Supabase row goes through zod** (`parseEvents`, `parseTrainings`, `AuditEntrySchema`). Bad rows are skipped and listed in the warning.
- **Never log, print or commit** a key, the password or `.env.local`. Only the anon (public) key ever goes in the page. **Never the `service_role` key.**

## Steps

### 0. Sync and install
```bash
git status                     # must be clean
git log --oneline -3           # the top commit is the R5V handoff commit
npm ci
npm run check                  # baseline: 354 tests, green
npm install @supabase/supabase-js@2.120.0
npm install --save-dev @electric-sql/pglite@0.6.1
```
`package.json` must now list `"@supabase/supabase-js": "^2.120.0"` under `dependencies` and `"@electric-sql/pglite": "^0.6.1"` under `devDependencies`. Nothing else changes in it.

Commit at the end of each step, as each step says.

### 1. The database
The migration is the whole database: run once by the user on their Supabase project (setup guide, step 2). The tests run it on PGlite with stand-ins for what Supabase provides (its roles, `auth.uid()`, the realtime publication), then try every rule as anon, a logged-in stranger and the team.

**`supabase/migrations/20261204120000_calendar.sql`** (full file, new). Tables, checks, RLS policies, privileges, stamp and audit triggers, realtime.
```sql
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
```

**`src/data/dbRows.ts`** (full file, new). Turns an event or training into the columns of its table, stamped with the name.
```ts
import type { CalendarEvent, Training } from '../domain/types'

/*
 * Domain rows as database columns (supabase/migrations). Pure, so the database
 * tests use it too. The server owns updated_at and version (private.stamp_row);
 * the app sends every other column, with null for an empty one, so clearing a
 * field in the drawer clears it in the database.
 */

export type Entity = 'event' | 'training'

/** One row of either kind, tagged with its kind. */
export type EntityRow = { entity: 'event'; row: CalendarEvent } | { entity: 'training'; row: Training }

export const TABLE: Record<Entity, 'events' | 'trainings'> = { event: 'events', training: 'trainings' }

type Stamp = 'created_by' | 'updated_by' | 'updated_at'

/*
 * Every domain field that is a column of its own. A Record (not a list), so a
 * field added to the schema later and not added here is a type error.
 */
const EVENT_FIELDS: Record<Exclude<keyof CalendarEvent, Stamp>, true> = {
  id: true,
  title: true,
  short_title: true,
  start_date: true,
  end_date: true,
  category: true,
  venue: true,
  impact: true,
  status: true,
  expected_attendance: true,
  source_url: true,
  notes: true,
  deleted_at: true,
}

const TRAINING_FIELDS: Record<Exclude<keyof Training, Stamp>, true> = {
  id: true,
  title: true,
  department: true,
  trainer: true,
  date: true,
  start_time: true,
  end_time: true,
  location: true,
  capacity: true,
  attendees: true,
  mandatory: true,
  status: true,
  notes: true,
  deleted_at: true,
}

/**
 * The columns to write for a row, stamped with who saved it. created_by is kept
 * from the row when it has one (an imported row keeps "Phase 3 research");
 * the server ignores it on an update anyway.
 */
export function dbRow(target: EntityRow, who: string): Record<string, unknown> {
  const fields = Object.keys(target.entity === 'event' ? EVENT_FIELDS : TRAINING_FIELDS)
  const row: Record<string, unknown> = target.row
  const columns = Object.fromEntries(fields.map((field) => [field, row[field] ?? null]))
  return { ...columns, created_by: target.row.created_by ?? who, updated_by: who }
}
```

**`src/data/database.test.ts`** (full file, new). The security and data rules, on PGlite. Runs in the node environment.
```ts
// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import migration from '../../supabase/migrations/20261204120000_calendar.sql?raw'
import { parseEvents, parseTrainings } from '../domain/schemas'
import type { CalendarEvent, Training } from '../domain/types'
import { dbRow } from './dbRows'

/*
 * The migration on a real Postgres (PGlite, in-process), under the parts of
 * Supabase it relies on: the API roles, auth.uid() from the JWT claims, the
 * realtime publication, and Supabase's default of granting every new public
 * table to the API roles (so the migration's revokes are tested too).
 */
const SUPABASE_STAND_INS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
  $$;
  create publication supabase_realtime;
`

const TEAM = '11111111-1111-4111-8111-111111111111'
const STRANGER = '22222222-2222-4222-8222-222222222222'

const EVENT: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Stadium match',
  short_title: 'Match',
  start_date: '2027-03-20',
  end_date: '2027-03-21',
  category: 'sport',
  venue: 'Sample Stadium',
  impact: 'high',
  status: 'confirmed',
  expected_attendance: 50000,
  source_url: 'https://example.com/sample',
  notes: 'Kick-off 15:00',
}

const TRAINING: Training = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  title: 'Sample: Fire safety',
  department: 'Rock Shop',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '09:00',
  end_time: '10:30',
  capacity: 6,
  attendees: ['Sample Person A', 'Sample Person B'],
  mandatory: true,
  status: 'planned',
}

let db: PGlite

type Who = { role: 'anon' } | { role: 'authenticated'; user: string } | { role: 'postgres' }
const AS_TEAM: Who = { role: 'authenticated', user: TEAM }
const AS_STRANGER: Who = { role: 'authenticated', user: STRANGER }
const AS_ANON: Who = { role: 'anon' }

/**
 * Runs `work` in a transaction as an API role, the way PostgREST does
 * (set_config of role and request.jwt.claims), then rolls everything back.
 */
async function as<T>(who: Who, work: (sql: (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>) => Promise<T>) {
  await db.exec('begin')
  try {
    if (who.role !== 'postgres') {
      const claims = who.role === 'anon' ? { role: 'anon' } : { role: 'authenticated', sub: who.user }
      await db.query(`select set_config('role', $1, true), set_config('request.jwt.claims', $2, true)`, [
        who.role,
        JSON.stringify(claims),
      ])
    }
    return await work(async (text, params) => (await db.query<Record<string, unknown>>(text, params)).rows)
  } finally {
    await db.exec('rollback')
  }
}

/** Inserts a row the way PostgREST does: the JSON body's columns, through RLS. */
const INSERT_EVENT = `insert into public.events select * from jsonb_populate_record(null::public.events, $1)`
const INSERT_TRAINING = `insert into public.trainings select * from jsonb_populate_record(null::public.trainings, $1)`

/** Reads rows back as PostgREST serialises them: JSON text with Postgres's own formats. */
async function readAsJson(sql: (text: string) => Promise<Record<string, unknown>[]>, table: string) {
  const [row] = await sql(`select coalesce(json_agg(t), '[]')::text as rows from public.${table} t`)
  return JSON.parse(String(row?.rows)) as Record<string, unknown>[]
}

async function failure(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
  throw new Error('expected the statement to fail')
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(SUPABASE_STAND_INS)
  await db.exec(migration)
  // Setup step 5: the shared login is on the team list; the stranger is a second account that isn't.
  await db.exec(`
    insert into auth.users (id, email) values ('${TEAM}', 'team@example.com'), ('${STRANGER}', 'stranger@example.com');
    insert into private.team_users (user_id) values ('${TEAM}');
  `)
}, 60_000)

afterAll(async () => {
  await db.close()
})

describe('database: who gets in', () => {
  it('gives anon (the public key without a login) nothing at all', async () => {
    for (const table of ['events', 'trainings', 'staff_names', 'audit_log']) {
      expect(await failure(as(AS_ANON, (sql) => sql(`select * from public.${table}`)))).toMatch(/permission denied/)
    }
    expect(await failure(as(AS_ANON, (sql) => sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])))).toMatch(
      /permission denied/,
    )
  })

  it('gives a login that is not on the team list no rows, and refuses its writes', async () => {
    await as({ role: 'postgres' }, async (sql) => {
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      await db.query(`select set_config('role', 'authenticated', true), set_config('request.jwt.claims', $1, true)`, [
        JSON.stringify({ role: 'authenticated', sub: STRANGER }),
      ])
      expect(await sql('select * from public.events')).toEqual([])
      expect(await sql('select * from public.audit_log')).toEqual([])
      expect(await sql('select public.is_team() as team')).toEqual([{ team: false }])
    })
    expect(
      await failure(as(AS_STRANGER, (sql) => sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')]))),
    ).toMatch(/row-level security/)
    expect(await failure(as(AS_STRANGER, (sql) => sql(`insert into public.staff_names (name) values ('Sam')`)))).toMatch(
      /row-level security/,
    )
  })

  it('lets the team login read and write events, trainings and names', async () => {
    await as(AS_TEAM, async (sql) => {
      expect(await sql('select public.is_team() as team')).toEqual([{ team: true }])
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      await sql(INSERT_TRAINING, [dbRow({ entity: 'training', row: TRAINING }, 'Sam')])
      await sql(`insert into public.staff_names (name) values ('Sam')`)
      expect(await sql('select id from public.events')).toEqual([{ id: EVENT.id }])
      expect(await sql('select id from public.trainings')).toEqual([{ id: TRAINING.id }])
      expect(await sql('select name from public.staff_names')).toEqual([{ name: 'Sam' }])
    })
  })

  it('never lets anyone delete a row: deletes are soft (deleted_at)', async () => {
    await as(AS_TEAM, async (sql) => {
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      expect(await failure(sql('delete from public.events'))).toMatch(/permission denied/)
    })
    expect(await failure(as(AS_TEAM, (sql) => sql('delete from public.staff_names')))).toMatch(/permission denied/)
  })

  it('keeps private.team_users out of reach of the API roles', async () => {
    expect(await failure(as(AS_TEAM, (sql) => sql('select * from private.team_users')))).toMatch(/permission denied/)
    expect(
      await failure(as(AS_TEAM, (sql) => sql(`insert into private.team_users (user_id) values ('${STRANGER}')`))),
    ).toMatch(/permission denied/)
  })
})

describe('database: stamps and versions', () => {
  it('sets the version, the time and the creator on insert, whatever the app sent', async () => {
    await as(AS_TEAM, async (sql) => {
      await sql(INSERT_EVENT, [{ ...dbRow({ entity: 'event', row: EVENT }, 'Sam'), version: 99, updated_at: '2020-01-01T00:00:00Z' }])
      const [row] = await sql('select version, created_by, updated_by, updated_at > now() - interval \'1 minute\' as fresh from public.events')
      expect(row).toEqual({ version: 1, created_by: 'Sam', updated_by: 'Sam', fresh: true })
    })
  })

  it('bumps the version on every update and keeps the creator and the id', async () => {
    await as(AS_TEAM, async (sql) => {
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      await sql(`update public.events set impact = 'peak', updated_by = 'Alex', created_by = 'Alex', version = 1`)
      await sql(`update public.events set notes = 'Moved', updated_by = 'Alex'`)
      const [row] = await sql('select version, created_by, updated_by, impact from public.events')
      expect(row).toEqual({ version: 3, created_by: 'Sam', updated_by: 'Alex', impact: 'peak' })
      expect(await failure(sql(`update public.events set id = '${TRAINING.id}'`))).toMatch(/never changes/)
    })
  })

  it('updates nothing when the version is stale, which the app reports as a conflict', async () => {
    await as(AS_TEAM, async (sql) => {
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      await sql(`update public.events set impact = 'peak', updated_by = 'Alex' where id = $1 and version = 1`, [EVENT.id])
      const stale = await sql(`update public.events set impact = 'low', updated_by = 'Sam' where id = $1 and version = 1 returning version`, [
        EVENT.id,
      ])
      expect(stale).toEqual([])
      expect(await sql('select impact from public.events')).toEqual([{ impact: 'peak' }])
    })
  })

  it('takes an import (add, or replace by id) as the team, stamping and logging each row', async () => {
    const ADDED = '0b9f5f43-8d47-4c1e-9a43-5d0f7b1c2e3a'
    /** PostgREST's upsert (on_conflict=id, merge-duplicates): every column the body has is replaced. */
    const upsert = (row: Record<string, unknown>) =>
      `insert into public.events select * from jsonb_populate_record(null::public.events, $1)
       on conflict (id) do update set ${Object.keys(row).map((column) => `${column} = excluded.${column}`).join(', ')}`
    await as(AS_TEAM, async (sql) => {
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      const replaced = dbRow({ entity: 'event', row: { ...EVENT, impact: 'peak' } }, 'Alex')
      const added = dbRow({ entity: 'event', row: { ...EVENT, id: ADDED } }, 'Alex')
      await sql(upsert(replaced), [replaced])
      await sql(upsert(added), [added])
      expect(await sql('select id, impact, version, created_by, updated_by from public.events order by id')).toEqual([
        { id: ADDED, impact: 'high', version: 1, created_by: 'Alex', updated_by: 'Alex' },
        { id: EVENT.id, impact: 'peak', version: 2, created_by: 'Sam', updated_by: 'Alex' },
      ])
      expect(await sql('select action, row_id from public.audit_log order by id')).toEqual([
        { action: 'insert', row_id: EVENT.id },
        { action: 'update', row_id: EVENT.id },
        { action: 'insert', row_id: ADDED },
      ])
    })
  })
})

describe('database: the audit log', () => {
  it('writes one row per change, named after who saved it: insert, update, delete and restore', async () => {
    await as(AS_TEAM, async (sql) => {
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      await sql(`update public.events set impact = 'peak', updated_by = 'Alex'`)
      await sql(`update public.events set deleted_at = now(), updated_by = 'Alex'`)
      await sql(`update public.events set deleted_at = null, updated_by = 'Sam'`)
      await sql(INSERT_TRAINING, [dbRow({ entity: 'training', row: TRAINING }, 'Robin')])
      const log = await sql(`
        select who, entity, row_id, action, before ->> 'impact' as before_impact, after ->> 'impact' as after_impact
        from public.audit_log order by id`)
      expect(log).toEqual([
        { who: 'Sam', entity: 'event', row_id: EVENT.id, action: 'insert', before_impact: null, after_impact: 'high' },
        { who: 'Alex', entity: 'event', row_id: EVENT.id, action: 'update', before_impact: 'high', after_impact: 'peak' },
        { who: 'Alex', entity: 'event', row_id: EVENT.id, action: 'delete', before_impact: 'peak', after_impact: 'peak' },
        { who: 'Sam', entity: 'event', row_id: EVENT.id, action: 'restore', before_impact: 'peak', after_impact: 'peak' },
        { who: 'Robin', entity: 'training', row_id: TRAINING.id, action: 'insert', before_impact: null, after_impact: null },
      ])
    })
  })

  it('cannot be written, edited or emptied by the team login', async () => {
    const entry = `insert into public.audit_log (who, entity, row_id, action, after) values ('Sam', 'event', '${EVENT.id}', 'insert', '{}')`
    expect(await failure(as(AS_TEAM, (sql) => sql(entry)))).toMatch(/permission denied/)
    expect(await failure(as(AS_TEAM, (sql) => sql(`update public.audit_log set who = 'Nobody'`)))).toMatch(/permission denied/)
    expect(await failure(as(AS_TEAM, (sql) => sql('delete from public.audit_log')))).toMatch(/permission denied/)
  })
})

describe('database: the checks match src/domain/schemas.ts', () => {
  const insertEvent = (changes: Partial<Record<string, unknown>>) =>
    as(AS_TEAM, (sql) => sql(INSERT_EVENT, [{ ...dbRow({ entity: 'event', row: EVENT }, 'Sam'), ...changes }]))
  const insertTraining = (changes: Partial<Record<string, unknown>>) =>
    as(AS_TEAM, (sql) => sql(INSERT_TRAINING, [{ ...dbRow({ entity: 'training', row: TRAINING }, 'Sam'), ...changes }]))

  it('refuses events the app would refuse', async () => {
    for (const changes of [
      { start_date: '2026-12-31' },
      { end_date: '2027-03-19' },
      { category: 'training' },
      { impact: 'huge' },
      { title: '   ' },
      { short_title: 'Much too long title' },
      { expected_attendance: -1 },
      { source_url: 'ftp://example.com' },
      { source_url: null },
      { updated_by: ' ' },
    ]) {
      expect(await failure(insertEvent(changes)), JSON.stringify(changes)).toMatch(/violates (check|not-null) constraint/)
    }
  })

  it('takes confirmed promos and private bookings without a source, as the schema does', async () => {
    await insertEvent({ category: 'private_event', source_url: null })
    await insertEvent({ category: 'hrc_promo', source_url: null })
    await insertEvent({ status: 'tbc', source_url: null })
    await insertEvent({ source_url: 'HTTPS://EXAMPLE.COM/upper' })
  })

  it('refuses trainings the app would refuse', async () => {
    for (const changes of [
      { date: '2028-01-01' },
      { start_time: '9:00' },
      { end_time: '24:00' },
      { end_time: '09:00' },
      { department: 'Kitchen' },
      { status: 'maybe' },
      { capacity: 0 },
      { trainer: '' },
    ]) {
      expect(await failure(insertTraining(changes)), JSON.stringify(changes)).toMatch(/violates (check|not-null) constraint/)
    }
  })

  it('keeps names trimmed, short and unique whatever their case', async () => {
    await as(AS_TEAM, async (sql) => {
      await sql(`insert into public.staff_names (name) values ('Sam')`)
      expect(await failure(sql(`insert into public.staff_names (name) values ('sam')`))).toMatch(/duplicate key/)
    })
    for (const name of [' Sam', '', 'x'.repeat(41)]) {
      expect(await failure(as(AS_TEAM, (sql) => sql(`insert into public.staff_names (name) values ($1)`, [name])))).toMatch(
        /check constraint/,
      )
    }
  })
})

describe('database: rows come back as the app reads them', () => {
  it('round-trips an event and a training through the zod schemas, with nothing lost', async () => {
    await as(AS_TEAM, async (sql) => {
      await sql(INSERT_EVENT, [dbRow({ entity: 'event', row: EVENT }, 'Sam')])
      await sql(INSERT_TRAINING, [dbRow({ entity: 'training', row: TRAINING }, 'Sam')])
      await sql(`update public.events set deleted_at = now(), updated_by = 'Sam'`)
      const events = parseEvents(await readAsJson(sql, 'events'))
      const trainings = parseTrainings(await readAsJson(sql, 'trainings'))
      expect(events.errors).toEqual([])
      expect(trainings.errors).toEqual([])
      const { updated_at, deleted_at, created_by, updated_by, ...event } = events.valid[0] ?? {}
      expect(event).toEqual(EVENT)
      expect({ created_by, updated_by }).toEqual({ created_by: 'Sam', updated_by: 'Sam' })
      // Postgres writes timestamps with microseconds and +00:00; the schema must take them.
      expect(updated_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+\+00:00$/)
      expect(deleted_at).toBeTruthy()
      // The stamps are the database's; every other field comes back as it went in.
      expect(trainings.valid[0]).toEqual({ ...TRAINING, updated_at: expect.any(String), created_by: 'Sam', updated_by: 'Sam' })
    })
  })

  it('puts events and trainings in the realtime publication', async () => {
    const rows = await as({ role: 'postgres' }, (sql) =>
      sql(`select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by tablename`),
    )
    expect(rows).toEqual([{ tablename: 'events' }, { tablename: 'trainings' }])
  })
})
```

**`src/test/setup.ts`** (diff). The dialog stand-in is skipped where there is no DOM (the database tests).
```diff
@@ -2,8 +2,10 @@
 import '@testing-library/jest-dom/vitest'
 
 // jsdom has <dialog> but not showModal() / close(). Setting `open` is enough for the tests.
-const dialogPrototype = HTMLDialogElement.prototype as Partial<HTMLDialogElement>
-if (!dialogPrototype.showModal) {
+// The database tests run in the node environment, which has no DOM at all.
+const dialogPrototype =
+  typeof HTMLDialogElement === 'undefined' ? undefined : (HTMLDialogElement.prototype as Partial<HTMLDialogElement>)
+if (dialogPrototype && !dialogPrototype.showModal) {
   dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
     this.open = true
   }
```

Run, all green:
```bash
npm run check     # 371 tests
```
Commit: `Phase 6: database migration and RLS tests`.

### 2. History, backup and audit helpers
Pure logic with unit tests. The history learns two actions: `remote` (someone else saved a row) and `reset` (every row read again). Backup reads and writes the JSON file. Audit turns a log row into words.

**`src/domain/history.ts`** (diff). `remote` and `reset` actions; `sameContent`.
```diff
@@ -25,7 +25,15 @@ export interface EditorState {
   trimmed: boolean
 }
 
-export type EditorAction = { type: 'commit'; change: Change } | { type: 'undo' } | { type: 'redo' }
+export type EditorAction =
+  | { type: 'commit'; change: Change }
+  | { type: 'undo' }
+  | { type: 'redo' }
+  /** Someone saved this row on another screen (Phase 6). */
+  | { type: 'remote'; entity: 'event'; row: CalendarEvent }
+  | { type: 'remote'; entity: 'training'; row: Training }
+  /** Every row again, from the server: the history starts over (Phase 6). */
+  | { type: 'reset'; events: CalendarEvent[]; trainings: Training[] }
 
 export function initEditor(events: CalendarEvent[], trainings: Training[]): EditorState {
   return { events, trainings, past: [], future: [], trimmed: false }
@@ -47,6 +55,28 @@ function apply(state: EditorState, change: Change, side: 'before' | 'after'): Ed
   return { ...state, trainings: putRow(state.trainings, change.after.id, change[side]) }
 }
 
+/** The save stamps: who and when. Two rows that differ only in these hold the same content. */
+const STAMPS = new Set(['created_by', 'updated_by', 'updated_at'])
+
+/**
+ * True when two versions of a row hold the same content. Stamps are ignored, and
+ * so is the deleted_at time: deleted or not is what counts (the server writes
+ * the time in its own format). Missing and null fields are the same.
+ */
+export function sameContent(a: object, b: object): boolean {
+  const content = (row: object) =>
+    JSON.stringify(
+      Object.entries(row)
+        .filter(([key, value]) => !STAMPS.has(key) && value !== undefined && value !== null)
+        .map(([key, value]) => [key, key === 'deleted_at' ? Boolean(value) : value])
+        .sort(([x], [y]) => (String(x) < String(y) ? -1 : 1)),
+    )
+  return content(a) === content(b)
+}
+
+/** True when a step changed the row `id`. */
+const touches = (change: Change, id: string) => change.after.id === id
+
 export function editorReducer(state: EditorState, action: EditorAction): EditorState {
   switch (action.type) {
     case 'commit': {
@@ -71,6 +101,25 @@ export function editorReducer(state: EditorState, action: EditorAction): EditorS
       const next = apply(state, change, 'after')
       return { ...next, past: [...state.past, change], future: rest }
     }
+    case 'remote': {
+      const { row } = action
+      const rows: readonly (CalendarEvent | Training)[] = action.entity === 'event' ? state.events : state.trainings
+      const local = rows.find((item) => item.id === row.id)
+      const next =
+        action.entity === 'event'
+          ? { ...state, events: putRow(state.events, row.id, action.row) }
+          : { ...state, trainings: putRow(state.trainings, row.id, action.row) }
+      // Our own save coming back: the content is what we have, so the undo steps still hold.
+      if (local && sameContent(local, row)) return next
+      // Someone else's change: undoing our older steps on this row would overwrite theirs, so those steps go.
+      return {
+        ...next,
+        past: state.past.filter((change) => !touches(change, row.id)),
+        future: state.future.filter((change) => !touches(change, row.id)),
+      }
+    }
+    case 'reset':
+      return initEditor(action.events, action.trainings)
   }
 }
 
```

**`src/domain/history.test.ts`** (diff). Tests for both actions.
```diff
@@ -1,5 +1,5 @@
 import { describe, expect, it } from 'vitest'
-import { HISTORY_LIMIT, editorReducer, hasEdits, initEditor, liveRows, type Change } from './history'
+import { HISTORY_LIMIT, editorReducer, hasEdits, initEditor, liveRows, sameContent, type Change } from './history'
 import type { CalendarEvent } from './types'
 
 function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
@@ -123,3 +123,64 @@ describe('liveRows', () => {
     expect(liveRows([A, deleted, C])).toEqual([A, C])
   })
 })
+
+describe('editorReducer: rows from the server (Phase 6)', () => {
+  const edited = () => editorReducer(initEditor([A, B], []), { type: 'commit', change: change('Moved', A, MOVED_A) })
+
+  it('keeps the undo steps when our own save comes back with new stamps', () => {
+    const state = editorReducer(edited(), {
+      type: 'remote',
+      entity: 'event',
+      row: { ...MOVED_A, updated_by: 'Sam', updated_at: '2026-12-04T10:00:00.123456+00:00' },
+    })
+    expect(state.events[0]?.updated_by).toBe('Sam')
+    expect(state.past).toHaveLength(1)
+  })
+
+  it("drops the undo and redo steps for a row someone else changed, and keeps the others'", () => {
+    let state = editorReducer(edited(), { type: 'commit', change: change('Renamed', B, { ...B, title: 'Sample: Renamed' }) })
+    state = editorReducer(state, { type: 'undo' })
+    state = editorReducer(state, { type: 'remote', entity: 'event', row: { ...A, impact: 'peak', updated_by: 'Alex' } })
+    expect(state.events[0]).toMatchObject({ id: 'a', impact: 'peak', start_date: '2027-03-10' })
+    expect(state.past).toEqual([])
+    expect(state.future.map((step) => step.label)).toEqual(['Renamed'])
+  })
+
+  it('adds a row it has not seen, and takes trainings too', () => {
+    const training = {
+      id: 't',
+      title: 'Sample: Fire safety',
+      department: 'BOH' as const,
+      trainer: 'Sample Trainer',
+      date: '2027-03-08',
+      start_time: '14:00',
+      end_time: '15:00',
+      attendees: [],
+      mandatory: false,
+      status: 'planned' as const,
+    }
+    let state = editorReducer(initEditor([A], []), { type: 'remote', entity: 'event', row: B })
+    state = editorReducer(state, { type: 'remote', entity: 'training', row: training })
+    expect(state.events.map((event) => event.id)).toEqual(['a', 'b'])
+    expect(state.trainings).toEqual([training])
+  })
+
+  it('starts over from a reset', () => {
+    const state = editorReducer(edited(), { type: 'reset', events: [B], trainings: [] })
+    expect(state).toEqual(initEditor([B], []))
+  })
+})
+
+describe('sameContent', () => {
+  it('ignores the stamps, missing versus null, and when a row was deleted', () => {
+    expect(sameContent(A, { ...A, created_by: 'Sam', updated_by: 'Alex', updated_at: '2026-12-04T10:00:00Z' })).toBe(true)
+    expect(sameContent({ ...A, venue: undefined }, { ...A, venue: null })).toBe(true)
+    expect(sameContent({ ...A, deleted_at: '2026-12-04T10:00:00.000Z' }, { ...A, deleted_at: '2026-12-04T10:00:00+00:00' })).toBe(true)
+  })
+
+  it('sees any change to the content, including a delete', () => {
+    expect(sameContent(A, MOVED_A)).toBe(false)
+    expect(sameContent(A, { ...A, deleted_at: '2026-12-04T10:00:00Z' })).toBe(false)
+    expect(sameContent({ attendees: ['A', 'B'] }, { attendees: ['B', 'A'] })).toBe(false)
+  })
+})
```

**`src/domain/backup.ts`** (full file, new). Export file, import plan (new / changed / unchanged / skipped), merge.
```ts
import { sameContent } from './history'
import { parseEvents, parseTrainings, type ParseError } from './schemas'
import type { CalendarEvent, Training } from './types'

/*
 * Export and import (Phase 6). A backup is one JSON file with every row, deleted
 * ones too. Import also takes the researched files (data/events-2027.json, a bare
 * list of events), which is how the shared database gets its first rows. Rows
 * are validated with the zod schemas, and a row missing from the file is never
 * touched: import adds and replaces, it never deletes.
 */

export const BACKUP_APP = 'hrc-dublin-2027-calendar'

export interface Backup {
  app: typeof BACKUP_APP
  format: 1
  exported_at: string
  events: CalendarEvent[]
  trainings: Training[]
}

/** The backup file's text: every row, deleted ones too, so a restore loses nothing. */
export function backupJson(events: readonly CalendarEvent[], trainings: readonly Training[], exportedAt: string): string {
  const backup: Backup = { app: BACKUP_APP, format: 1, exported_at: exportedAt, events: [...events], trainings: [...trainings] }
  return `${JSON.stringify(backup, null, 2)}\n`
}

/** "hrc-dublin-2027-backup-2026-12-04.json" */
export function backupFileName(today: string): string {
  return `hrc-dublin-2027-backup-${today}.json`
}

export interface ImportError extends ParseError {
  source: 'events' | 'trainings'
}

export interface ImportPlan {
  /** New and changed rows only: an unchanged row isn't written again (no audit row, no new version). */
  events: CalendarEvent[]
  trainings: Training[]
  added: number
  changed: number
  unchanged: number
  /** Rows the schemas refused. They are skipped. */
  errors: ImportError[]
}

export type ReadResult = { ok: true; plan: ImportPlan } | { ok: false; message: string }

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A bare list is trainings when its rows have a department, otherwise events. */
function splitRows(json: unknown): { events: unknown; trainings: unknown } | undefined {
  if (Array.isArray(json)) {
    const isTrainings = json.length > 0 && json.every((row) => isObject(row) && 'department' in row)
    return isTrainings ? { events: [], trainings: json } : { events: json, trainings: [] }
  }
  if (isObject(json) && (Array.isArray(json.events) || Array.isArray(json.trainings))) {
    return { events: json.events ?? [], trainings: json.trainings ?? [] }
  }
  return undefined
}

function sortRows<T extends { id: string }>(incoming: T[], current: readonly T[]) {
  const byId = new Map(current.map((row) => [row.id, row]))
  const write: T[] = []
  let added = 0
  let changed = 0
  for (const row of incoming) {
    const existing = byId.get(row.id)
    if (!existing) added += 1
    else if (sameContent(existing, row)) continue
    else changed += 1
    write.push(row)
  }
  return { write, added, changed, unchanged: incoming.length - write.length }
}

/**
 * Reads a chosen file against the rows the app holds now. Never throws: a file
 * that isn't JSON, or isn't a backup or a list of rows, gives a message.
 */
export function readImport(
  text: string,
  current: { events: readonly CalendarEvent[]; trainings: readonly Training[] },
): ReadResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, message: 'This file is not JSON.' }
  }
  const rows = splitRows(json)
  if (!rows) return { ok: false, message: 'This file has no events or trainings in it.' }
  const events = parseEvents(rows.events)
  const trainings = parseTrainings(rows.trainings)
  const eventRows = sortRows(events.valid, current.events)
  const trainingRows = sortRows(trainings.valid, current.trainings)
  return {
    ok: true,
    plan: {
      events: eventRows.write,
      trainings: trainingRows.write,
      added: eventRows.added + trainingRows.added,
      changed: eventRows.changed + trainingRows.changed,
      unchanged: eventRows.unchanged + trainingRows.unchanged,
      errors: [
        ...events.errors.map((error) => ({ source: 'events' as const, ...error })),
        ...trainings.errors.map((error) => ({ source: 'trainings' as const, ...error })),
      ],
    },
  }
}

/** "12 new, 3 changed, 320 unchanged · 2 rows skipped" */
export function planSummary(plan: ImportPlan): string {
  const counts = `${plan.added} new, ${plan.changed} changed, ${plan.unchanged} unchanged`
  if (plan.errors.length === 0) return counts
  return `${counts} · ${plan.errors.length} ${plan.errors.length === 1 ? 'row' : 'rows'} skipped`
}

/** The rows after an import: each imported row replaces the one with its id, or is added. */
export function mergeRows<T extends { id: string }>(current: readonly T[], incoming: readonly T[]): T[] {
  const byId = new Map(incoming.map((row) => [row.id, row]))
  const merged = current.map((row) => byId.get(row.id) ?? row)
  const known = new Set(current.map((row) => row.id))
  return [...merged, ...incoming.filter((row) => !known.has(row.id))]
}
```

**`src/domain/backup.test.ts`** (full file, new). Tests.
```ts
import { describe, expect, it } from 'vitest'
import { backupFileName, backupJson, mergeRows, planSummary, readImport } from './backup'
import type { CalendarEvent, Training } from './types'

const EVENT: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Stadium match',
  start_date: '2027-03-20',
  end_date: '2027-03-20',
  category: 'sport',
  impact: 'high',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}
const OTHER: CalendarEvent = { ...EVENT, id: '9b2c1d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d', title: 'Sample: Other match' }
const TRAINING: Training = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  title: 'Sample: Fire safety',
  department: 'BOH',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '14:00',
  end_time: '15:30',
  attendees: [],
  mandatory: false,
  status: 'planned',
}
const NOTHING = { events: [], trainings: [] }

describe('backupJson', () => {
  it('writes every row, deleted ones too, with the app name and the time', () => {
    const deleted = { ...OTHER, deleted_at: '2026-12-04T10:00:00.000Z' }
    const backup = JSON.parse(backupJson([EVENT, deleted], [TRAINING], '2026-12-04T10:00:00.000Z'))
    expect(backup).toEqual({
      app: 'hrc-dublin-2027-calendar',
      format: 1,
      exported_at: '2026-12-04T10:00:00.000Z',
      events: [EVENT, deleted],
      trainings: [TRAINING],
    })
    expect(backupFileName('2026-12-04')).toBe('hrc-dublin-2027-backup-2026-12-04.json')
  })

  it('reads its own backup back: nothing to write when nothing changed', () => {
    const text = backupJson([EVENT], [TRAINING], '2026-12-04T10:00:00.000Z')
    const result = readImport(text, { events: [EVENT], trainings: [TRAINING] })
    expect(result).toEqual({
      ok: true,
      plan: { events: [], trainings: [], added: 0, changed: 0, unchanged: 2, errors: [] },
    })
  })
})

describe('readImport', () => {
  it('takes a bare list of events, like data/events-2027.json', () => {
    const result = readImport(JSON.stringify([EVENT, OTHER]), NOTHING)
    expect(result.ok && result.plan).toMatchObject({ events: [EVENT, OTHER], trainings: [], added: 2 })
  })

  it('takes a bare list of trainings, and an empty list as nothing to do', () => {
    const trainings = readImport(JSON.stringify([TRAINING]), NOTHING)
    expect(trainings.ok && trainings.plan).toMatchObject({ events: [], trainings: [TRAINING], added: 1 })
    const empty = readImport('[]', NOTHING)
    expect(empty.ok && empty.plan).toMatchObject({ added: 0, changed: 0, unchanged: 0 })
  })

  it('writes only new and changed rows', () => {
    const changed = { ...EVENT, impact: 'peak' as const }
    const result = readImport(JSON.stringify({ events: [changed, OTHER] }), { events: [EVENT], trainings: [] })
    expect(result.ok && result.plan).toMatchObject({ events: [changed, OTHER], added: 1, changed: 1, unchanged: 0 })
  })

  it('skips rows the schemas refuse, and says which', () => {
    const result = readImport(JSON.stringify([EVENT, { ...OTHER, start_date: '2026-01-01' }]), NOTHING)
    expect(result.ok && result.plan.events).toEqual([EVENT])
    expect(result.ok && result.plan.errors).toEqual([
      { source: 'events', index: 1, message: expect.stringContaining('start_date') },
    ])
  })

  it('refuses a file that is not JSON, or has no rows in it', () => {
    expect(readImport('not json', NOTHING)).toEqual({ ok: false, message: 'This file is not JSON.' })
    expect(readImport('{"name": "x"}', NOTHING)).toEqual({ ok: false, message: 'This file has no events or trainings in it.' })
  })
})

describe('planSummary and mergeRows', () => {
  it('counts what an import will do', () => {
    const plan = { events: [], trainings: [], added: 12, changed: 3, unchanged: 320, errors: [] }
    expect(planSummary(plan)).toBe('12 new, 3 changed, 320 unchanged')
    expect(planSummary({ ...plan, errors: [{ source: 'events' as const, index: 0, message: 'x' }] })).toBe(
      '12 new, 3 changed, 320 unchanged · 1 row skipped',
    )
  })

  it('replaces rows by id in place and adds the new ones at the end', () => {
    const changed = { ...EVENT, impact: 'peak' as const }
    expect(mergeRows([EVENT, OTHER], [{ ...OTHER, title: 'New' }, changed])).toEqual([changed, { ...OTHER, title: 'New' }])
    expect(mergeRows([EVENT], [OTHER])).toEqual([EVENT, OTHER])
  })
})
```

**`src/domain/audit.ts`** (full file, new). The audit row schema and "Changed dates and impact of X".
```ts
import { format, parseISO } from 'date-fns'
import { z } from 'zod'

/*
 * The audit log (Phase 6): one row per saved change, written by the database
 * (private.audit_row), never by the app. Rows are validated like every other
 * Supabase row; a bad one is skipped.
 */

export const AuditEntrySchema = z.object({
  id: z.number().int(),
  at: z.iso.datetime({ offset: true }),
  who: z.string(),
  entity: z.enum(['event', 'training']),
  row_id: z.uuid(),
  action: z.enum(['insert', 'update', 'delete', 'restore']),
  before: z.record(z.string(), z.unknown()).nullable(),
  after: z.record(z.string(), z.unknown()),
})

export type AuditEntry = z.infer<typeof AuditEntrySchema>

/** Columns that change on every save, so they say nothing about what was edited. */
const STAMP_COLUMNS = new Set(['created_by', 'updated_by', 'updated_at', 'deleted_at', 'version'])

/** Plain words for the columns, in the drawer's order. Dates and times read as one word each. */
const FIELD_WORDS: Record<string, string> = {
  title: 'title',
  short_title: 'short title',
  start_date: 'dates',
  end_date: 'dates',
  date: 'date',
  start_time: 'times',
  end_time: 'times',
  category: 'category',
  department: 'department',
  venue: 'venue',
  location: 'location',
  trainer: 'trainer',
  impact: 'impact',
  status: 'status',
  expected_attendance: 'attendance',
  capacity: 'capacity',
  attendees: 'attendees',
  mandatory: 'mandatory',
  source_url: 'source',
  notes: 'notes',
}

/** The fields an update changed, in plain words and without repeats: ["dates", "impact"]. */
export function changedFields(before: Record<string, unknown>, after: Record<string, unknown>): string[] {
  const words = Object.keys(FIELD_WORDS)
    .filter((key) => !STAMP_COLUMNS.has(key))
    .filter((key) => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null))
    .map((key) => FIELD_WORDS[key] ?? key)
  return [...new Set(words)]
}

/** "Added Coldplay", "Changed dates and impact of Coldplay", "Deleted Fire safety". */
export function describeAudit(entry: AuditEntry): string {
  const title = typeof entry.after.title === 'string' ? entry.after.title : 'a row'
  switch (entry.action) {
    case 'insert':
      return `Added ${title}`
    case 'delete':
      return `Deleted ${title}`
    case 'restore':
      return `Restored ${title}`
    case 'update': {
      const fields = changedFields(entry.before ?? {}, entry.after)
      if (fields.length === 0) return `Saved ${title}`
      const list = fields.length === 1 ? fields[0] : `${fields.slice(0, -1).join(', ')} and ${fields.at(-1)}`
      return `Changed ${list} of ${title}`
    }
  }
}

/** "4 Dec, 14:03" in local time. */
export function formatAuditTime(at: string): string {
  return format(parseISO(at), 'd MMM, HH:mm')
}
```

**`src/domain/audit.test.ts`** (full file, new). Tests.
```ts
import { describe, expect, it } from 'vitest'
import { AuditEntrySchema, changedFields, describeAudit, formatAuditTime, type AuditEntry } from './audit'

const ROW = { id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301', title: 'Coldplay', start_date: '2027-06-12', end_date: '2027-06-12', impact: 'high' }

function entry(action: AuditEntry['action'], before: Record<string, unknown> | null, after: Record<string, unknown>): AuditEntry {
  return { id: 1, at: '2026-12-04T14:03:00.123456+00:00', who: 'Sam', entity: 'event', row_id: ROW.id, action, before, after }
}

describe('AuditEntrySchema', () => {
  it('reads a row as PostgREST returns it', () => {
    expect(AuditEntrySchema.safeParse(entry('insert', null, ROW)).success).toBe(true)
    expect(AuditEntrySchema.safeParse({ ...entry('insert', null, ROW), action: 'drop' }).success).toBe(false)
  })
})

describe('describeAudit', () => {
  it('says what happened to which row', () => {
    expect(describeAudit(entry('insert', null, ROW))).toBe('Added Coldplay')
    expect(describeAudit(entry('delete', ROW, ROW))).toBe('Deleted Coldplay')
    expect(describeAudit(entry('restore', ROW, ROW))).toBe('Restored Coldplay')
  })

  it('names the fields an update changed, in plain words, once each', () => {
    const moved = { ...ROW, start_date: '2027-06-13', end_date: '2027-06-14', impact: 'peak', version: 4, updated_by: 'Sam' }
    expect(changedFields(ROW, moved)).toEqual(['dates', 'impact'])
    expect(describeAudit(entry('update', ROW, moved))).toBe('Changed dates and impact of Coldplay')
    expect(describeAudit(entry('update', ROW, { ...ROW, notes: 'x', venue: 'y', impact: 'low' }))).toBe(
      'Changed venue, impact and notes of Coldplay',
    )
    expect(describeAudit(entry('update', ROW, { ...ROW, version: 2 }))).toBe('Saved Coldplay')
  })

  it('shows the time in local time', () => {
    expect(formatAuditTime('2026-12-04T14:03:00.123456+00:00')).toMatch(/^[45] Dec, \d{2}:03$/)
  })
})
```

Run, all green:
```bash
npm run check     # 390 tests
```
Commit: `Phase 6: history, backup and audit helpers`.

### 3. The Supabase layer
Everything the app asks of Supabase is behind one interface, `LiveBackend`; only `remote.ts` knows supabase-js. `RemoteSync` is plain TypeScript: the save queue, versions, live updates and catch-up.

**`src/data/supabase.ts`** (full file, new). Settings from `.env.local`, and the client.
```ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/*
 * The shared database (Phase 6). Its settings come from .env.local (gitignored;
 * .env.example lists the names). The key is Supabase's public anon key: it is
 * in the page anyway, and row-level security, not the key, keeps the data
 * behind the team password. Never put the service_role key here.
 */

export interface SupabaseSettings {
  url: string
  /** The anon (or publishable) key. Public by design. */
  key: string
  /** The shared team login's email. The login screen asks only for the password. */
  teamEmail: string
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/** The settings, or null when any is blank: then the app offers only the sample data. */
export function supabaseSettings(env: Record<string, unknown>): SupabaseSettings | null {
  const url = text(env.VITE_SUPABASE_URL)
  const key = text(env.VITE_SUPABASE_ANON_KEY)
  const teamEmail = text(env.VITE_TEAM_EMAIL)
  return url && key && teamEmail ? { url, key, teamEmail } : null
}

export function createSupabase(settings: SupabaseSettings): SupabaseClient {
  return createClient(settings.url, settings.key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'hrc-dublin-2027-auth' },
  })
}
```

**`src/data/who.ts`** (full file, new). The remembered "Who's here?" name.
```ts
/*
 * "Who's here?" (Phase 6). After the shared login, each person picks their name,
 * and every save is stamped with it. The name is remembered on this device
 * until someone logs out. Names are self-reported: an honesty log, not accounts.
 */

export const NAME_MAX = 40
const WHO_KEY = 'hrc-dublin-2027.who'

/** The name as it is saved: spaces trimmed and runs of spaces made single. Undefined when blank or too long. */
export function cleanName(raw: string): string | undefined {
  const name = raw.trim().replace(/\s+/g, ' ')
  return name.length >= 1 && name.length <= NAME_MAX ? name : undefined
}

/** The remembered name, if any. Storage can be blocked (private browsing), so failures read as none. */
export function rememberedName(): string | null {
  try {
    const name = window.localStorage.getItem(WHO_KEY)
    return name === null ? null : (cleanName(name) ?? null)
  } catch {
    return null
  }
}

/** Remembers the name, or forgets it with null (on log out). */
export function rememberName(name: string | null): void {
  try {
    if (name === null) window.localStorage.removeItem(WHO_KEY)
    else window.localStorage.setItem(WHO_KEY, name)
  } catch {
    // Not remembered: the picker simply asks again next time.
  }
}
```

**`src/data/remote.ts`** (full file, new). `LiveBackend` and `createLiveBackend`: login, reads (zod), versioned writes, import, realtime, names, audit.
```ts
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { AuditEntrySchema, type AuditEntry } from '../domain/audit'
import { parseEvents, parseTrainings } from '../domain/schemas'
import type { CalendarEvent, Training } from '../domain/types'
import { TABLE, dbRow, type Entity, type EntityRow } from './dbRows'
import type { LoadedData } from './loadData'

/*
 * Everything the live app asks of Supabase, behind one interface. The app and
 * its tests use LiveBackend; only createLiveBackend knows about supabase-js.
 * Every row read here goes through the zod schemas (CLAUDE.md rule 7): a bad
 * row is skipped and reported, never passed on.
 */

/** A row from the server with the version it has there. */
export interface Fetched {
  target: EntityRow
  version: number
}

export interface FetchedRows {
  /** Every row, soft-deleted ones too: undo, restore and the backup need them. */
  events: CalendarEvent[]
  trainings: Training[]
  /** The server's version of each row, by id. */
  versions: Map<string, number>
  errors: LoadedData['errors']
}

export type WriteResult = { ok: true; version: number } | { ok: false; conflict: boolean; message: string }

export type SignInResult = { ok: true } | { ok: false; message: string }

export interface LiveBackend {
  hasSession(): Promise<boolean>
  signIn(password: string): Promise<SignInResult>
  signOut(): Promise<void>
  /** Calls back when the session ends (log out here or in another tab, or an expired login). */
  onSignedOut(callback: () => void): () => void
  /** True when this login is on the team list (setup step 5). */
  isTeam(): Promise<boolean>
  fetchAll(): Promise<FetchedRows>
  /** One row as the server has it now; null when it can't be seen, 'invalid' when it fails the schema. */
  fetchRow(entity: Entity, id: string): Promise<Fetched | 'invalid' | null>
  /**
   * Saves one row. With `expected`, only if the server still has that version
   * (otherwise a conflict); without it, as a new row.
   */
  write(target: EntityRow, expected: number | undefined, who: string): Promise<WriteResult>
  /** Import: adds or replaces these rows, whatever their versions. Throws on failure. */
  importRows(events: readonly CalendarEvent[], trainings: readonly Training[], who: string): Promise<void>
  /** Live updates: which row changed, and whether the channel is connected. */
  subscribe(onChange: (entity: Entity, id: string) => void, onLive: (live: boolean) => void): () => void
  staffNames(): Promise<string[]>
  /** Adds a name to the list and returns it; a name already there (any case) is returned as stored. */
  addStaffName(name: string): Promise<string>
  recentChanges(limit: number): Promise<{ entries: AuditEntry[]; skipped: number }>
}

const VersionedSchema = z.object({ id: z.uuid(), version: z.int().positive() })
const IdSchema = z.object({ id: z.uuid() })
const NamesSchema = z.array(z.object({ name: z.string() }))
const UNIQUE_VIOLATION = '23505'
/** Rows per upsert request when importing. */
const IMPORT_CHUNK = 200

function versionsOf(rows: readonly unknown[]): Map<string, number> {
  const versions = new Map<string, number>()
  for (const row of rows) {
    const parsed = VersionedSchema.safeParse(row)
    if (parsed.success) versions.set(parsed.data.id, parsed.data.version)
  }
  return versions
}

export function createLiveBackend(client: SupabaseClient, teamEmail: string): LiveBackend {
  /** Every row of a table. The server caps each reply (1000 rows by default), so read until a reply is empty. */
  async function readTable(entity: Entity): Promise<unknown[]> {
    const rows: unknown[] = []
    for (;;) {
      const { data, error } = await client
        .from(TABLE[entity])
        .select('*')
        .order('id')
        .range(rows.length, rows.length + 999)
      if (error) throw new Error(error.message)
      if (data.length === 0) return rows
      rows.push(...data)
    }
  }

  async function staffNames(): Promise<string[]> {
    const { data, error } = await client.from('staff_names').select('name').order('name')
    if (error) throw new Error(error.message)
    const names = NamesSchema.safeParse(data)
    return names.success ? names.data.map((row) => row.name) : []
  }

  /** Adds or replaces rows, a chunk per request. */
  async function upsert(entity: Entity, targets: readonly EntityRow[], who: string): Promise<void> {
    for (let start = 0; start < targets.length; start += IMPORT_CHUNK) {
      const chunk = targets.slice(start, start + IMPORT_CHUNK).map((target) => dbRow(target, who))
      const { error } = await client.from(TABLE[entity]).upsert(chunk, { onConflict: 'id' })
      if (error) throw new Error(error.message)
    }
  }

  return {
    async hasSession() {
      const { data } = await client.auth.getSession()
      return data.session !== null
    },

    async signIn(password) {
      const { error } = await client.auth.signInWithPassword({ email: teamEmail, password })
      if (!error) return { ok: true }
      if (error.code === 'invalid_credentials' || error.status === 400) return { ok: false, message: 'That password is not right.' }
      if (error.code === 'over_request_rate_limit' || error.status === 429) {
        return { ok: false, message: 'Too many tries. Wait a few minutes, then try again.' }
      }
      return { ok: false, message: `Couldn't log in: ${error.message}` }
    },

    async signOut() {
      await client.auth.signOut()
    },

    onSignedOut(callback) {
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') callback()
      })
      return () => data.subscription.unsubscribe()
    },

    async isTeam() {
      const { data, error } = await client.rpc('is_team')
      if (error) throw new Error(error.message)
      return data === true
    },

    async fetchAll() {
      const [rawEvents, rawTrainings] = await Promise.all([readTable('event'), readTable('training')])
      const events = parseEvents(rawEvents)
      const trainings = parseTrainings(rawTrainings)
      return {
        events: events.valid,
        trainings: trainings.valid,
        versions: versionsOf([...rawEvents, ...rawTrainings]),
        errors: [
          ...events.errors.map((error) => ({ source: 'events' as const, ...error })),
          ...trainings.errors.map((error) => ({ source: 'trainings' as const, ...error })),
        ],
      }
    },

    async fetchRow(entity, id) {
      const { data, error } = await client.from(TABLE[entity]).select('*').eq('id', id).maybeSingle()
      if (error) throw new Error(error.message)
      if (data === null) return null
      const version = versionsOf([data]).get(id)
      if (entity === 'event') {
        const row = parseEvents([data]).valid[0]
        return row && version ? { target: { entity, row }, version } : 'invalid'
      }
      const row = parseTrainings([data]).valid[0]
      return row && version ? { target: { entity, row }, version } : 'invalid'
    },

    async write(target, expected, who) {
      const table = TABLE[target.entity]
      const values = dbRow(target, who)
      const reply =
        expected === undefined
          ? await client.from(table).insert(values).select('id, version').maybeSingle()
          : await client
              .from(table)
              .update(values)
              .eq('id', target.row.id)
              .eq('version', expected)
              .select('id, version')
              .maybeSingle()
      if (reply.error) return { ok: false, conflict: false, message: reply.error.message }
      const saved = VersionedSchema.safeParse(reply.data)
      // No row back from an update: the server has another version now. Someone else saved first.
      if (!saved.success) return { ok: false, conflict: true, message: 'Someone else saved this first.' }
      return { ok: true, version: saved.data.version }
    },

    async importRows(events, trainings, who) {
      await upsert('event', events.map((row) => ({ entity: 'event', row })), who)
      await upsert('training', trainings.map((row) => ({ entity: 'training', row })), who)
    },

    subscribe(onChange, onLive) {
      const changed = (entity: Entity) => (payload: { new: unknown }) => {
        const row = IdSchema.safeParse(payload.new)
        if (row.success) onChange(entity, row.data.id)
      }
      const channel = client
        .channel('calendar-rows')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, changed('event'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'trainings' }, changed('training'))
        .subscribe((status) => onLive(status === 'SUBSCRIBED'))
      return () => {
        void client.removeChannel(channel)
      }
    },

    staffNames,

    async addStaffName(name) {
      const { error } = await client.from('staff_names').insert({ name })
      if (!error) return name
      if (error.code !== UNIQUE_VIOLATION) throw new Error(error.message)
      const names = await staffNames()
      return names.find((stored) => stored.toLowerCase() === name.toLowerCase()) ?? name
    },

    async recentChanges(limit) {
      const { data, error } = await client.from('audit_log').select('*').order('id', { ascending: false }).limit(limit)
      if (error) throw new Error(error.message)
      const parsed = data.map((row) => AuditEntrySchema.safeParse(row))
      const entries = parsed.flatMap((result) => (result.success ? [result.data] : []))
      return { entries, skipped: parsed.length - entries.length }
    },
  }
}
```

**`src/data/remote.test.ts`** (full file, new). The real supabase-js against a fake fetch: the requests it sends and how replies are read.
```ts
import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import type { CalendarEvent } from '../domain/types'
import { createLiveBackend } from './remote'

/*
 * The real supabase-js, with a fetch the test answers: checks the requests the
 * backend makes and how it reads the replies, without a server.
 */

const EVENT: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Stadium match',
  start_date: '2027-03-20',
  end_date: '2027-03-20',
  category: 'sport',
  impact: 'high',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}

interface Request {
  method: string
  path: string
  body: unknown
  prefer: string | null
}

/** A backend whose server replies with `reply(request)`, recording every request. */
function backendAnswering(reply: (request: Request) => { status: number; body: unknown }) {
  const requests: Request[] = []
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    const headers = new Headers(init?.headers)
    const request = {
      method: init?.method ?? 'GET',
      path: decodeURIComponent(url.pathname + url.search),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      prefer: headers.get('Prefer'),
    }
    requests.push(request)
    const { status, body } = reply(request)
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  }
  const client = createClient('http://supabase.test', 'public-anon-key', {
    global: { fetch },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return { backend: createLiveBackend(client, 'team@example.com'), requests }
}

describe('createLiveBackend: saving', () => {
  it('updates only where the version is the one it last saw, stamped with the name', async () => {
    const { backend, requests } = backendAnswering(() => ({ status: 200, body: [{ id: EVENT.id, version: 4 }] }))
    expect(await backend.write({ entity: 'event', row: EVENT }, 3, 'Sam')).toEqual({ ok: true, version: 4 })
    expect(requests[0]).toMatchObject({
      method: 'PATCH',
      path: `/rest/v1/events?id=eq.${EVENT.id}&version=eq.3&select=id,version`,
      body: { title: EVENT.title, venue: null, updated_by: 'Sam', created_by: 'Sam' },
    })
  })

  it('reads an update that matched no row as a conflict', async () => {
    const { backend } = backendAnswering(() => ({ status: 200, body: [] }))
    expect(await backend.write({ entity: 'event', row: EVENT }, 3, 'Sam')).toEqual({
      ok: false,
      conflict: true,
      message: 'Someone else saved this first.',
    })
  })

  it('inserts a row it has no version for, and reports a refused save', async () => {
    const { backend, requests } = backendAnswering(() => ({
      status: 400,
      body: { code: '23514', message: 'new row violates check constraint "events_confirmed_source"' },
    }))
    expect(await backend.write({ entity: 'event', row: EVENT }, undefined, 'Sam')).toEqual({
      ok: false,
      conflict: false,
      message: 'new row violates check constraint "events_confirmed_source"',
    })
    expect(requests[0]).toMatchObject({ method: 'POST', path: '/rest/v1/events?select=id,version' })
  })

  it('imports in chunks of 200 rows, adding or replacing by id', async () => {
    const { backend, requests } = backendAnswering(() => ({ status: 201, body: [] }))
    const events = Array.from({ length: 250 }, (_, index) => ({
      ...EVENT,
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      title: `Sample ${index}`,
    }))
    await backend.importRows(events, [], 'Sam')
    // supabase-js adds a columns= list, so a column a row leaves out takes its default.
    const sent = requests.map((request) => [request.method, request.path.split('&')[0], (request.body as unknown[]).length])
    expect(sent).toEqual([
      ['POST', '/rest/v1/events?on_conflict=id', 200],
      ['POST', '/rest/v1/events?on_conflict=id', 50],
    ])
    expect(requests[0]?.prefer).toContain('resolution=merge-duplicates')
  })
})

describe('createLiveBackend: reading', () => {
  it('reads every page of both tables, keeps the versions and skips bad rows with a warning', async () => {
    const good = { ...EVENT, version: 2, updated_at: '2026-12-04T10:00:00.123456+00:00', venue: null }
    const bad = { ...EVENT, id: '9b2c1d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d', start_date: '2026-01-01', version: 1 }
    const { backend, requests } = backendAnswering((request) => {
      if (request.path.startsWith('/rest/v1/events') && request.path.includes('offset=0')) return { status: 200, body: [good, bad] }
      return { status: 200, body: [] }
    })
    const rows = await backend.fetchAll()
    expect(rows.events).toEqual([{ ...EVENT, updated_at: good.updated_at }])
    expect(rows.versions.get(EVENT.id)).toBe(2)
    expect(rows.errors).toEqual([{ source: 'events', index: 1, message: expect.stringContaining('start_date') }])
    expect(requests.map((request) => request.path)).toEqual([
      '/rest/v1/events?select=*&order=id.asc&offset=0&limit=1000',
      '/rest/v1/trainings?select=*&order=id.asc&offset=0&limit=1000',
      '/rest/v1/events?select=*&order=id.asc&offset=2&limit=1000',
    ])
  })

  it('lists the audit log newest first and skips rows it cannot read', async () => {
    const entry = {
      id: 7,
      at: '2026-12-04T14:03:00.123456+00:00',
      who: 'Sam',
      entity: 'event',
      row_id: EVENT.id,
      action: 'insert',
      before: null,
      after: EVENT,
    }
    const { backend, requests } = backendAnswering(() => ({ status: 200, body: [entry, { ...entry, action: 'drop' }] }))
    expect(await backend.recentChanges(30)).toEqual({ entries: [entry], skipped: 1 })
    expect(requests[0]?.path).toBe('/rest/v1/audit_log?select=*&order=id.desc&limit=30')
  })
})

describe('createLiveBackend: logging in and names', () => {
  it('says when the password is wrong', async () => {
    const { backend, requests } = backendAnswering(() => ({
      status: 400,
      body: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' },
    }))
    expect(await backend.signIn('wrong')).toEqual({ ok: false, message: 'That password is not right.' })
    expect(requests[0]).toMatchObject({
      method: 'POST',
      path: '/auth/v1/token?grant_type=password',
      body: { email: 'team@example.com', password: 'wrong' },
    })
  })

  it('says when there were too many tries', async () => {
    const { backend } = backendAnswering(() => ({
      status: 429,
      body: { code: 429, error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' },
    }))
    expect(await backend.signIn('guess')).toEqual({ ok: false, message: 'Too many tries. Wait a few minutes, then try again.' })
  })

  it('asks the database whether this login is on the team list', async () => {
    const { backend, requests } = backendAnswering(() => ({ status: 200, body: false }))
    expect(await backend.isTeam()).toBe(false)
    expect(requests[0]).toMatchObject({ method: 'POST', path: '/rest/v1/rpc/is_team' })
  })

  it('returns the stored spelling when a name is already on the list in another case', async () => {
    const { backend } = backendAnswering((request) =>
      request.method === 'POST'
        ? { status: 409, body: { code: '23505', message: 'duplicate key value violates unique constraint' } }
        : { status: 200, body: [{ name: 'Alex' }, { name: 'Sam' }] },
    )
    expect(await backend.addStaffName('sam')).toBe('Sam')
  })
})
```

**`src/data/remoteSync.ts`** (full file, new). `RemoteSync`, `savedRow`, `remoteNotice`.
```ts
import type { Change } from '../domain/history'
import type { CalendarEvent, Training } from '../domain/types'
import type { Entity, EntityRow } from './dbRows'
import type { Fetched, FetchedRows, LiveBackend, WriteResult } from './remote'

/*
 * Keeps one screen in step with the shared database (Phase 6).
 *
 * Saving: every change is shown at once, then saved in order, one at a time,
 * "where version = the version I last saw". If someone else saved that row
 * first, or a save fails, nothing is merged: the queue is dropped, the screen
 * reloads every row from the server and says what wasn't saved.
 *
 * Live updates: Realtime says which row changed; the row is then read back
 * through the API (so it passes the same policies and schemas as a load). A
 * version we already have is ignored, which is how our own saves coming back
 * are recognised. While a save of that row is still waiting, the newer copy
 * waits too, so a slow reply can't put an older version on screen.
 *
 * Plain TypeScript, no React: App.tsx creates one per live session.
 */

export type SyncStatus = 'saved' | 'saving' | 'offline'

/**
 * The row to save for a history step: what the step leaves on screen. Undoing
 * an add saves the row soft-deleted (at `at`), as the database never deletes.
 */
export function savedRow(change: Change, side: 'before' | 'after', at: string): EntityRow {
  if (change.entity === 'event') {
    return { entity: 'event', row: side === 'after' ? change.after : (change.before ?? { ...change.after, deleted_at: at }) }
  }
  return { entity: 'training', row: side === 'after' ? change.after : (change.before ?? { ...change.after, deleted_at: at }) }
}

/** "Sam changed Coldplay": the notice for someone else's save. `local` is the row as this screen had it. */
export function remoteNotice(target: EntityRow, local: CalendarEvent | Training | undefined): string {
  const who = target.row.updated_by ?? 'Someone'
  const { title } = target.row
  if (!local || local.deleted_at) return target.row.deleted_at ? `${who} deleted ${title}` : `${who} added ${title}`
  return target.row.deleted_at ? `${who} deleted ${title}` : `${who} changed ${title}`
}

export interface SyncCallbacks {
  /** Every row from the server: the first load after a failure, and after an import. */
  onReset(rows: FetchedRows): void
  /** One row changed on the server. `quiet` when it was found by a catch-up, not announced live. */
  onRemote(target: EntityRow, quiet: boolean): void
  onStatus(status: SyncStatus): void
  /** Live updates connected (true) or interrupted (false). */
  onLive(live: boolean): void
  /** A save was refused or failed. The rows are being reloaded. */
  onFailure(message: string): void
  /** Bad rows found while catching up, replacing the last list. */
  onErrors(errors: FetchedRows['errors']): void
}

interface Waiting extends Fetched {
  quiet: boolean
}

function failureMessage(target: EntityRow, result: Extract<WriteResult, { ok: false }>): string {
  if (result.conflict) return `Not saved: someone else changed ${target.row.title} first. You now see their version.`
  return `Not saved: ${target.row.title} (${result.message}). The calendar was reloaded.`
}

export class RemoteSync {
  private readonly backend: LiveBackend
  private readonly callbacks: SyncCallbacks
  private readonly who: () => string
  private versions: Map<string, number>
  private queue: EntityRow[] = []
  private running = false
  private stopped = false
  /** True while an import writes and reloads: its rows are read back all at once, not one by one. */
  private importing = false
  /** The newest server copy of a row whose save is still queued, by id. */
  private readonly waiting = new Map<string, Waiting>()
  private unsubscribe: () => void = () => undefined

  constructor(backend: LiveBackend, callbacks: SyncCallbacks, versions: ReadonlyMap<string, number>, who: () => string) {
    this.backend = backend
    this.callbacks = callbacks
    this.versions = new Map(versions)
    this.who = who
  }

  /** Connects live updates. Each time they (re)connect, rows changed in the meantime are caught up. */
  start(): void {
    this.unsubscribe = this.backend.subscribe(
      (entity, id) => void this.refresh(entity, id),
      (live) => {
        if (this.stopped) return
        this.callbacks.onLive(live)
        if (live) void this.catchUp()
      },
    )
  }

  stop(): void {
    this.stopped = true
    this.unsubscribe()
  }

  /** True while a save is waiting or under way. */
  get pending(): boolean {
    return this.queue.length > 0
  }

  /** Queues a row to save as it is now. */
  save(target: EntityRow): void {
    if (this.stopped) return
    this.queue.push(target)
    void this.run()
  }

  /**
   * Import: writes the rows, then reads every row again. Live updates for the
   * imported rows are ignored meanwhile, so hundreds of rows don't come back one
   * by one, each with a notice. Throws when the write fails.
   */
  async importRows(events: readonly CalendarEvent[], trainings: readonly Training[]): Promise<void> {
    this.importing = true
    try {
      await this.backend.importRows(events, trainings, this.who())
      await this.reload()
    } finally {
      this.importing = false
    }
  }

  /** Reads every row again and replaces the screen's rows. Offline when the server can't be reached. */
  async reload(): Promise<void> {
    try {
      const rows = await this.backend.fetchAll()
      if (this.stopped) return
      this.versions = new Map(rows.versions)
      this.waiting.clear()
      this.callbacks.onReset(rows)
      this.callbacks.onStatus(this.pending ? 'saving' : 'saved')
    } catch {
      if (!this.stopped) this.callbacks.onStatus('offline')
    }
  }

  private async run(): Promise<void> {
    if (this.running) return
    this.running = true
    this.callbacks.onStatus('saving')
    while (this.queue.length > 0) {
      const target = this.queue[0]
      if (!target) break
      let result: WriteResult
      try {
        result = await this.backend.write(target, this.versions.get(target.row.id), this.who())
      } catch (error) {
        result = { ok: false, conflict: false, message: error instanceof Error ? error.message : 'no connection' }
      }
      if (this.stopped) return
      if (!result.ok) {
        this.queue = []
        this.running = false
        this.callbacks.onFailure(failureMessage(target, result))
        await this.reload()
        return
      }
      this.raise(target.row.id, result.version)
      this.queue.shift()
      this.release(target.row.id)
    }
    this.running = false
    this.callbacks.onStatus('saved')
  }

  /** Never lowers a version: a late reply must not undo a newer copy we already have. */
  private raise(id: string, version: number): void {
    if (version > (this.versions.get(id) ?? 0)) this.versions.set(id, version)
  }

  private receive(fetched: Fetched, quiet: boolean): void {
    const id = fetched.target.row.id
    if (fetched.version <= (this.versions.get(id) ?? 0)) return
    if (this.queue.some((target) => target.row.id === id)) {
      const held = this.waiting.get(id)
      if (!held || held.version < fetched.version) this.waiting.set(id, { ...fetched, quiet: quiet && (held?.quiet ?? true) })
      return
    }
    this.versions.set(id, fetched.version)
    this.callbacks.onRemote(fetched.target, quiet)
  }

  /** Once a row's saves are done, the newest copy that waited for them goes on screen, if it is still newer. */
  private release(id: string): void {
    if (this.queue.some((target) => target.row.id === id)) return
    const held = this.waiting.get(id)
    if (!held) return
    this.waiting.delete(id)
    this.receive(held, held.quiet)
  }

  private async refresh(entity: Entity, id: string): Promise<void> {
    // The reload at the end of an import reads this row, at this version or newer.
    if (this.importing) return
    try {
      const fetched = await this.backend.fetchRow(entity, id)
      if (this.stopped || fetched === null) return
      // A row the schemas refuse: a full read lists it in the warnings.
      if (fetched === 'invalid') await this.catchUp()
      else this.receive(fetched, false)
    } catch {
      // Missed: the next reconnect catches it up.
    }
  }

  /** Reads every row and takes the ones newer than ours, without starting the history over. */
  private async catchUp(): Promise<void> {
    try {
      const rows = await this.backend.fetchAll()
      if (this.stopped) return
      const version = (id: string) => rows.versions.get(id) ?? 0
      for (const row of rows.events) this.receive({ target: { entity: 'event', row }, version: version(row.id) }, true)
      for (const row of rows.trainings) this.receive({ target: { entity: 'training', row }, version: version(row.id) }, true)
      this.callbacks.onErrors(rows.errors)
    } catch {
      // Still connecting: live updates call catchUp again when they connect.
    }
  }
}
```

**`src/data/remoteSync.test.ts`** (full file, new). Saving, conflicts, offline, live updates, catch-up, import.
```ts
import { describe, expect, it, vi } from 'vitest'
import type { CalendarEvent } from '../domain/types'
import type { EntityRow } from './dbRows'
import type { FetchedRows, LiveBackend, WriteResult } from './remote'
import { RemoteSync, remoteNotice, savedRow, type SyncCallbacks } from './remoteSync'

const A: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Stadium match',
  start_date: '2027-03-20',
  end_date: '2027-03-20',
  category: 'sport',
  impact: 'high',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}
const B: CalendarEvent = { ...A, id: '9b2c1d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d', title: 'Sample: Other match' }
const event = (row: CalendarEvent): EntityRow => ({ entity: 'event', row })

/** A promise the test settles by hand. */
function deferred<T>() {
  let resolve: (value: T) => void = () => undefined
  let reject: (error: Error) => void = () => undefined
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

function rows(events: CalendarEvent[], versions: Record<string, number>, errors: FetchedRows['errors'] = []): FetchedRows {
  return { events, trainings: [], versions: new Map(Object.entries(versions)), errors }
}

/** A backend whose writes and reads the test answers, and a sync wired to recording callbacks. */
function setup(versions: Record<string, number> = { [A.id]: 1, [B.id]: 1 }) {
  const writes: { target: EntityRow; expected: number | undefined; who: string; reply: ReturnType<typeof deferred<WriteResult>> }[] = []
  let onChange: (entity: 'event' | 'training', id: string) => void = () => undefined
  let onLive: (live: boolean) => void = () => undefined
  const backend = {
    write: vi.fn((target: EntityRow, expected: number | undefined, who: string) => {
      const reply = deferred<WriteResult>()
      writes.push({ target, expected, who, reply })
      return reply.promise
    }),
    fetchAll: vi.fn(async () => rows([A, B], { [A.id]: 1, [B.id]: 1 })),
    fetchRow: vi.fn(async () => null as Awaited<ReturnType<LiveBackend['fetchRow']>>),
    importRows: vi.fn(async () => undefined),
    subscribe: vi.fn((change: typeof onChange, live: typeof onLive) => {
      onChange = change
      onLive = live
      return vi.fn()
    }),
  }
  const callbacks = {
    onReset: vi.fn(),
    onRemote: vi.fn(),
    onStatus: vi.fn(),
    onLive: vi.fn(),
    onFailure: vi.fn(),
    onErrors: vi.fn(),
  } satisfies SyncCallbacks
  const sync = new RemoteSync(backend as unknown as LiveBackend, callbacks, new Map(Object.entries(versions)), () => 'Sam')
  sync.start()
  return { sync, backend, callbacks, writes, change: (id: string) => onChange('event', id), live: (on: boolean) => onLive(on) }
}

describe('RemoteSync: saving', () => {
  it('saves with the version it last saw and the name, then reports saved', async () => {
    const { sync, writes, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    expect(sync.pending).toBe(true)
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saving')
    expect(writes[0]).toMatchObject({ expected: 1, who: 'Sam' })
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(sync.pending).toBe(false)
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saved')
  })

  it('saves in order, one at a time, each with the version the last save returned', async () => {
    const { sync, writes } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    sync.save(event({ ...A, impact: 'low' }))
    expect(writes).toHaveLength(1)
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(writes[1]).toMatchObject({ expected: 2, target: { row: { impact: 'low' } } })
  })

  it('saves a row it has never seen as new (no expected version)', () => {
    const { sync, writes } = setup({})
    sync.save(event(A))
    expect(writes[0]?.expected).toBeUndefined()
  })

  it('on a conflict, drops the queue, says so and reloads every row', async () => {
    const { sync, writes, backend, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    sync.save(event({ ...B, impact: 'peak' }))
    writes[0]?.reply.resolve({ ok: false, conflict: true, message: 'Someone else saved this first.' })
    await flush()
    expect(callbacks.onFailure).toHaveBeenCalledWith(
      'Not saved: someone else changed Sample: Stadium match first. You now see their version.',
    )
    expect(backend.fetchAll).toHaveBeenCalledOnce()
    expect(callbacks.onReset).toHaveBeenCalledWith(rows([A, B], { [A.id]: 1, [B.id]: 1 }))
    expect(writes).toHaveLength(1)
    expect(sync.pending).toBe(false)
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saved')
  })

  it('on a failed save that also cannot reload, goes offline; reload() tries again', async () => {
    const { sync, writes, backend, callbacks } = setup()
    backend.fetchAll.mockRejectedValueOnce(new Error('Failed to fetch'))
    sync.save(event(A))
    writes[0]?.reply.reject(new Error('Failed to fetch'))
    await flush()
    expect(callbacks.onFailure).toHaveBeenCalledWith('Not saved: Sample: Stadium match (Failed to fetch). The calendar was reloaded.')
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('offline')
    await sync.reload()
    expect(callbacks.onReset).toHaveBeenCalledOnce()
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saved')
  })
})

describe('RemoteSync: live updates', () => {
  it('shows a newer row from someone else, and ignores a version it already has (its own save coming back)', async () => {
    const { change, backend, callbacks } = setup()
    backend.fetchRow.mockResolvedValueOnce({ target: event(A), version: 1 })
    change(A.id)
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    await flush()
    expect(callbacks.onRemote).toHaveBeenCalledWith(event({ ...A, impact: 'peak' }), false)
  })

  it("holds a row's newer copy while its save is under way, and drops it if the save made it old", async () => {
    const { sync, change, backend, writes, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    // Our own save, announced before its reply arrives.
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
  })

  it('shows a held copy once the save is done, when it is newer than the save', async () => {
    const { sync, change, backend, writes, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'low' }), version: 3 })
    change(A.id)
    await flush()
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(callbacks.onRemote).toHaveBeenCalledWith(event({ ...A, impact: 'low' }), false)
  })

  it('catches up quietly when live updates connect, taking only newer rows and reporting bad ones', async () => {
    const { live, backend, callbacks } = setup()
    const error = { source: 'events' as const, index: 2, message: 'start_date: Must be within 2027' }
    backend.fetchAll.mockResolvedValueOnce(rows([A, { ...B, impact: 'peak' }], { [A.id]: 1, [B.id]: 4 }, [error]))
    live(true)
    await flush()
    expect(callbacks.onLive).toHaveBeenCalledWith(true)
    expect(callbacks.onRemote).toHaveBeenCalledTimes(1)
    expect(callbacks.onRemote).toHaveBeenCalledWith(event({ ...B, impact: 'peak' }), true)
    expect(callbacks.onErrors).toHaveBeenCalledWith([error])
  })

  it('reads everything when a changed row fails the schemas, so the warning lists it', async () => {
    const { change, backend } = setup()
    backend.fetchRow.mockResolvedValueOnce('invalid')
    change(A.id)
    await flush()
    expect(backend.fetchAll).toHaveBeenCalledOnce()
  })

  it('ignores live updates while an import writes, then reads every row once', async () => {
    const { sync, change, backend, callbacks } = setup()
    const written = deferred<undefined>()
    backend.importRows.mockReturnValueOnce(written.promise)
    const importing = sync.importRows([{ ...A, impact: 'peak' }], [])
    expect(backend.importRows).toHaveBeenCalledWith([{ ...A, impact: 'peak' }], [], 'Sam')
    backend.fetchAll.mockResolvedValueOnce(rows([{ ...A, impact: 'peak' }, B], { [A.id]: 2, [B.id]: 1 }))
    backend.fetchRow.mockResolvedValue({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    expect(backend.fetchRow).not.toHaveBeenCalled()
    written.resolve(undefined)
    await importing
    expect(backend.fetchAll).toHaveBeenCalledOnce()
    expect(callbacks.onReset).toHaveBeenCalledOnce()
    // An announcement that arrives late finds a version the reload already has.
    change(A.id)
    await flush()
    expect(backend.fetchRow).toHaveBeenCalledOnce()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
  })

  it('says nothing more once stopped', async () => {
    const { sync, change, backend, callbacks } = setup()
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    sync.stop()
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
  })
})

describe('savedRow and remoteNotice', () => {
  it('saves what a step leaves on screen; undoing an add soft-deletes the row', () => {
    const moved = { ...A, start_date: '2027-03-21', end_date: '2027-03-21' }
    expect(savedRow({ entity: 'event', label: 'Moved', before: A, after: moved }, 'after', 'now')).toEqual(event(moved))
    expect(savedRow({ entity: 'event', label: 'Moved', before: A, after: moved }, 'before', 'now')).toEqual(event(A))
    expect(savedRow({ entity: 'event', label: 'Added', before: null, after: A }, 'before', '2026-12-04T10:00:00.000Z')).toEqual(
      event({ ...A, deleted_at: '2026-12-04T10:00:00.000Z' }),
    )
  })

  it('names who did what', () => {
    const byAlex = { ...A, updated_by: 'Alex' }
    expect(remoteNotice(event(byAlex), undefined)).toBe('Alex added Sample: Stadium match')
    expect(remoteNotice(event({ ...byAlex, impact: 'peak' }), A)).toBe('Alex changed Sample: Stadium match')
    expect(remoteNotice(event({ ...byAlex, deleted_at: '2026-12-04T10:00:00+00:00' }), A)).toBe('Alex deleted Sample: Stadium match')
    expect(remoteNotice(event(byAlex), { ...A, deleted_at: '2026-12-04T10:00:00Z' })).toBe('Alex added Sample: Stadium match')
    expect(remoteNotice(event(A), A)).toBe('Someone changed Sample: Stadium match')
  })
})
```

Run, all green:
```bash
npm run check     # 414 tests
```
Commit: `Phase 6: Supabase backend and sync`.

### 4. Screens and wiring
The loader becomes sample-only, and its callers change with it. New screens come before the calendar; `App` takes its data as a prop and, with a `live` session, saves every step through `RemoteSync`. `Root` picks the sample data, "Not connected yet" or the login. The e2e default-page test changes with it.

**`src/data/loadData.ts`** (diff). `loadData` becomes `loadSampleData`; the researched JSON is no longer imported.
```diff
@@ -1,16 +1,16 @@
-import liveEventRows from '../../data/events-2027.json'
-import liveTrainingRows from '../../data/trainings-2027.json'
 import sampleEventRows from '../../data/sample-events-2027.json'
 import sampleTrainingRows from '../../data/sample-trainings-2027.json'
 import { parseEvents, parseTrainings } from '../domain/schemas'
 import type { CalendarEvent, Training } from '../domain/types'
 
 /**
- * Where the poster's data comes from.
- * - live: the researched files data/events-2027.json and data/trainings-2027.json
- *   (Supabase replaces them in Phase 6).
- * - sample: the obviously fake files in data/sample-*.json. Used by the visual
- *   snapshot and for design previews; open the app with ?sample to see it.
+ * Where the calendar's data comes from.
+ * - live: the shared Supabase database, behind the team login (Phase 6;
+ *   src/data/remote.ts). The researched files in data/ are not bundled: they
+ *   would put the whole calendar in a public page. They are imported into the
+ *   database once, with the Dashboard's Import button.
+ * - sample: the obviously fake files in data/sample-*.json, edited in this tab
+ *   only. Used by the tests and the visual snapshot; open the app with ?sample.
  */
 export type DataSource = 'live' | 'sample'
 
@@ -44,9 +44,7 @@ export function dataSourceFromSearch(search: string): DataSource {
   return new URLSearchParams(search).has('sample') ? 'sample' : 'live'
 }
 
-/** Loads one data source through the zod parsers. */
-export function loadData(source: DataSource): LoadedData {
-  return source === 'sample'
-    ? buildLoadedData(sampleEventRows, sampleTrainingRows, true)
-    : buildLoadedData(liveEventRows, liveTrainingRows, false)
+/** The sample data, through the zod parsers. */
+export function loadSampleData(): LoadedData {
+  return buildLoadedData(sampleEventRows, sampleTrainingRows, true)
 }
```

**`src/data/loadData.test.ts`** (diff). Reads the researched files directly.
```diff
@@ -1,5 +1,7 @@
 import { describe, expect, it } from 'vitest'
-import { buildLoadedData, dataSourceFromSearch, loadData } from './loadData'
+import liveEventRows from '../../data/events-2027.json'
+import liveTrainingRows from '../../data/trainings-2027.json'
+import { buildLoadedData, dataSourceFromSearch, loadSampleData } from './loadData'
 
 const EVENT = {
   id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
@@ -24,7 +26,7 @@ const TRAINING = {
 }
 
 describe('loadData: sample', () => {
-  const data = loadData('sample')
+  const data = loadSampleData()
 
   it('loads the sample files with zero errors', () => {
     expect(data.errors).toEqual([])
@@ -40,10 +42,10 @@ describe('loadData: sample', () => {
   })
 })
 
-describe('loadData: live', () => {
-  const data = loadData('live')
+describe('the research files (imported into Supabase, Phase 6)', () => {
+  const data = buildLoadedData(liveEventRows, liveTrainingRows, false)
 
-  it('loads the live files with zero errors and marks them as not sample', () => {
+  it('load with zero errors and are marked as not sample', () => {
     expect(data.errors).toEqual([])
     expect(data.isSample).toBe(false)
   })
```

**`src/data/events2027.test.ts`** (diff). Reads the researched files directly.
```diff
@@ -1,7 +1,10 @@
 import { describe, expect, it } from 'vitest'
-import { loadData } from './loadData'
+import liveEventRows from '../../data/events-2027.json'
+import liveTrainingRows from '../../data/trainings-2027.json'
+import { buildLoadedData } from './loadData'
 
-const { events, errors } = loadData('live')
+// The research file is no longer bundled (Phase 6): it is imported into Supabase. Its checks stay.
+const { events, errors } = buildLoadedData(liveEventRows, liveTrainingRows, false)
 
 const IRISH_PUBLIC_HOLIDAYS: Array<[string, string]> = [
   ['2027-01-01', "New Year's Day"],
```

**`src/components/TrainingDrawer.test.tsx`** (diff). `loadSampleData`.
```diff
@@ -1,11 +1,11 @@
 import { fireEvent, render, screen, within } from '@testing-library/react'
 import { describe, expect, it, vi } from 'vitest'
-import { loadData } from '../data/loadData'
+import { loadSampleData } from '../data/loadData'
 import { draftFromTraining, newTrainingDraft } from '../domain/trainingForm'
 import type { Training } from '../domain/types'
 import { TrainingDrawer } from './TrainingDrawer'
 
-const { events, trainings } = loadData('sample')
+const { events, trainings } = loadSampleData()
 const BRIEFING = trainings.find((training) => training.title === 'Sample: Management briefing') as Training
 
 function renderDrawer(overrides: Partial<Parameters<typeof TrainingDrawer>[0]> = {}) {
```

**`src/domain/training.test.ts`** (diff). `loadSampleData`.
```diff
@@ -1,5 +1,5 @@
 import { describe, expect, it } from 'vitest'
-import { loadData } from '../data/loadData'
+import { loadSampleData } from '../data/loadData'
 import {
   clashOnDay,
   clashingTrainings,
@@ -117,7 +117,7 @@ describe('suggestQuietDays', () => {
   })
 
   it('suggests 10, 9 and 15 June for the sample briefing on the Arena concert day', () => {
-    const { events, trainings } = loadData('sample')
+    const { events, trainings } = loadSampleData()
     expect(suggestQuietDays(events, trainings, '2027-06-12').map((day) => day.date)).toEqual([
       '2027-06-10',
       '2027-06-09',
@@ -140,7 +140,7 @@ describe('hours', () => {
   })
 
   it('totals the sample sessions per department, without cancelled ones', () => {
-    const { trainings } = loadData('sample')
+    const { trainings } = loadSampleData()
     expect(departmentHours(trainings)).toEqual([
       { department: 'FOH', sessions: 2, hours: 3 },
       { department: 'BOH', sessions: 1, hours: 1.5 },
@@ -154,7 +154,7 @@ describe('hours', () => {
 
 describe('clashingTrainings', () => {
   it('finds the one sample clash: the briefing on the Arena concert day', () => {
-    const { events, trainings } = loadData('sample')
+    const { events, trainings } = loadSampleData()
     const clashes = trainingClashes(events, trainings)
     expect(clashingTrainings(trainings, clashes).map((training) => `${training.date} ${training.title}`)).toEqual([
       '2027-06-12 Sample: Management briefing',
```

**`src/views/Dashboard.test.tsx`** (diff). `loadSampleData`.
```diff
@@ -1,6 +1,6 @@
 import { fireEvent, render, screen, within } from '@testing-library/react'
 import { describe, expect, it, vi } from 'vitest'
-import { loadData } from '../data/loadData'
+import { loadSampleData } from '../data/loadData'
 import type { Gap } from '../domain/gaps'
 import type { CalendarEvent, Training } from '../domain/types'
 import { Dashboard } from './Dashboard'
@@ -123,7 +123,7 @@ describe('Dashboard', () => {
 })
 
 describe('Dashboard training', () => {
-  const { events, trainings } = loadData('sample')
+  const { events, trainings } = loadSampleData()
 
   it('totals training hours per department', () => {
     renderDashboard({ trainings })
@@ -132,7 +132,7 @@ describe('Dashboard training', () => {
   })
 
   it('lists the sessions on busy days', () => {
-    const { trainings: sample } = loadData('sample')
+    const { trainings: sample } = loadSampleData()
     const busy = sample.find((training) => training.title === 'Sample: Management briefing')
     renderDashboard({ events, trainings: sample, clashes: new Map(busy ? [[busy.id, 'peak' as const]] : []) })
     expect(
```

**`src/views/DayView.test.tsx`** (diff). `loadSampleData`.
```diff
@@ -1,11 +1,11 @@
 import { fireEvent, render, screen } from '@testing-library/react'
 import { describe, expect, it, vi } from 'vitest'
-import { loadData } from '../data/loadData'
+import { loadSampleData } from '../data/loadData'
 import { findGaps } from '../domain/gaps'
 import { trainingClashes } from '../domain/training'
 import { DayView } from './DayView'
 
-const data = loadData('sample')
+const data = loadSampleData()
 const CLASHES = trainingClashes(data.events, data.trainings)
 const GAPS = findGaps(data.events, 5)
 
```

**`src/views/TrainingView.test.tsx`** (diff). `loadSampleData`.
```diff
@@ -1,11 +1,11 @@
 import { fireEvent, render, screen, within } from '@testing-library/react'
 import { describe, expect, it, vi } from 'vitest'
-import { loadData } from '../data/loadData'
+import { loadSampleData } from '../data/loadData'
 import { trainingClashes } from '../domain/training'
 import type { Department } from '../domain/types'
 import { TrainingView } from './TrainingView'
 
-const data = loadData('sample')
+const data = loadSampleData()
 const BRIEFING = data.trainings.find((training) => training.title === 'Sample: Management briefing')
 if (!BRIEFING) throw new Error('sample data has no Management briefing')
 const CLASHES = trainingClashes(data.events, data.trainings)
```

**`src/views/YearPoster.test.tsx`** (diff). `loadSampleData`.
```diff
@@ -1,6 +1,6 @@
 import { fireEvent, render, screen } from '@testing-library/react'
 import { describe, expect, it, vi } from 'vitest'
-import { loadData } from '../data/loadData'
+import { loadSampleData } from '../data/loadData'
 import { trainingClashes } from '../domain/training'
 import { YearPoster } from './YearPoster'
 
@@ -19,7 +19,7 @@ const MONTH_NAMES = [
   'December',
 ]
 
-const data = loadData('sample')
+const data = loadSampleData()
 
 describe('YearPoster', () => {
   it('renders 12 month regions named "January 2027" to "December 2027"', () => {
```

**`src/components/GateScreen.tsx`** (full file, new). The frame of every screen before the calendar.
```tsx
import type { ReactNode } from 'react'

interface GateScreenProps {
  /** The step's heading, under the brand. */
  heading: string
  children: ReactNode
}

/**
 * The screens before the calendar (Phase 6): not connected, log in, "Who's
 * here?" and loading. Brand on top, one step below it.
 */
export function GateScreen({ heading, children }: GateScreenProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-page p-4">
      <div className="flex w-full max-w-md flex-col gap-5 border border-line bg-panel p-6 text-bone">
        <div className="flex items-center gap-4">
          <img src="/brand/hrc-dublin-logo.svg" alt="Hard Rock Cafe Dublin" className="h-16 w-auto" />
          <div>
            <h1 className="font-display text-2xl uppercase leading-none tracking-widest text-gold">2027 Business Calendar</h1>
            <p className="mt-1 text-sm text-bone/70">Hard Rock Cafe Dublin · Temple Bar</p>
          </div>
        </div>
        <h2 className="font-display text-lg uppercase tracking-widest text-gold">{heading}</h2>
        {children}
      </div>
    </main>
  )
}
```

**`src/components/NotConnected.tsx`** (full file, new). "Not connected yet", with a link to the sample data.
```tsx
import { GateScreen } from './GateScreen'

/** The default page of a copy with no Supabase settings in .env.local. The sample data still works. */
export function NotConnected() {
  return (
    <GateScreen heading="Not connected yet">
      <p className="text-sm">
        This copy of the calendar has no Supabase settings, so it can't open the team's shared calendar.
      </p>
      <p className="text-sm text-bone/70">
        To set it up, follow <code>docs/supabase-setup.md</code>. To look around first, open the sample data.
      </p>
      <a
        href="?sample"
        className="self-start bg-gold px-3 py-1 font-display text-sm uppercase tracking-widest text-ink focus-visible:outline-2 focus-visible:outline-gold"
      >
        Open the sample data
      </a>
    </GateScreen>
  )
}
```

**`src/components/LoginForm.tsx`** (full file, new). The team password.
```tsx
import { useState, type FormEvent } from 'react'
import type { SignInResult } from '../data/remote'
import { FormField } from './FormField'
import { INPUT, PRIMARY_BUTTON } from './formStyles'

interface LoginFormProps {
  onSignIn: (password: string) => Promise<SignInResult>
}

/** The shared team password (Phase 6). The team login's email comes from the settings, so only the password is asked. */
export function LoginForm({ onSignIn }: LoginFormProps) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (password === '') {
      setError('Type the team password.')
      return
    }
    setBusy(true)
    setError('')
    const result = await onSignIn(password)
    // On success the next step replaces this form.
    if (!result.ok) {
      setError(result.message)
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
      <FormField id="team-password" label="Team password">
        <input
          id="team-password"
          type="password"
          autoComplete="current-password"
          value={password}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'team-password-error' : undefined}
          onChange={(event) => setPassword(event.target.value)}
          className={INPUT}
        />
      </FormField>
      {error && (
        <p id="team-password-error" role="alert" className="text-sm text-alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`self-start disabled:opacity-60 ${PRIMARY_BUTTON}`}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  )
}
```

**`src/components/WhoPicker.tsx`** (full file, new). "Who's here?": pick a name or add one.
```tsx
import { useEffect, useState, type FormEvent } from 'react'
import type { LiveBackend } from '../data/remote'
import { NAME_MAX, cleanName } from '../data/who'
import { FormField } from './FormField'
import { BUTTON, INPUT, PRIMARY_BUTTON } from './formStyles'

interface WhoPickerProps {
  backend: Pick<LiveBackend, 'staffNames' | 'addStaffName'>
  onPick: (name: string) => void
}

/**
 * "Who's here?" (Phase 6): pick your name from the team's list, or add it. Every
 * save is stamped with it in the audit log. Names are self-reported, so this is
 * an honesty log, not accounts. The screen around it gives the heading.
 */
export function WhoPicker({ backend, onPick }: WhoPickerProps) {
  const [names, setNames] = useState<string[] | 'loading' | 'failed'>('loading')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let current = true
    backend.staffNames().then(
      (list) => current && setNames(list),
      () => current && setNames('failed'),
    )
    return () => {
      current = false
    }
  }, [backend])

  const add = async (event: FormEvent) => {
    event.preventDefault()
    const name = cleanName(draft)
    if (!name) {
      setError(`Type your name: 1 to ${NAME_MAX} characters.`)
      return
    }
    setBusy(true)
    setError('')
    try {
      onPick(await backend.addStaffName(name))
    } catch (caught) {
      setError(`Couldn't add the name: ${caught instanceof Error ? caught.message : 'no connection'}`)
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">Pick your name. Every change you make is saved with it, so the team can see who did what.</p>
      {names === 'loading' && <p className="text-sm text-bone/70">Loading names…</p>}
      {names === 'failed' && (
        <p role="alert" className="text-sm text-alert">
          Couldn't load the names. You can still add yours below.
        </p>
      )}
      {Array.isArray(names) && names.length > 0 && (
        <ul aria-label="Names" className="flex flex-wrap gap-2">
          {names.map((name) => (
            <li key={name}>
              <button type="button" onClick={() => onPick(name)} className={BUTTON}>
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={(event) => void add(event)} className="flex flex-col gap-2">
        <FormField id="who-new-name" label="Not on the list? Add your name">
          <input
            id="who-new-name"
            value={draft}
            maxLength={NAME_MAX}
            autoComplete="name"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'who-new-name-error' : undefined}
            onChange={(event) => setDraft(event.target.value)}
            className={INPUT}
          />
        </FormField>
        {error && (
          <p id="who-new-name-error" role="alert" className="text-sm text-alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`self-start disabled:opacity-60 ${PRIMARY_BUTTON}`}>
          Add my name
        </button>
      </form>
    </div>
  )
}
```

**`src/components/AccountBar.tsx`** (full file, new). Save status, the name, "Who's here?" and Log out, in the app bar.
```tsx
import type { SyncStatus } from '../data/remoteSync'
import { BUTTON } from './formStyles'

interface AccountBarProps {
  who: string
  status: SyncStatus
  /** null while live updates first connect; false when they dropped. */
  liveUpdates: boolean | null
  onChangeName: () => void
  onLogOut: () => void
}

const STATUS_TEXT: Record<SyncStatus, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  offline: 'Not connected',
}

/** In the app bar of the shared calendar (Phase 6): who is editing, whether it is saved, and the way out. */
export function AccountBar({ who, status, liveUpdates, onChangeName, onLogOut }: AccountBarProps) {
  return (
    <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
      <p aria-live="polite" className="text-bone/70">
        {STATUS_TEXT[status]}
        {liveUpdates === false && ' · Live updates paused'}
      </p>
      <p className="text-bone">{who}</p>
      <button type="button" onClick={onChangeName} className={BUTTON}>
        Who's here?
      </button>
      <button type="button" onClick={onLogOut} className={BUTTON}>
        Log out
      </button>
    </div>
  )
}
```

**`src/components/OfflineDialog.tsx`** (full file, new). "Can't reach the calendar", with Try again.
```tsx
import { useEffect, useRef, useState } from 'react'
import { PRIMARY_BUTTON } from './formStyles'

interface OfflineDialogProps {
  /** Reads every row again. The dialog goes away when that works. */
  onRetry: () => Promise<void>
}

/**
 * Shown when a save failed and the rows couldn't be reloaded (Phase 6). It is
 * modal, so nothing more is edited until the calendar is back in step.
 */
export function OfflineDialog({ onRetry }: OfflineDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const retry = async () => {
    setBusy(true)
    await onRetry()
    setBusy(false)
  }

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby="offline-heading"
      aria-describedby="offline-text"
      // Esc doesn't close it: the way out is a reload that works.
      onCancel={(event) => event.preventDefault()}
      className="m-auto max-w-sm border border-alert bg-panel p-6 text-bone backdrop:bg-ink/70"
    >
      <h2 id="offline-heading" className="mb-2 font-display text-xl uppercase tracking-widest text-alert">
        Can't reach the calendar
      </h2>
      <p id="offline-text" className="mb-4 text-sm">
        Your last change may not be saved. Check the connection, then try again.
      </p>
      <button type="button" disabled={busy} onClick={() => void retry()} className={`disabled:opacity-60 ${PRIMARY_BUTTON}`}>
        {busy ? 'Trying…' : 'Try again'}
      </button>
    </dialog>
  )
}
```

**`src/components/BackupPanel.tsx`** (full file, new). Export backup and Import backup, on the Dashboard.
```tsx
import { useRef, useState } from 'react'
import { newId, nowIso, todayIso } from '../data/clock'
import { backupFileName, backupJson, planSummary, readImport, type ImportPlan } from '../domain/backup'
import type { CalendarEvent, Training } from '../domain/types'
import { BUTTON, PRIMARY_BUTTON } from './formStyles'

interface BackupPanelProps {
  /** Every row the app holds, deleted ones too. */
  events: readonly CalendarEvent[]
  trainings: readonly Training[]
  /** False while saves are under way: an import waits for them. */
  canImport: boolean
  /** Writes the plan's rows. Throws when it fails. */
  onImport: (plan: ImportPlan) => Promise<void>
}

const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'

/**
 * On the Dashboard (Phase 6). Export downloads every row as one JSON file.
 * Import reads a backup, or a research file such as data/events-2027.json,
 * shows what it would change, and writes it only after a second click.
 */
export function BackupPanel({ events, trainings, canImport, onImport }: BackupPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  // The file input gets a new key after each choice, so picking the same file again still fires.
  const [fileKey, setFileKey] = useState(() => newId())
  const [plan, setPlan] = useState<ImportPlan | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const exportBackup = () => {
    const blob = new Blob([backupJson(events, trainings, nowIso())], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = backupFileName(todayIso())
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage(`Exported ${events.length} events and ${trainings.length} training sessions.`)
  }

  const choose = async (file: File | undefined) => {
    setFileKey(newId())
    if (!file) return
    const result = readImport(await file.text(), { events, trainings })
    setPlan(result.ok ? result.plan : null)
    setMessage(result.ok ? '' : result.message)
  }

  const runImport = async () => {
    if (!plan) return
    setBusy(true)
    try {
      await onImport(plan)
      setMessage(`Imported ${plan.added} new and ${plan.changed} changed rows.`)
      setPlan(null)
    } catch (caught) {
      setMessage(`Import failed: ${caught instanceof Error ? caught.message : 'no connection'}. Nothing was lost.`)
    }
    setBusy(false)
  }

  const rowsToWrite = plan ? plan.events.length + plan.trainings.length : 0

  return (
    <section aria-labelledby="backup-heading" className="mt-8 flex flex-col gap-3 print:hidden">
      <h2 id="backup-heading" className={SECTION_HEADING}>
        Backup
      </h2>
      <p className="text-sm text-bone/70">
        Export saves every event and training session, deleted ones too, as one file. Import adds or replaces the rows
        in a backup or a research file. It never deletes anything.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={exportBackup} className={BUTTON}>
          Export backup
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className={BUTTON}>
          Import backup
        </button>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          aria-label="Backup file"
          hidden
          onChange={(event) => void choose(event.target.files?.[0])}
        />
      </div>
      {plan && (
        <div className="flex flex-col gap-2 border border-line bg-panel p-3 text-sm">
          <p>{`This file: ${planSummary(plan)}.`}</p>
          {plan.errors.length > 0 && (
            <details>
              <summary className="cursor-pointer text-gold">Skipped rows</summary>
              <ul className="mt-2 list-disc pl-5">
                {plan.errors.map((error) => (
                  <li key={`${error.source}-${error.index}`}>{`${error.source} row ${error.index}: ${error.message}`}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !canImport || rowsToWrite === 0}
              onClick={() => void runImport()}
              className={`disabled:opacity-60 ${PRIMARY_BUTTON}`}
            >
              {`Import ${rowsToWrite} ${rowsToWrite === 1 ? 'row' : 'rows'}`}
            </button>
            <button type="button" disabled={busy} onClick={() => setPlan(null)} className={BUTTON}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <p aria-live="polite" className="text-sm text-gold">
        {message}
      </p>
    </section>
  )
}
```

**`src/components/BackupPanel.test.tsx`** (full file, new). Tests.
```tsx
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadSampleData } from '../data/loadData'
import { BackupPanel } from './BackupPanel'

const { events, trainings } = loadSampleData()
const first = events[0]!

function renderPanel(canImport = true) {
  const onImport = vi.fn(async () => undefined)
  render(<BackupPanel events={events} trainings={trainings} canImport={canImport} onImport={onImport} />)
  return { onImport }
}

const choose = (text: string) =>
  fireEvent.change(screen.getByLabelText('Backup file'), {
    target: { files: [new File([text], 'backup.json', { type: 'application/json' })] },
  })

describe('BackupPanel', () => {
  afterEach(() => vi.restoreAllMocks())

  it('exports every row as one dated JSON file', async () => {
    const createObjectURL = vi.fn((blob: Blob) => (void blob, 'blob:backup'))
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Export backup' }))
    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toMatch(/^hrc-dublin-2027-backup-\d{4}-\d{2}-\d{2}\.json$/)
    const backup = JSON.parse(await createObjectURL.mock.calls[0]![0].text())
    expect(backup).toMatchObject({ app: 'hrc-dublin-2027-calendar', format: 1, events, trainings })
    expect(screen.getByText(`Exported ${events.length} events and ${trainings.length} training sessions.`)).toBeInTheDocument()
  })

  it('shows what a file would change, and imports only on the second click', async () => {
    const { onImport } = renderPanel()
    const newEvent = { ...first, id: '0b9f5f43-8d47-4c1e-9a43-5d0f7b1c2e3a', title: 'Sample: New gig' }
    choose(JSON.stringify([{ ...first, impact: 'low' }, newEvent, events[1], { title: 'no dates' }]))
    expect(await screen.findByText('This file: 1 new, 1 changed, 1 unchanged · 1 row skipped.')).toBeInTheDocument()
    expect(onImport).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Import 2 rows' }))
    expect(await screen.findByText('Imported 1 new and 1 changed rows.')).toBeInTheDocument()
    expect(onImport).toHaveBeenCalledWith(expect.objectContaining({ events: [{ ...first, impact: 'low' }, newEvent] }))
  })

  it('says when a file is not a backup, and waits for saves before importing', async () => {
    renderPanel(false)
    choose('not json')
    expect(await screen.findByText('This file is not JSON.')).toBeInTheDocument()
    choose(JSON.stringify([{ ...first, impact: 'low' }]))
    expect(await screen.findByRole('button', { name: 'Import 1 row' })).toBeDisabled()
  })
})
```

**`src/components/RecentChanges.tsx`** (full file, new). The newest 30 audit entries, on the Dashboard of the shared calendar.
```tsx
import { useEffect, useState } from 'react'
import type { LiveBackend } from '../data/remote'
import { describeAudit, formatAuditTime, type AuditEntry } from '../domain/audit'
import { BUTTON } from './formStyles'

interface RecentChangesProps {
  backend: Pick<LiveBackend, 'recentChanges'>
}

type Loaded = { entries: AuditEntry[]; skipped: number } | 'loading' | 'failed'

const LIMIT = 30
const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'

/** The newest entries of the audit log (Phase 6), on the Dashboard of the shared calendar. */
export function RecentChanges({ backend }: RecentChangesProps) {
  const [loaded, setLoaded] = useState<Loaded>('loading')
  // Bumped by Refresh; the effect reads the log again.
  const [round, setRound] = useState(0)

  useEffect(() => {
    let current = true
    backend.recentChanges(LIMIT).then(
      (result) => current && setLoaded(result),
      () => current && setLoaded('failed'),
    )
    return () => {
      current = false
    }
  }, [backend, round])

  const refresh = () => {
    setLoaded('loading')
    setRound((value) => value + 1)
  }

  return (
    <section aria-labelledby="changes-heading" className="mt-8 flex flex-col gap-3 print:hidden">
      <div className="flex items-center gap-3">
        <h2 id="changes-heading" className={SECTION_HEADING}>
          Recent changes
        </h2>
        <button type="button" onClick={refresh} className={BUTTON}>
          Refresh
        </button>
      </div>
      {loaded === 'loading' && <p className="text-sm text-bone/70">Loading…</p>}
      {loaded === 'failed' && (
        <p role="alert" className="text-sm text-alert">
          Couldn't load the changes.
        </p>
      )}
      {typeof loaded === 'object' && (
        <>
          {loaded.entries.length === 0 ? (
            <p className="text-sm text-bone/70">No changes yet.</p>
          ) : (
            <ol className="flex flex-col gap-1 text-sm">
              {loaded.entries.map((entry) => (
                <li key={entry.id}>
                  <span className="text-bone/70">{formatAuditTime(entry.at)}</span>
                  {' · '}
                  <span className="text-gold">{entry.who}</span>
                  {' · '}
                  {describeAudit(entry)}
                </li>
              ))}
            </ol>
          )}
          {loaded.skipped > 0 && (
            <p className="text-xs text-bone/60">{`${loaded.skipped} entries couldn't be read and are left out.`}</p>
          )}
        </>
      )}
    </section>
  )
}
```

**`src/components/AppBar.tsx`** (diff). An `account` slot.
```diff
@@ -7,6 +7,8 @@ interface AppBarProps {
   isSample: boolean
   /** Shown at the right end of the bar (the print controls). */
   children?: ReactNode
+  /** The shared calendar's account bar (Phase 6), after the print controls. */
+  account?: ReactNode
 }
 
 const VIEW_BUTTONS: { view: View; label: string }[] = [
@@ -22,7 +24,7 @@ const VIEW_BUTTONS: { view: View; label: string }[] = [
  * Top bar: the brand, the view switcher and the sample tag. The poster header
  * owns the page's only h1 and logo, so the brand here is a paragraph.
  */
-export function AppBar({ view, onViewChange, isSample, children }: AppBarProps) {
+export function AppBar({ view, onViewChange, isSample, children, account }: AppBarProps) {
   return (
     <header className="mb-4 flex flex-wrap items-center gap-4 print:hidden">
       <p className="font-display text-xl uppercase tracking-widest text-gold">HRC Dublin 2027</p>
@@ -51,6 +53,7 @@ export function AppBar({ view, onViewChange, isSample, children }: AppBarProps)
         <span className="border border-gold px-2 py-0.5 text-xs uppercase tracking-widest text-gold">Sample data</span>
       )}
       {children}
+      {account}
     </header>
   )
 }
```

**`src/components/EditBar.tsx`** (diff). The hint says where edits go.
```diff
@@ -13,10 +13,12 @@ interface EditBarProps {
   onAddFuture: () => void
   /** The last thing that happened, read out politely. */
   notice: string
+  /** True on the shared calendar, where every change is saved as it is made (Phase 6). */
+  isLive?: boolean
 }
 
 /** Add, the Future event chip, Undo and Redo, and the status line. */
-export function EditBar({ canUndo, canRedo, onUndo, onRedo, onAddEvent, onAddFuture, notice }: EditBarProps) {
+export function EditBar({ canUndo, canRedo, onUndo, onRedo, onAddEvent, onAddFuture, notice, isLive = false }: EditBarProps) {
   return (
     <div className="mb-4 flex flex-col gap-2 print:hidden">
       <div className="flex flex-wrap items-center gap-2">
@@ -41,8 +43,9 @@ export function EditBar({ canUndo, canRedo, onUndo, onRedo, onAddEvent, onAddFut
         </p>
       </div>
       <p className="text-xs text-bone/60">
-        Drag events to move them. Edits stay in this browser tab until the shared database arrives; reloading the
-        page discards them.
+        {isLive
+          ? 'Drag events to move them. Every change is saved for the whole team as you make it.'
+          : 'Drag events to move them. This is sample data: edits stay in this browser tab, and reloading the page discards them.'}
       </p>
     </div>
   )
```

**`src/App.tsx`** (diff). `data` and `live` props; saving, remote changes, import, the account bar and the offline dialog.
```diff
@@ -1,23 +1,31 @@
-import { useEffect, useMemo, useReducer, useState } from 'react'
+import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
 import { flushSync } from 'react-dom'
+import { AccountBar } from './components/AccountBar'
 import { AppBar } from './components/AppBar'
+import { BackupPanel } from './components/BackupPanel'
 import { CalendarDnd } from './components/CalendarDnd'
 import { DataWarnings } from './components/DataWarnings'
 import { EditBar } from './components/EditBar'
 import { EventDrawer } from './components/EventDrawer'
 import { FilterBar } from './components/FilterBar'
+import { OfflineDialog } from './components/OfflineDialog'
 import { PrintControls } from './components/PrintControls'
 import { PrintHeader } from './components/PrintHeader'
+import { RecentChanges } from './components/RecentChanges'
 import { TrainingDrawer } from './components/TrainingDrawer'
 import { historyShortcut, isTextField } from './components/shortcuts'
 import { newId, nowIso, todayIso } from './data/clock'
-import { dataSourceFromSearch, loadData } from './data/loadData'
+import type { EntityRow } from './data/dbRows'
+import type { LoadedData } from './data/loadData'
+import type { LiveBackend } from './data/remote'
+import { RemoteSync, remoteNotice, savedRow, type SyncStatus } from './data/remoteSync'
+import { mergeRows, type ImportPlan } from './domain/backup'
 import { isInYear } from './domain/calendar'
 import { addEventChange, deleteEventChange, editEventChange, grabbedDay, moveEvent } from './domain/eventEdits'
 import { draftFromEvent, newEventDraft, sameEventFields, type EventDraft, type NewEventKind } from './domain/eventForm'
 import { isFiltering, filterEvents, type EventFilters } from './domain/filters'
 import { findGaps, quietWeekends } from './domain/gaps'
-import { editorReducer, hasEdits, initEditor, liveRows, type Change } from './domain/history'
+import { editorReducer, hasEdits, initEditor, liveRows, sameContent, type Change, type EditorState } from './domain/history'
 import { IMPACT_LABEL } from './domain/labels'
 import { trainingClash, trainingClashes } from './domain/training'
 import { addTrainingChange, deleteTrainingChange, editTrainingChange, moveTraining } from './domain/trainingEdits'
@@ -56,12 +64,29 @@ type DrawerState = { mode: 'edit'; event: CalendarEvent } | { mode: 'new'; id: s
 /** The training drawer: an existing session, or a blank (or duplicated) form with the id the new session will get. */
 type TrainingDrawerState = { mode: 'edit'; training: Training } | { mode: 'new'; id: string; draft: TrainingDraft }
 
-function App() {
-  // Loaded inside the component, so the ErrorBoundary also covers the loader.
-  const data = useMemo(() => loadData(dataSourceFromSearch(window.location.search)), [])
+/** The shared calendar's side of the app (Phase 6). Without it, edits stay in this tab (the sample data). */
+export interface LiveSession {
+  backend: LiveBackend
+  /** The name every save is stamped with ("Who's here?"). */
+  who: string
+  /** The server's version of each loaded row, by id. */
+  versions: ReadonlyMap<string, number>
+  onChangeName: () => void
+  onLogOut: () => void
+}
+
+interface AppProps {
+  /** The rows to start from: the sample files, or the shared database's rows. */
+  data: LoadedData
+  live?: LiveSession
+}
+
+function App({ data, live }: AppProps) {
   const [state, setState] = useState<ViewState>(() => parseViewState(window.location.search))
-  // Every edit goes through the history, so it can be undone. Local only until Phase 6.
+  // Every edit goes through the history, so it can be undone. On the shared calendar each step is also saved.
   const [editor, dispatch] = useReducer(editorReducer, data, (loaded) => initEditor(loaded.events, loaded.trainings))
+  // Rows the schemas refused: from the first load, and again after each reload or catch-up.
+  const [errors, setErrors] = useState(data.errors)
   const [drawer, setDrawer] = useState<DrawerState | null>(null)
   const [trainingDrawer, setTrainingDrawer] = useState<TrainingDrawerState | null>(null)
   const [notice, setNotice] = useState('')
@@ -84,6 +109,52 @@ function App() {
     window.history.replaceState(null, '', pathname + (search ? `?${search}` : '') + hash)
   }, [state, data.isSample])
 
+  // The shared calendar: saves go through one RemoteSync per session, and other people's saves come in through it.
+  const syncRef = useRef<RemoteSync | null>(null)
+  const [syncStatus, setSyncStatus] = useState<SyncStatus>('saved')
+  const [liveUpdates, setLiveUpdates] = useState<boolean | null>(null)
+  // Read by RemoteSync's callbacks, which outlive a render.
+  const editorRef = useRef<EditorState>(editor)
+  const whoRef = useRef(live?.who ?? '')
+  useEffect(() => {
+    editorRef.current = editor
+    whoRef.current = live?.who ?? ''
+  })
+  const backend = live?.backend
+  const versions = live?.versions
+  useEffect(() => {
+    if (!backend || !versions) return
+    const sync = new RemoteSync(
+      backend,
+      {
+        onReset: (rows) => {
+          dispatch({ type: 'reset', events: rows.events, trainings: rows.trainings })
+          setErrors(rows.errors)
+        },
+        onRemote: (target, quiet) => {
+          const current = editorRef.current
+          const rows: readonly (CalendarEvent | Training)[] = target.entity === 'event' ? current.events : current.trainings
+          const local = rows.find((row) => row.id === target.row.id)
+          if (!quiet && !(local && sameContent(local, target.row))) setNotice(remoteNotice(target, local))
+          dispatch({ type: 'remote', ...target })
+        },
+        onStatus: setSyncStatus,
+        onLive: setLiveUpdates,
+        onFailure: setNotice,
+        onErrors: setErrors,
+      },
+      versions,
+      () => whoRef.current,
+    )
+    syncRef.current = sync
+    sync.start()
+    return () => {
+      sync.stop()
+      syncRef.current = null
+    }
+  }, [backend, versions])
+  const save = (target: EntityRow) => syncRef.current?.save(target)
+
   const events = useMemo(() => liveRows(editor.events), [editor.events])
   const trainings = useMemo(() => liveRows(editor.trainings), [editor.trainings])
   // Clashes use every live event, so a filter never hides one.
@@ -99,18 +170,21 @@ function App() {
   const commit = (change: Change, notice = change.label) => {
     dispatch({ type: 'commit', change })
     setNotice(notice)
+    save(savedRow(change, 'after', nowIso()))
   }
   const undo = () => {
     const change = editor.past.at(-1)
     if (!change) return
     dispatch({ type: 'undo' })
     setNotice(`Undone: ${change.label}`)
+    save(savedRow(change, 'before', nowIso()))
   }
   const redo = () => {
     const change = editor.future[0]
     if (!change) return
     dispatch({ type: 'redo' })
     setNotice(`Redone: ${change.label}`)
+    save(savedRow(change, 'after', nowIso()))
   }
 
   // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z, except in text fields and while the drawer is open.
@@ -127,8 +201,9 @@ function App() {
     return () => window.removeEventListener('keydown', onKeyDown)
   })
 
-  // Edits live only in this tab until Phase 6, so ask before the page is left with edits in it.
-  const unsaved = hasEdits(editor)
+  // Ask before the page is left with edits that would be lost: sample edits live only in this tab, and on the
+  // shared calendar a save may still be under way.
+  const unsaved = live ? syncStatus !== 'saved' : hasEdits(editor)
   useEffect(() => {
     if (!unsaved) return
     const warn = (event: BeforeUnloadEvent) => event.preventDefault()
@@ -199,6 +274,21 @@ function App() {
     commit(deleteEventChange(drawer.event, nowIso()))
     setDrawer(null)
   }
+  // Import (Dashboard): on the shared calendar the rows are written, then every row is read again; the sample data
+  // takes them in this tab. Either way the undo history starts over.
+  const handleImport = async (plan: ImportPlan) => {
+    if (syncRef.current) {
+      await syncRef.current.importRows(plan.events, plan.trainings)
+    } else {
+      dispatch({
+        type: 'reset',
+        events: mergeRows(editor.events, plan.events),
+        trainings: mergeRows(editor.trainings, plan.trainings),
+      })
+    }
+    const count = plan.events.length + plan.trainings.length
+    setNotice(`Imported ${count} ${count === 1 ? 'row' : 'rows'}. Undo starts again from here.`)
+  }
 
   const setView = (view: View) => setState((current) => switchView(current, view))
   const setFilters = (filters: EventFilters) => setState((current) => ({ ...current, filters }))
@@ -210,7 +300,24 @@ function App() {
     <main className="min-h-dvh bg-page p-4 print:min-h-0 print:p-0">
       {/* The paper for the current view. A print is what the screen shows. */}
       <style>{pageCss(page)}</style>
-      <AppBar view={state.view} onViewChange={setView} isSample={data.isSample}>
+      <AppBar
+        view={state.view}
+        onViewChange={setView}
+        isSample={data.isSample}
+        account={
+          live && (
+            <AccountBar
+              who={live.who}
+              status={syncStatus}
+              liveUpdates={liveUpdates}
+              onChangeName={live.onChangeName}
+              onLogOut={() =>
+                syncStatus === 'saved' ? live.onLogOut() : setNotice('Still saving. Log out once every change is saved.')
+              }
+            />
+          )
+        }
+      >
         {isPrintable(state.view) && (
           <PrintControls
             setup={page}
@@ -221,7 +328,7 @@ function App() {
         )}
       </AppBar>
       <PrintHeader title={printTitle(state)} scope={printScope(state, printDate)} />
-      <DataWarnings errors={data.errors} />
+      <DataWarnings errors={errors} />
       {/* The Training view always shows every session and is busy from every event, so it has no switches. */}
       {state.view !== 'training' && (
         <FilterBar filters={state.filters} onChange={setFilters} shownCount={shown.length} totalCount={events.length} />
@@ -242,6 +349,7 @@ function App() {
           onAddEvent={() => openNew(contextDate(state), 'event')}
           onAddFuture={() => openNew(contextDate(state), 'future')}
           notice={notice}
+          isLive={live !== undefined}
         />
 
         {state.view === 'year' && (
@@ -323,6 +431,15 @@ function App() {
             onOpenTraining={openTraining}
           />
         )}
+        {state.view === 'dashboard' && (
+          <BackupPanel
+            events={editor.events}
+            trainings={editor.trainings}
+            canImport={syncStatus === 'saved'}
+            onImport={handleImport}
+          />
+        )}
+        {state.view === 'dashboard' && live && <RecentChanges backend={live.backend} />}
       </CalendarDnd>
 
       {drawer && (
@@ -350,6 +467,7 @@ function App() {
           onClose={() => setTrainingDrawer(null)}
         />
       )}
+      {live && syncStatus === 'offline' && <OfflineDialog onRetry={() => syncRef.current?.reload() ?? Promise.resolve()} />}
     </main>
   )
 }
```

**`src/App.test.tsx`** (diff). Renders App with the sample data.
```diff
@@ -1,6 +1,7 @@
 import { act, fireEvent, render, screen, within } from '@testing-library/react'
 import { beforeEach, describe, expect, it, vi } from 'vitest'
 import App from './App'
+import { loadSampleData } from './data/loadData'
 
 describe('App', () => {
   beforeEach(() => {
@@ -9,25 +10,25 @@ describe('App', () => {
   })
 
   it('shows the poster by default', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     expect(screen.getByTestId('year-poster')).toBeInTheDocument()
   })
 
   it('switches to the month view and writes it to the URL', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: /^Month$/  }))
     expect(screen.getByRole('heading', { level: 1, name: 'January 2027' })).toBeInTheDocument()
     expect(window.location.search).toBe('?sample&view=month')
   })
 
   it('switches to the dashboard', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: /^Dashboard$/ }))
     expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
   })
 
   it('narrows the count when a search is typed', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     expect(screen.getByText('Showing 25 of 25 events')).toBeInTheDocument()
     fireEvent.change(screen.getByRole('searchbox', { name: 'Search events' }), { target: { value: 'cruise' } })
     expect(screen.getByText('Showing 1 of 25 events')).toBeInTheDocument()
@@ -38,7 +39,7 @@ describe('App editing', () => {
   beforeEach(() => window.history.replaceState(null, '', '/?sample&view=month&month=6'))
 
   it('edits, undoes and redoes an event from the Month view', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     const chips = screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })
     expect(chips).toHaveLength(3)
     fireEvent.click(chips[0]!)
@@ -58,7 +59,7 @@ describe('App editing', () => {
   })
 
   it('adds no undo step when Save changes nothing (R5)', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!)
     fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit event' })).getByRole('button', { name: 'Save' }))
     expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
@@ -67,7 +68,7 @@ describe('App editing', () => {
   })
 
   it('deletes an event and brings it back with Ctrl+Z', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!)
     fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
     expect(screen.queryByRole('button', { name: /^Sample: Arena concert/ })).not.toBeInTheDocument()
@@ -77,7 +78,7 @@ describe('App editing', () => {
   })
 
   it('adds a future event and shows errors until the form is valid', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: 'Add future event' }))
     const dialog = screen.getByRole('dialog', { name: 'New event' })
     expect(within(dialog).getByLabelText('Start date')).toHaveValue('2027-06-01')
@@ -92,7 +93,7 @@ describe('App editing', () => {
   })
 
   it('asks for a source when an outside event is confirmed', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: 'Add event' }))
     const dialog = screen.getByRole('dialog', { name: 'New event' })
     fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: New gig' } })
@@ -111,7 +112,7 @@ describe('App training', () => {
   })
 
   it('moves a session to a quieter day from its drawer, and undoes it', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(
       screen.getByRole('button', { name: 'Sample: Management briefing, Management, 09:00 to 10:00, 12 June, clash: Peak day' }),
     )
@@ -130,7 +131,7 @@ describe('App training', () => {
   })
 
   it('adds no undo step when a session is saved unchanged (R5)', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Management briefing, Saturday 12 June' }))
     fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit training' })).getByRole('button', { name: 'Save' }))
     expect(screen.getByText('No changes to Sample: Management briefing')).toBeInTheDocument()
@@ -138,7 +139,7 @@ describe('App training', () => {
   })
 
   it('adds a session on the first of the month', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: 'Add training' }))
     const dialog = screen.getByRole('dialog', { name: 'New training' })
     fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Refresher' } })
@@ -149,7 +150,7 @@ describe('App training', () => {
   })
 
   it('duplicates a session as a planned copy', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: 'Duplicate Sample: Management briefing, Saturday 12 June' }))
     const dialog = screen.getByRole('dialog', { name: 'New training' })
     expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Sample: Management briefing')
@@ -161,14 +162,14 @@ describe('App switches, Day view and printing', () => {
   beforeEach(() => window.history.replaceState(null, '', '/?sample&view=month&month=6'))
 
   it('hides a category with its switch and writes it to the URL', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('switch', { name: 'Concert' }))
     expect(screen.queryByRole('button', { name: /^Sample: Arena concert/ })).not.toBeInTheDocument()
     expect(window.location.search).toContain('hide=concert')
   })
 
   it('hides training in the calendar views, but never in the Training view', () => {
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     const briefing = /^Sample: Management briefing, Management/
     expect(screen.getByRole('button', { name: briefing })).toBeInTheDocument()
     fireEvent.click(screen.getByRole('switch', { name: 'Training' }))
@@ -181,7 +182,7 @@ describe('App switches, Day view and printing', () => {
 
   it('opens the Day view from a day heading in the Week view', () => {
     window.history.replaceState(null, '', '/?sample&view=week&week=2027-06-07')
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: 'Sat 12 Jun' }))
     expect(screen.getByRole('heading', { level: 1, name: 'Saturday 12 June 2027' })).toBeInTheDocument()
     expect(window.location.search).toContain('view=day')
@@ -190,14 +191,14 @@ describe('App switches, Day view and printing', () => {
 
   it('adds an event on the day the Day view shows, from the edit bar', () => {
     window.history.replaceState(null, '', '/?sample&view=day&day=2027-06-12')
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     fireEvent.click(screen.getByRole('button', { name: 'Add event' }))
     expect(screen.getByLabelText('Start date')).toHaveValue('2027-06-12')
   })
 
   it('prints with the browser, on the paper the view needs', () => {
     const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     expect(screen.getByText('A4 landscape')).toBeInTheDocument()
     fireEvent.click(screen.getByRole('button', { name: 'Print' }))
     expect(print).toHaveBeenCalledOnce()
@@ -206,20 +207,20 @@ describe('App switches, Day view and printing', () => {
 
   it('lets the Year view print on A3', () => {
     window.history.replaceState(null, '', '/?sample')
-    const { container } = render(<App />)
+    const { container } = render(<App data={loadSampleData()} />)
     fireEvent.change(screen.getByRole('combobox', { name: 'Paper' }), { target: { value: 'A3' } })
     expect(container.querySelector('style')?.textContent).toContain('size: A3 landscape')
   })
 
   it('has no Print button on the Dashboard', () => {
     window.history.replaceState(null, '', '/?sample&view=dashboard')
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     expect(screen.queryByRole('button', { name: 'Print' })).not.toBeInTheDocument()
   })
 
   it('writes a print header that names the view and what is hidden', () => {
     window.history.replaceState(null, '', '/?sample&view=month&month=6&hide=cruise,training')
-    render(<App />)
+    render(<App data={loadSampleData()} />)
     expect(screen.getByText('HRC Dublin 2027 · June 2027')).toBeInTheDocument()
     expect(screen.getByText(/^Hidden: Cruise, Training · Printed /)).toBeInTheDocument()
   })
@@ -228,7 +229,7 @@ describe('App switches, Day view and printing', () => {
     vi.useFakeTimers({ toFake: ['Date'] })
     try {
       vi.setSystemTime(new Date(2026, 11, 4, 18, 0))
-      render(<App />)
+      render(<App data={loadSampleData()} />)
       expect(screen.getByText(/Printed 4 December 2026$/)).toBeInTheDocument()
       // The tab stays open overnight; the next morning someone prints.
       vi.setSystemTime(new Date(2026, 11, 5, 9, 0))
```

**`src/test/fakeBackend.ts`** (full file, new). A `LiveBackend` for tests, answering from the sample data.
```ts
import { vi } from 'vitest'
import type { Entity } from '../data/dbRows'
import { loadSampleData } from '../data/loadData'
import type { FetchedRows, LiveBackend, SignInResult, WriteResult } from '../data/remote'

/**
 * A LiveBackend for tests, answering at once from the sample data: logged in,
 * on the team list, every save accepted with the next version. Change an answer
 * with the mocks (backend.write.mockResolvedValueOnce(...)). `change`, `live`
 * and `signOutElsewhere` play the server's side.
 */
export function fakeBackend() {
  const sample = loadSampleData()
  const rows: FetchedRows = {
    events: sample.events,
    trainings: sample.trainings,
    versions: new Map([...sample.events, ...sample.trainings].map((row) => [row.id, 1])),
    errors: [],
  }
  let onChange: (entity: Entity, id: string) => void = () => undefined
  let onLive: (live: boolean) => void = () => undefined
  let onSignedOut: () => void = () => undefined
  const backend = {
    hasSession: vi.fn(async () => true),
    signIn: vi.fn(async (): Promise<SignInResult> => ({ ok: true })),
    signOut: vi.fn(async () => onSignedOut()),
    onSignedOut: vi.fn((callback: () => void) => {
      onSignedOut = callback
      return () => undefined
    }),
    isTeam: vi.fn(async () => true),
    fetchAll: vi.fn(async () => rows),
    fetchRow: vi.fn(async (): ReturnType<LiveBackend['fetchRow']> => null),
    write: vi.fn(async (...[, expected]: Parameters<LiveBackend['write']>): Promise<WriteResult> => ({
      ok: true,
      version: (expected ?? 0) + 1,
    })),
    importRows: vi.fn(async () => undefined),
    subscribe: vi.fn((change: typeof onChange, live: typeof onLive) => {
      onChange = change
      onLive = live
      return () => undefined
    }),
    staffNames: vi.fn(async () => ['Alex', 'Sam']),
    addStaffName: vi.fn(async (name: string) => name),
    recentChanges: vi.fn(async () => ({ entries: [], skipped: 0 })),
  } satisfies LiveBackend
  return {
    backend,
    rows,
    change: (entity: Entity, id: string) => onChange(entity, id),
    live: (on: boolean) => onLive(on),
    signOutElsewhere: () => onSignedOut(),
  }
}
```

**`src/App.live.test.tsx`** (full file, new). App on the shared calendar.
```tsx
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { fakeBackend } from './test/fakeBackend'

/** The shared calendar (Phase 6): App with a live session on a fake backend. */
function renderLive() {
  const fake = fakeBackend()
  render(
    <App
      data={{ events: fake.rows.events, trainings: fake.rows.trainings, errors: [], isSample: false }}
      live={{ backend: fake.backend, who: 'Sam', versions: fake.rows.versions, onChangeName: () => undefined, onLogOut: () => undefined }}
    />,
  )
  const arena = fake.rows.events.find((event) => event.title === 'Sample: Arena concert')
  if (!arena) throw new Error('The sample data has no Arena concert')
  return { ...fake, arena }
}

const renameArena = () => {
  fireEvent.click(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })[0]!)
  const dialog = screen.getByRole('dialog', { name: 'Edit event' })
  fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Arena gig' } })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
}

describe('App on the shared calendar', () => {
  beforeEach(() => window.history.replaceState(null, '', '/?view=month&month=6'))

  it('saves each edit, and its undo, with the name and the version it last saw', async () => {
    const { backend, arena } = renderLive()
    expect(screen.getByText(/Every change is saved for the whole team/)).toBeInTheDocument()
    renameArena()
    expect(backend.write).toHaveBeenLastCalledWith({ entity: 'event', row: { ...arena, title: 'Sample: Arena gig' } }, 1, 'Sam')
    expect(await screen.findByText('All changes saved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(backend.write).toHaveBeenCalledTimes(2))
    expect(backend.write).toHaveBeenLastCalledWith({ entity: 'event', row: arena }, 2, 'Sam')
  })

  it("shows someone else's change as it happens, and names them", async () => {
    const { backend, change, arena } = renderLive()
    backend.fetchRow.mockResolvedValueOnce({ target: { entity: 'event', row: { ...arena, impact: 'low', updated_by: 'Alex' } }, version: 2 })
    act(() => change('event', arena.id))
    expect(await screen.findByText('Alex changed Sample: Arena concert')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, low impact, TBC' })).toHaveLength(3)
  })

  it('says so and shows their version when someone else saved first', async () => {
    const { backend } = renderLive()
    backend.write.mockResolvedValueOnce({ ok: false, conflict: true, message: 'Someone else saved this first.' })
    renameArena()
    expect(
      await screen.findByText('Not saved: someone else changed Sample: Arena gig first. You now see their version.'),
    ).toBeInTheDocument()
    expect(backend.fetchAll).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  it("blocks editing with Can't reach the calendar when a failed save can't reload, until Try again works", async () => {
    const { backend } = renderLive()
    backend.write.mockRejectedValueOnce(new Error('Failed to fetch'))
    backend.fetchAll.mockRejectedValueOnce(new Error('Failed to fetch'))
    renameArena()
    const dialog = await screen.findByRole('alertdialog', { name: "Can't reach the calendar" })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
  })

  it('asks to wait for saves before logging out', async () => {
    const { backend } = renderLive()
    backend.write.mockReturnValueOnce(new Promise(() => undefined))
    renameArena()
    expect(screen.getByText('Saving…')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(screen.getByText('Still saving. Log out once every change is saved.')).toBeInTheDocument()
  })

  it('lists recent changes on the Dashboard', async () => {
    const { backend } = renderLive()
    fireEvent.click(screen.getByRole('button', { name: /^Dashboard$/ }))
    expect(await screen.findByText('No changes yet.')).toBeInTheDocument()
    expect(backend.recentChanges).toHaveBeenCalledWith(30)
  })
})
```

**`src/LiveGate.tsx`** (full file, new). Log in, Who's here, Not on the team list, Can't open, then the calendar.
```tsx
import { useEffect, useState } from 'react'
import App from './App'
import { Drawer } from './components/Drawer'
import { GateScreen } from './components/GateScreen'
import { LoginForm } from './components/LoginForm'
import { WhoPicker } from './components/WhoPicker'
import { BUTTON, PRIMARY_BUTTON } from './components/formStyles'
import type { LoadedData } from './data/loadData'
import type { LiveBackend } from './data/remote'
import { rememberName, rememberedName } from './data/who'

/*
 * The way into the shared calendar (Phase 6): the team password, then "Who's
 * here?", then every row is read and the calendar opens. Logging out (here, in
 * another tab, or an expired login) comes back to the password.
 */

type Stage =
  | { name: 'busy'; text: string }
  | { name: 'login' }
  | { name: 'not-team' }
  | { name: 'who' }
  | { name: 'failed'; message: string }
  | { name: 'ready'; who: string; data: LoadedData; versions: ReadonlyMap<string, number> }

const OPENING: Stage = { name: 'busy', text: 'Opening the calendar…' }

/** For a logged-in session: is it on the team list, who is here, then every row. */
async function enter(backend: LiveBackend, who: string | null): Promise<Stage> {
  try {
    if (!(await backend.isTeam())) return { name: 'not-team' }
    if (!who) return { name: 'who' }
    const rows = await backend.fetchAll()
    return {
      name: 'ready',
      who,
      data: { events: rows.events, trainings: rows.trainings, errors: rows.errors, isSample: false },
      versions: rows.versions,
    }
  } catch (error) {
    return { name: 'failed', message: error instanceof Error ? error.message : 'no connection' }
  }
}

export function LiveGate({ backend }: { backend: LiveBackend }) {
  const [stage, setStage] = useState<Stage>({ name: 'busy', text: 'Checking the login…' })
  // "Who's here?" again, from the app bar, while the calendar stays open.
  const [renaming, setRenaming] = useState(false)

  useEffect(() => {
    let current = true
    const show = (next: Stage) => {
      if (current) setStage(next)
    }
    backend.hasSession().then(
      async (has) => show(has ? await enter(backend, rememberedName()) : { name: 'login' }),
      () => show({ name: 'login' }),
    )
    const stop = backend.onSignedOut(() => {
      rememberName(null)
      setRenaming(false)
      show({ name: 'login' })
    })
    return () => {
      current = false
      stop()
    }
  }, [backend])

  const open = async (who: string | null) => {
    setStage(OPENING)
    setStage(await enter(backend, who))
  }
  const signIn = async (password: string) => {
    const result = await backend.signIn(password)
    if (result.ok) await open(rememberedName())
    return result
  }
  const pick = (who: string) => {
    rememberName(who)
    if (stage.name === 'ready') {
      setStage({ ...stage, who })
      setRenaming(false)
    } else {
      void open(who)
    }
  }
  // The sign-out event also lands on the login screen; this covers a sign-out that fails offline.
  const logOut = async () => {
    rememberName(null)
    setRenaming(false)
    setStage({ name: 'busy', text: 'Logging out…' })
    await backend.signOut().catch(() => undefined)
    setStage({ name: 'login' })
  }

  switch (stage.name) {
    case 'busy':
      return (
        <GateScreen heading="One moment">
          <p aria-live="polite" className="text-sm">
            {stage.text}
          </p>
        </GateScreen>
      )
    case 'login':
      return (
        <GateScreen heading="Log in">
          <p className="text-sm">The calendar is for the Hard Rock Cafe Dublin team. Ask a manager for the password.</p>
          <LoginForm onSignIn={signIn} />
        </GateScreen>
      )
    case 'not-team':
      return (
        <GateScreen heading="Not on the team list">
          <p className="text-sm">
            This login works, but the database doesn't let it see the calendar yet. A manager adds it to the team list
            (step 5 of <code>docs/supabase-setup.md</code>).
          </p>
          <button type="button" onClick={() => void logOut()} className={`self-start ${BUTTON}`}>
            Log out
          </button>
        </GateScreen>
      )
    case 'who':
      return (
        <GateScreen heading="Who's here?">
          <WhoPicker backend={backend} onPick={pick} />
        </GateScreen>
      )
    case 'failed':
      return (
        <GateScreen heading="Can't open the calendar">
          <p role="alert" className="text-sm text-alert">
            {`Couldn't read the calendar: ${stage.message}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void open(rememberedName())} className={PRIMARY_BUTTON}>
              Try again
            </button>
            <button type="button" onClick={() => void logOut()} className={BUTTON}>
              Log out
            </button>
          </div>
        </GateScreen>
      )
    case 'ready':
      return (
        <>
          <App
            data={stage.data}
            live={{
              backend,
              who: stage.who,
              versions: stage.versions,
              onChangeName: () => setRenaming(true),
              onLogOut: () => void logOut(),
            }}
          />
          {renaming && (
            <Drawer heading="Who's here?" onClose={() => setRenaming(false)}>
              <WhoPicker backend={backend} onPick={pick} />
            </Drawer>
          )}
        </>
      )
  }
}
```

**`src/LiveGate.test.tsx`** (full file, new). Tests.
```tsx
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { LiveGate } from './LiveGate'
import { fakeBackend } from './test/fakeBackend'

const WHO_KEY = 'hrc-dublin-2027.who'

describe('LiveGate', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/')
    window.localStorage.clear()
  })

  it('asks for the team password, says when it is wrong, then asks who is here and opens the calendar', async () => {
    const { backend } = fakeBackend()
    backend.hasSession.mockResolvedValueOnce(false)
    backend.signIn.mockResolvedValueOnce({ ok: false, message: 'That password is not right.' })
    render(<LiveGate backend={backend} />)
    const password = await screen.findByLabelText('Team password')
    fireEvent.change(password, { target: { value: 'guess' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('That password is not right.')
    fireEvent.change(password, { target: { value: 'right' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(backend.signIn).toHaveBeenLastCalledWith('right')
    expect(await screen.findByRole('heading', { name: "Who's here?" })).toBeInTheDocument()
    fireEvent.click(within(await screen.findByRole('list', { name: 'Names' })).getByRole('button', { name: 'Sam' }))
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
    expect(screen.getByText('Sam')).toBeInTheDocument()
    expect(window.localStorage.getItem(WHO_KEY)).toBe('Sam')
  })

  it('opens straight away for a logged-in session with a remembered name', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend } = fakeBackend()
    render(<LiveGate backend={backend} />)
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
    expect(screen.getByText('Alex')).toBeInTheDocument()
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
  })

  it('stops when the login is not on the team list', async () => {
    const { backend } = fakeBackend()
    backend.isTeam.mockResolvedValueOnce(false)
    render(<LiveGate backend={backend} />)
    expect(await screen.findByRole('heading', { name: 'Not on the team list' })).toBeInTheDocument()
    expect(backend.fetchAll).not.toHaveBeenCalled()
  })

  it('offers Try again when the rows cannot be read', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend } = fakeBackend()
    backend.fetchAll.mockRejectedValueOnce(new Error('Failed to fetch'))
    render(<LiveGate backend={backend} />)
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't read the calendar: Failed to fetch")
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
  })

  it('changes the name from the app bar without closing the calendar', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend } = fakeBackend()
    render(<LiveGate backend={backend} />)
    fireEvent.click(await screen.findByRole('button', { name: "Who's here?" }))
    const dialog = screen.getByRole('dialog', { name: "Who's here?" })
    fireEvent.click(within(await within(dialog).findByRole('list', { name: 'Names' })).getByRole('button', { name: 'Sam' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('Sam')).toBeInTheDocument()
    expect(window.localStorage.getItem(WHO_KEY)).toBe('Sam')
    expect(backend.fetchAll).toHaveBeenCalledOnce()
  })

  it('goes back to the password, forgetting the name, on Log out or when the session ends elsewhere', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend, signOutElsewhere } = fakeBackend()
    render(<LiveGate backend={backend} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))
    expect(await screen.findByLabelText('Team password')).toBeInTheDocument()
    expect(backend.signOut).toHaveBeenCalledOnce()
    expect(window.localStorage.getItem(WHO_KEY)).toBeNull()

    window.localStorage.setItem(WHO_KEY, 'Alex')
    fireEvent.change(screen.getByLabelText('Team password'), { target: { value: 'right' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
    signOutElsewhere()
    expect(await screen.findByLabelText('Team password')).toBeInTheDocument()
    expect(window.localStorage.getItem(WHO_KEY)).toBeNull()
  })
})
```

**`src/Root.tsx`** (full file, new). Sample data, "Not connected yet" or the login.
```tsx
import { useState } from 'react'
import App from './App'
import { LiveGate } from './LiveGate'
import { NotConnected } from './components/NotConnected'
import { dataSourceFromSearch, loadSampleData } from './data/loadData'
import { createLiveBackend } from './data/remote'
import { createSupabase, supabaseSettings } from './data/supabase'

/**
 * Picks what the page shows (Phase 6): `?sample` opens the sample data, edited
 * in this tab only. Otherwise the shared calendar, behind the team login, or a
 * "not connected" page when .env.local has no Supabase settings.
 */
export function Root() {
  // Read once: the page reloads to switch between them.
  const [sample] = useState(() =>
    dataSourceFromSearch(window.location.search) === 'sample' ? loadSampleData() : null,
  )
  const [backend] = useState(() => {
    const settings = supabaseSettings(import.meta.env)
    return settings ? createLiveBackend(createSupabase(settings), settings.teamEmail) : null
  })

  if (sample) return <App data={sample} />
  if (!backend) return <NotConnected />
  return <LiveGate backend={backend} />
}
```

**`src/main.tsx`** (diff). Renders `Root`.
```diff
@@ -3,7 +3,7 @@ import { createRoot } from 'react-dom/client'
 import '@fontsource-variable/oswald'
 import '@fontsource-variable/inter'
 import './index.css'
-import App from './App.tsx'
+import { Root } from './Root.tsx'
 import { ErrorBoundary } from './components/ErrorBoundary.tsx'
 
 const container = document.getElementById('root')
@@ -14,7 +14,7 @@ if (!container) {
 createRoot(container).render(
   <StrictMode>
     <ErrorBoundary>
-      <App />
+      <Root />
     </ErrorBoundary>
   </StrictMode>,
 )
```

**`playwright.config.ts`** (diff). Builds with blank Supabase settings, whatever `.env.local` holds.
```diff
@@ -13,6 +13,8 @@ export default defineConfig({
     command: 'npm run build && npm run preview -- --port 4173',
     port: 4173,
     reuseExistingServer: !process.env.CI,
+    // Blank Supabase settings, whatever .env.local holds: the tests use the sample data and never the shared database.
+    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_TEAM_EMAIL: '' },
   },
   projects: [
     {
```

**`e2e/poster.spec.ts`** (diff). The default page is now "Not connected yet".
```diff
@@ -45,8 +45,11 @@ test('year poster matches the visual snapshot', async ({ page }) => {
   })
 })
 
-test('the default page shows the live data, without the sample badge', async ({ page }) => {
+test('without Supabase settings, the default page says so and opens the sample data', async ({ page }) => {
+  // playwright.config.ts builds with the settings blank, whatever .env.local holds.
   await page.goto('/')
+  await expect(page.getByRole('heading', { name: 'Not connected yet' })).toBeVisible()
+  await page.getByRole('link', { name: 'Open the sample data' }).click()
   await expect(page.getByTestId('year-poster')).toBeVisible()
-  await expect(page.getByText('SAMPLE DATA · not real events')).toHaveCount(0)
+  await expect(page.getByText('SAMPLE DATA · not real events')).toBeVisible()
 })
```

Run, all green:
```bash
npm run check                                                     # 429 tests
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e       # 28 passed, poster snapshot unchanged
```
- Playwright reuses a server already running on port 4173. If one is running from an older build, stop it first, or the e2e tests run against old code.
- **Never** update the poster snapshot.

Commit: `Phase 6: login, who's here and live saving`.

### 5. Backup e2e test and docs
An e2e round trip through Export and Import on the sample data, the setup guide the user follows, and the settings and docs that point to it.

**`e2e/backup.spec.ts`** (full file, new). Export, change, import, see the change.
```ts
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('the Dashboard exports a backup and imports it back after a change (sample data)', async ({ page }) => {
  await page.goto('/?sample&view=dashboard')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^hrc-dublin-2027-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(backup).toMatchObject({ app: 'hrc-dublin-2027-calendar', format: 1 })
  expect(backup.events).toHaveLength(25)

  // The same file with one event renamed: one changed row, the rest unchanged.
  const arena = backup.events.find((event: { title: string }) => event.title === 'Sample: Arena concert')
  arena.title = 'Sample: Arena gig'
  await page.getByLabel('Backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  const rows = backup.events.length + backup.trainings.length
  await expect(page.getByText(`This file: 0 new, 1 changed, ${rows - 1} unchanged.`)).toBeVisible()
  await page.getByRole('button', { name: 'Import 1 row' }).click()
  await expect(page.getByText('Imported 0 new and 1 changed rows.')).toBeVisible()
  await expect(page.getByText('Imported 1 row. Undo starts again from here.')).toBeVisible()

  await page.getByRole('button', { name: /^Year$/ }).click()
  await expect(page.getByText('Sample: Arena gig · TBC')).toBeVisible()
})
```

**`docs/supabase-setup.md`** (full file, new). The user's step-by-step Supabase setup.
````markdown
# Setting up the shared calendar (Supabase)

The calendar keeps its data in a Supabase project: one Postgres database with row-level security, a login and live updates. Do this once, in the Supabase dashboard, with your own account. It takes about 20 minutes. Claude never creates the project or sees the password or the keys.

What you end up with:
- **One shared team login**: an email and a password. The page asks only for the password.
- After logging in, each person picks their name ("Who's here?"). Every change is saved with that name in the audit log. Names are self-reported, so this is an honesty log, not separate accounts.
- Nothing can be read or changed without the team login, and nothing is ever hard-deleted: deleting an event only marks it deleted.

## 1. Create the project
1. Go to supabase.com, log in and choose **New project**.
2. Name it `hrc-dublin-2027-calendar`. Pick the region closest to Dublin (West EU, Ireland).
3. Choose a strong database password and keep it in your password manager. The calendar never uses it.

## 2. Create the tables
1. In the project, open the **SQL Editor** and start a new query.
2. Paste the whole of `supabase/migrations/20261204120000_calendar.sql` and run it. It should finish with "Success. No rows returned".
3. Check in the **Table Editor**: `events`, `trainings`, `staff_names` and `audit_log` exist, each marked with row-level security (RLS) on.

If you use the Supabase CLI instead, `supabase link` and then `supabase db push` run the same file.

## 3. Turn off sign-ups
In **Authentication**, open the sign-in settings and switch off **Allow new users to sign up**. Keep the Email provider on: the team login uses it.

Even with sign-ups left on, a new account sees nothing, because every rule asks for the team list (step 5). Switching them off keeps strangers from creating accounts at all.

## 4. Create the team login
1. In **Authentication → Users**, choose **Add user → Create new user**.
2. Email: an address the team controls, for example a shared mailbox. No mail is sent to it.
3. Password: the shared team password. Make it long: four or more random words.
4. Tick **Auto Confirm User** and create it.

## 5. Put the login on the team list
In the SQL Editor, run this with the login's email:

```sql
insert into private.team_users (user_id)
select id from auth.users where email = 'the-team-login@example.com';
```

It should say "Success. 1 row affected". If it says 0 rows, the email doesn't match the user from step 4.

## 6. Put the settings in `.env.local`
1. Copy `.env.example` to `.env.local`, in the project folder. That file is never committed.
2. From **Project Settings → API** (or **API Keys**), copy:
   - the **Project URL** into `VITE_SUPABASE_URL`;
   - the **anon public** key (or the **publishable** key) into `VITE_SUPABASE_ANON_KEY`.
3. Put the email from step 4 in `VITE_TEAM_EMAIL`.

The anon key is public by design: it ends up in the page. The team password and row-level security protect the data. **Never** use the `service_role` or secret key here, or anywhere in the app: it bypasses every rule.

## 7. Load the researched events
1. Run `npm run dev` and open the page. Log in with the team password and add your name.
2. Open the **Dashboard**. Under **Backup**, choose **Import backup** and pick `data/events-2027.json`.
3. Check the summary ("340 new, 0 changed, 0 unchanged") and choose **Import 340 rows**.
4. Do the same with `data/trainings-2027.json` if it has sessions in it.

The researched files stay in the repository as the research record. The page no longer bundles them: the shared database is the calendar now.

## Looking after it
- **Back up weekly.** Dashboard → **Export backup** downloads every row, deleted ones too. **Import backup** puts a backup's rows back. It adds and replaces rows; it never deletes any.
- **The audit log** keeps every save: who, when, and the row before and after. The Dashboard shows the newest 30 changes.
- **If the password leaks, or someone leaves:**
  1. In **Authentication → Users**, delete the team login. Everyone is logged out at once, and the login leaves the team list with it.
  2. Create it again with the same email and a new password (step 4).
  3. Put it back on the team list (step 5).
  4. Give the team the new password. No settings change, so the page needs no rebuild.
- **Free projects** can be paused by Supabase after a week or so with no use. Restore the project from the dashboard; the data is kept.
- **Publishing** (Phase 9, only when you say "publish"): the page is built on your computer from `.env.local`, so Netlify needs no Supabase settings.
````

**`.env.example`** (diff). The three settings, and where they come from.
```diff
@@ -1,4 +1,10 @@
-# Copy to .env.local (gitignored) and fill in. Never commit real keys.
-# Used from Phase 6 (Supabase). Leave blank until then.
+# Copy to .env.local (gitignored) and fill in. Never commit real values.
+# Where each comes from: docs/supabase-setup.md, step 6. With any of them blank, the page offers only the
+# sample data (/?sample).
+#
+# The project URL, e.g. https://abcdefghijklmnop.supabase.co
 VITE_SUPABASE_URL=
+# The anon (public) or publishable key. Never the service_role or secret key: that one bypasses row-level security.
 VITE_SUPABASE_ANON_KEY=
+# The shared team login's email (step 4). The login screen asks only for the password.
+VITE_TEAM_EMAIL=
```

**`README.md`** (diff). Data and Environment sections.
````diff
@@ -20,8 +20,9 @@ Node 22 (see `.nvmrc`; `package.json` `engines` lists the supported range). The
 
 ## Data
 
-- `/` shows the live data in `data/events-2027.json` and `data/trainings-2027.json`.
-- `/?sample` shows the obviously fake sample data (`data/sample-*.json`). The visual snapshot test uses it.
+- `/` opens the team's shared calendar in Supabase, behind the team login. Without Supabase settings it says "Not connected yet".
+- `/?sample` opens the obviously fake sample data (`data/sample-*.json`). Edits stay in that browser tab. The tests and the visual snapshot use it.
+- `data/events-2027.json` and `data/trainings-2027.json` are the researched data. They are imported into Supabase once (see below), not bundled into the page.
 
 ## Playwright locally
 
@@ -34,4 +35,6 @@ PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e
 
 ## Environment
 
-Copy `.env.example` to `.env.local` and fill in the values. Those are used from Phase 6 (Supabase).
+Copy `.env.example` to `.env.local` and fill in the values. `docs/supabase-setup.md` explains where each one comes from and how to set up the Supabase project. Never commit `.env.local`.
+
+The end-to-end tests always build with the Supabase settings blank, so they use the sample data only.
````

**`CLAUDE.md`** (diff). Layout and cheat-sheet lines for Phase 6.
````diff
@@ -34,13 +34,13 @@ Node 22 (`.nvmrc`), Vite, React 18, TypeScript (strict), Tailwind CSS (tokens in
 src/domain/     types, zod schemas, pure date/impact/gap logic (unit-tested)
 src/theme/      tokens.css, fonts
 src/components/ UI components
-src/views/      YearPoster, MonthView, WeekView, TrainingView, Dashboard
-src/data/       loadData.ts: live or sample data (JSON now, Supabase later)
-data/           events-2027.json (researched, sourced); sample-*.json (fake, for tests and ?sample)
+src/views/      YearPoster, MonthView, WeekView, DayView, TrainingView, Dashboard
+src/data/       loadData.ts (sample data); remote.ts + remoteSync.ts (Supabase); clock.ts
+data/           events-2027.json (researched, sourced; imported into Supabase, not bundled); sample-*.json (fake, for tests and ?sample)
 public/brand/   logo files supplied by the user
 e2e/            Playwright tests + visual snapshots
 docs/           ROADMAP.md, handoffs/, research/
-supabase/       migrations (phase 6)
+supabase/       migrations (setup: docs/supabase-setup.md)
 ```
 
 ## Domain cheat-sheet
@@ -49,7 +49,8 @@ supabase/       migrations (phase 6)
 - Impact: `low | medium | high | peak`, shown as increasing gold intensity.
 - Status: `confirmed | tbc | placeholder`. A placeholder is a future-event slot.
 - `short_title` (optional, max 12 characters) is the label on the poster bar; the full `title` stays in tooltips and screen-reader text.
-- `/` shows live data; `/?sample` shows the sample data. Visual snapshots always use sample data.
+- `/` shows the shared calendar (Supabase, behind the team login); `/?sample` shows the sample data, edited in the tab only. Tests and visual snapshots always use sample data.
+- Supabase rows are read only through `src/data/remote.ts` (zod-validated, bad rows skipped with a warning). Row-level security lives in `supabase/migrations/`; its tests run on PGlite (`src/data/database.test.ts`).
 - **Training is a core feature with its own entity** (`trainings`: department, trainer, date/time, attendees, mandatory, status) and its own view. Training on High/Peak days must show a clash warning.
 - Categories: Concert, Sport, Festival, Holiday, Conference, Cruise, Tourism Peak, HRC Promo, Private Event. (Training is separate, see above.)
 - A1 landscape = 841 × 594 mm.
````

Run, all green:
```bash
npm run check                                                     # 429 tests
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e       # 29 passed, poster snapshot unchanged
TZ=America/Los_Angeles npx vitest run
TZ=Pacific/Auckland npx vitest run
grep -rn "#[0-9a-fA-F]\{3,6\}" src --include=*.tsx      # must print nothing
grep -rnE "new Date\(['\"\`]" src                       # must print nothing
grep -rn "new Date()" src --exclude=clock.ts            # must print nothing
grep -rn "randomUUID" src --exclude=clock.ts            # must print nothing
grep -rnE "eyJ[A-Za-z0-9_-]{20,}" . --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git   # must print nothing (no keys)
grep -rlE "from '[./]*data/events-2027\.json'" src     # only src/data/events2027.test.ts and src/data/loadData.test.ts
grep -c "Glass Slipper" dist/assets/*.js                # 0 for every file: the researched data is not bundled
git status --short                                      # nothing, and never .env.local
```
Commit: `Phase 6: backup e2e test and setup guide`.

### 6. Screenshots for the user
Start the dev server with **placeholder** settings in the background. They only make the login screen appear; nothing is contacted until someone types a password:
```bash
VITE_SUPABASE_URL=https://placeholder.supabase.co VITE_SUPABASE_ANON_KEY=placeholder VITE_TEAM_EMAIL=team@example.com npx vite --port 5174 --strictPort
```
Separately, run `npm run build` with no settings, then start `npm run preview` (port 4173) in the background.

Write a short Playwright script (don't commit it) that saves into `screenshots/phase-6/` (gitignored). Use a 1600×1200 viewport and deviceScaleFactor 2:
- `login.png`: `http://localhost:5174/`, after the **Team password** field is visible.
- `not-connected.png`: `http://localhost:4173/`.
- `dashboard-backup.png`: `http://localhost:4173/?sample&view=dashboard`, after scrolling the **Backup** heading into view.

Look at each one yourself first. Then send them and ask the user:
- whether the login and "Who's here?" wording suits the team;
- whether they want to set up Supabase now with `docs/supabase-setup.md`. The calendar is only shared once they do.

Stop both servers.

### 7. Finish
- Tick Phase 6 in `docs/ROADMAP.md`. Commit `Phase 6: shared calendar on Supabase`, then push.
- Check CI.
  - If only the poster snapshot fails in CI, and the diff is anti-aliasing on text edges, you may raise `maxDiffPixelRatio` to at most `0.03` and say so.
  - Never skip a test or delete the baseline.

## Done when (all must be true)
- [ ] The step 0 baseline was green with 354 tests
- [ ] `npm run check` passes with 429 tests and 0 lint warnings
- [ ] `npm run test:e2e` passes (29 tests) with the poster snapshot **unchanged**
- [ ] Unit tests pass under `TZ=America/Los_Angeles` and `TZ=Pacific/Auckland`
- [ ] The greps in step 5 print what they should
- [ ] Only the two new dependencies were added, and no files changed outside the table above
- [ ] `git status` shows no `.env.local`, and no key or password is in any commit
- [ ] CI is green on the pushed commit
- [ ] Screenshots sent to the user

## Report (end of chat)
1. What was done: a short bullet list.
2. The last 15 lines of `npm run check`, and the e2e summary line.
3. What you sent, and the user's feedback.
4. **Questions for Opus:**
   - any deviation and why;
   - any `maxDiffPixelRatio` change;
   - anything in the setup guide the user found unclear.
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line. Put **your own branch name** where it says `<your branch>`:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phase 6 per docs/ROADMAP.md (R6): run /code-review and /security-review, then write docs/handoffs/phase-7.md. If src/LiveGate.tsx is missing, first run: git fetch origin <your branch> && git merge --ff-only FETCH_HEAD`"**
