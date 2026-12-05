import { addDaysIso, isIsoDate } from './calendar'
import { daysBetween } from './eventEdits'
import { EventSchema } from './schemas'
import type { CalendarEvent, EventCategory, EventStatus, Impact } from './types'

/*
 * The edit drawer's form. Inputs hold text, so the draft is text plus the enum
 * fields. eventFromDraft turns it back into a CalendarEvent through EventSchema,
 * the same zod check every data file goes through (CLAUDE.md rule 7).
 */

export interface EventDraft {
  title: string
  short_title: string
  start_date: string
  end_date: string
  category: EventCategory
  venue: string
  impact: Impact
  status: EventStatus
  expected_attendance: string
  source_url: string
  notes: string
}

export type DraftField = keyof EventDraft

/** The form's field labels: in the drawer, its error summary and its conflict message. */
export const EVENT_FIELD_LABEL: Record<DraftField, string> = {
  title: 'Title',
  short_title: 'Short title',
  start_date: 'Start date',
  end_date: 'End date',
  category: 'Category',
  venue: 'Venue',
  impact: 'Impact',
  status: 'Status',
  expected_attendance: 'Expected attendance',
  source_url: 'Source URL',
  notes: 'Notes',
}

/** Fields a conflict treats as one: a date range is taken whole, from one person (src/domain/rebase.ts). */
export const EVENT_FIELD_GROUPS: readonly (readonly DraftField[])[] = [['start_date', 'end_date']]
/** The first error message per field. */
export type DraftErrors = Partial<Record<DraftField, string>>
export type DraftResult = { ok: true; event: CalendarEvent } | { ok: false; errors: DraftErrors }

/** 'future' is a placeholder slot for our own plans; 'event' is an outside event, TBC until it has a source. */
export type NewEventKind = 'event' | 'future'

export function draftFromEvent(event: CalendarEvent): EventDraft {
  return {
    title: event.title,
    short_title: event.short_title ?? '',
    start_date: event.start_date,
    end_date: event.end_date,
    category: event.category,
    venue: event.venue ?? '',
    impact: event.impact,
    status: event.status,
    expected_attendance: event.expected_attendance === undefined ? '' : String(event.expected_attendance),
    source_url: event.source_url ?? '',
    notes: event.notes ?? '',
  }
}

/** A blank form on one day. */
export function newEventDraft(date: string, kind: NewEventKind): EventDraft {
  return {
    title: '',
    short_title: '',
    start_date: date,
    end_date: date,
    category: kind === 'future' ? 'hrc_promo' : 'concert',
    venue: '',
    impact: 'medium',
    status: kind === 'future' ? 'placeholder' : 'tbc',
    expected_attendance: '',
    source_url: '',
    notes: '',
  }
}

/** Sets the start date and moves the end date with it, so the event keeps its length. */
export function setDraftStart(draft: EventDraft, start: string): EventDraft {
  if (!isIsoDate(start) || !isIsoDate(draft.start_date) || !isIsoDate(draft.end_date)) {
    return { ...draft, start_date: start }
  }
  const length = Math.max(0, daysBetween(draft.start_date, draft.end_date))
  return { ...draft, start_date: start, end_date: addDaysIso(start, length) }
}

/** True when the form shows the same values for both, so saving one over the other changes nothing. */
export function sameEventFields(a: CalendarEvent, b: CalendarEvent): boolean {
  const left = draftFromEvent(a)
  const right = draftFromEvent(b)
  return (Object.keys(left) as DraftField[]).every((field) => left[field] === right[field])
}

/** Blank text becomes "not set". */
function optionalText(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/**
 * Digits only, else NaN so the schema reports it. Blank is "not set". The field is a
 * text input: a number input reports bad text such as "1e" as blank, which saved silently.
 */
export function wholeNumber(text: string): number | undefined {
  const trimmed = text.trim()
  if (trimmed === '') return undefined
  return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN
}

/**
 * Builds the event from the form and validates it. `base` holds what the form
 * doesn't show: the id, and for an existing event its other fields (created_by …).
 */
export function eventFromDraft(draft: EventDraft, base: { id: string } & Partial<CalendarEvent>): DraftResult {
  const candidate = {
    ...base,
    title: draft.title,
    short_title: optionalText(draft.short_title),
    start_date: draft.start_date,
    end_date: draft.end_date,
    category: draft.category,
    venue: optionalText(draft.venue),
    impact: draft.impact,
    status: draft.status,
    expected_attendance: wholeNumber(draft.expected_attendance),
    source_url: optionalText(draft.source_url),
    notes: optionalText(draft.notes),
  }
  const result = EventSchema.safeParse(candidate)
  if (result.success) return { ok: true, event: result.data }

  const errors: DraftErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && field in draft) {
      errors[field as DraftField] ??= issue.message
    }
  }
  // Plainer words for the two zod messages people meet most in the form.
  if (errors.expected_attendance) errors.expected_attendance = 'Enter a whole number, 0 or more'
  if (errors.source_url === 'Invalid URL') errors.source_url = 'Enter a full link that starts with https://'
  return { ok: false, errors }
}
