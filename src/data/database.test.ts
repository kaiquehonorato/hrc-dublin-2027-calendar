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
