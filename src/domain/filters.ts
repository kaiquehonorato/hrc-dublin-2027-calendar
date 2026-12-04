import type { CalendarEvent, EventCategory, EventStatus, Impact } from './types'

/*
 * Show/hide switches (user, 4 Dec 2026). Every switch starts on. A category,
 * impact or status switched off hides those events in every calendar view and
 * in prints; the search keeps only events whose title, short title or venue
 * match. Gaps and training clashes never use these: they always see every event.
 */

export interface EventFilters {
  /** Categories switched off. */
  hiddenCategories: EventCategory[]
  /** Impact levels switched off. */
  hiddenImpacts: Impact[]
  /** Statuses switched off. */
  hiddenStatuses: EventStatus[]
  /** Training switched off: sessions leave the Year, Month, Week and Day views. The Training view always shows them. */
  hideTraining: boolean
  /** Free text, matched against title, short title and venue. '' means no search. */
  query: string
}

export const NO_FILTERS: EventFilters = {
  hiddenCategories: [],
  hiddenImpacts: [],
  hiddenStatuses: [],
  hideTraining: false,
  query: '',
}

/** Lower case, no accents, for accent-insensitive search. */
function normaliseText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** The query as it is matched: normalised first, then trimmed, so " ^ · " is empty. */
function searchText(query: string): string {
  return normaliseText(query).trim()
}

/** True when the search narrows the events. A query of only accents ("^", "·") matches everything, so it doesn't. */
export function isSearching(filters: EventFilters): boolean {
  return searchText(filters.query) !== ''
}

/**
 * True when a switch or the search hides events. The Training switch hides no
 * events, so it doesn't count.
 */
export function isFiltering(filters: EventFilters): boolean {
  return (
    filters.hiddenCategories.length > 0 ||
    filters.hiddenImpacts.length > 0 ||
    filters.hiddenStatuses.length > 0 ||
    isSearching(filters)
  )
}

/**
 * True when every switch is on and the search box is empty: "Show all" has
 * nothing to do. Any text in the box counts, even "^" that hides nothing, so
 * Show all can always clear what the box shows (R5V).
 */
export function isShowingAll(filters: EventFilters): boolean {
  return !isFiltering(filters) && !filters.hideTraining && filters.query === ''
}

export function matchesFilters(event: CalendarEvent, filters: EventFilters): boolean {
  if (filters.hiddenCategories.includes(event.category)) return false
  if (filters.hiddenImpacts.includes(event.impact)) return false
  if (filters.hiddenStatuses.includes(event.status)) return false
  const query = searchText(filters.query)
  if (query === '') return true
  return [event.title, event.short_title, event.venue].some(
    (text) => text !== undefined && normaliseText(text).includes(query),
  )
}

/** The events that pass the switches and the search, in the input order. */
export function filterEvents(events: readonly CalendarEvent[], filters: EventFilters): CalendarEvent[] {
  return events.filter((event) => matchesFilters(event, filters))
}

/** Adds or removes a value and returns the list in `order`, so URLs stay stable. */
export function toggleValue<T extends string>(list: readonly T[], value: T, order: readonly T[]): T[] {
  const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
  return order.filter((item) => next.includes(item))
}
