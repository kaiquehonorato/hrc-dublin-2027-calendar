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
