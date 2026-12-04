import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { AuditEntrySchema, type AuditEntry } from '../domain/audit'
import { NAME_MAX, parseEvents, parseTrainings } from '../domain/schemas'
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

export interface StaffNames {
  names: string[]
  /** Rows that failed the schema and aren't listed. */
  skipped: number
}

export interface LiveBackend {
  hasSession(): Promise<boolean>
  signIn(password: string): Promise<SignInResult>
  /** Logs out this browser only: the team shares one login, so the other devices stay logged in (R6). */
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
  /** The "Who's here?" names. A row the schema refuses is skipped and counted (CLAUDE.md rule 7). */
  staffNames(): Promise<StaffNames>
  /** Adds a name to the list and returns it; a name already there (any case) is returned as stored. */
  addStaffName(name: string): Promise<string>
  recentChanges(limit: number): Promise<{ entries: AuditEntry[]; skipped: number }>
}

const VersionedSchema = z.object({ id: z.uuid(), version: z.int().positive() })
const IdSchema = z.object({ id: z.uuid() })
const NameRowSchema = z.object({ name: z.string().trim().min(1).max(NAME_MAX) })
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

  async function staffNames(): Promise<StaffNames> {
    const { data, error } = await client.from('staff_names').select('name').order('name')
    if (error) throw new Error(error.message)
    // Row by row: one bad row is skipped and counted, and the rest are still listed (R6).
    const parsed = data.map((row) => NameRowSchema.safeParse(row))
    const names = parsed.flatMap((result) => (result.success ? [result.data.name] : []))
    return { names, skipped: parsed.length - names.length }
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
      // Only a wrong password says so (R6). Other 400s, such as an unconfirmed login, show their own reason.
      if (error.code === 'invalid_credentials' || (!error.code && error.status === 400)) {
        return { ok: false, message: 'That password is not right.' }
      }
      if (error.code === 'email_not_confirmed') {
        return { ok: false, message: "The team login isn't confirmed. A manager fixes it: step 4 of docs/supabase-setup.md." }
      }
      if (error.code === 'over_request_rate_limit' || error.status === 429) {
        return { ok: false, message: 'Too many tries. Wait a few minutes, then try again.' }
      }
      return { ok: false, message: `Couldn't log in: ${error.message}` }
    },

    async signOut() {
      // 'local': the default ('global') would log out every device, as they all share the one team login (R6).
      await client.auth.signOut({ scope: 'local' })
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
      const { names } = await staffNames()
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
