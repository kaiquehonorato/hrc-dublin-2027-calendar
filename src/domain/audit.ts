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
