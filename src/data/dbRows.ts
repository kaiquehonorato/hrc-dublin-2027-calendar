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
