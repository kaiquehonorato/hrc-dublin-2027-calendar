import type { CalendarEvent, EventCategory, EventStatus, Impact } from './types'

/*
 * Filters for every view. Groups combine with AND; values inside a group with OR.
 * An empty group means "everything".
 */

export interface EventFilters {
  categories: EventCategory[]
  impacts: Impact[]
  statuses: EventStatus[]
  /** Free text, matched against title, short title and venue. '' means no text filter. */
  query: string
}

export const NO_FILTERS: EventFilters = { categories: [], impacts: [], statuses: [], query: '' }

/** Lower case, no accents, for accent-insensitive search. */
function normaliseText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** The query as it is matched: normalised first, then trimmed, so " ^ · " is empty. */
function searchText(query: string): string {
  return normaliseText(query).trim()
}

/** True when any filter narrows the list. A query of only accents ("^", "·") filters nothing, so it doesn't count. */
export function isFiltering(filters: EventFilters): boolean {
  return (
    filters.categories.length > 0 ||
    filters.impacts.length > 0 ||
    filters.statuses.length > 0 ||
    searchText(filters.query) !== ''
  )
}

export function matchesFilters(event: CalendarEvent, filters: EventFilters): boolean {
  if (filters.categories.length > 0 && !filters.categories.includes(event.category)) return false
  if (filters.impacts.length > 0 && !filters.impacts.includes(event.impact)) return false
  if (filters.statuses.length > 0 && !filters.statuses.includes(event.status)) return false
  const query = searchText(filters.query)
  if (query === '') return true
  return [event.title, event.short_title, event.venue].some(
    (text) => text !== undefined && normaliseText(text).includes(query),
  )
}

/** The events that pass the filters, in the input order. */
export function filterEvents(events: readonly CalendarEvent[], filters: EventFilters): CalendarEvent[] {
  return events.filter((event) => matchesFilters(event, filters))
}

/** Adds or removes a value and returns the list in `order`, so URLs stay stable. */
export function toggleValue<T extends string>(list: readonly T[], value: T, order: readonly T[]): T[] {
  const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
  return order.filter((item) => next.includes(item))
}
