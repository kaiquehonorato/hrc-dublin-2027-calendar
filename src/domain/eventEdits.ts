import { differenceInCalendarDays, parseISO } from 'date-fns'
import { addDaysIso, isInYear } from './calendar'
import type { Change } from './history'
import { formatDateRange } from './poster'
import type { CalendarEvent } from './types'

/* Edits to events, as Changes for the history. Pure: the caller passes ids and timestamps. */

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from))
}

/** The event moved by `days`, same length. Undefined when it would leave 2027. */
export function shiftEvent(event: CalendarEvent, days: number): CalendarEvent | undefined {
  const start_date = addDaysIso(event.start_date, days)
  const end_date = addDaysIso(event.end_date, days)
  if (!isInYear(start_date) || !isInYear(end_date)) return undefined
  return { ...event, start_date, end_date }
}

/**
 * The day of the event the user grabbed, kept inside the event's own days: a
 * run-on label counts as the last day, and an unknown point as the first day.
 */
export function grabbedDay(event: CalendarEvent, iso: string | undefined): string {
  if (iso === undefined || iso < event.start_date) return event.start_date
  if (iso > event.end_date) return event.end_date
  return iso
}

export type MoveResult = { ok: true; change: Change } | { ok: false; reason: 'same-day' | 'outside-2027' }

/** Drops the event's `fromIso` day on `toIso`: every day moves by the same amount. */
export function moveEvent(event: CalendarEvent, fromIso: string, toIso: string): MoveResult {
  const days = daysBetween(fromIso, toIso)
  if (days === 0) return { ok: false, reason: 'same-day' }
  const moved = shiftEvent(event, days)
  if (!moved) return { ok: false, reason: 'outside-2027' }
  const label = `Moved ${event.title} to ${formatDateRange(moved.start_date, moved.end_date)}`
  return { ok: true, change: { entity: 'event', label, before: event, after: moved } }
}

export function addEventChange(event: CalendarEvent): Change {
  return { entity: 'event', label: `Added ${event.title}`, before: null, after: event }
}

export function editEventChange(before: CalendarEvent, after: CalendarEvent): Change {
  return { entity: 'event', label: `Edited ${after.title}`, before, after }
}

/** Soft delete: the row stays, with deleted_at set, so undo can bring it back. */
export function deleteEventChange(event: CalendarEvent, at: string): Change {
  return { entity: 'event', label: `Deleted ${event.title}`, before: event, after: { ...event, deleted_at: at } }
}
