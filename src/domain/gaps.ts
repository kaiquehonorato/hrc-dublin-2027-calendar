import { getISODay, parseISO } from 'date-fns'
import { addDaysIso, YEAR_END, YEAR_START, yearDays } from './calendar'
import { dayImpact } from './poster'
import type { CalendarEvent } from './types'

/*
 * The gap finder. An opportunity gap is a run of 2027 days with no High or
 * Peak event, at least `minDays` long. Our own entries (promos, private
 * bookings, placeholders) never count as demand; they are listed as planned.
 * Gaps are always found from ALL events, never from a filtered list.
 */

export const GAP_MIN_DAY_OPTIONS = [3, 5, 7] as const
export const DEFAULT_GAP_MIN_DAYS = 5

export interface Gap {
  start: string
  end: string
  days: number
  /** Fridays in the gap whose Saturday is in the gap too. */
  weekends: number
  /** Our own entries already in the gap: hrc_promo, private_event or placeholder rows, in date order. */
  planned: CalendarEvent[]
}

/** Our own entries: promos, private bookings and placeholder slots. They are plans, not outside demand. */
export function isOwnEntry(event: CalendarEvent): boolean {
  return event.category === 'hrc_promo' || event.category === 'private_event' || event.status === 'placeholder'
}

/** True when an outside event at High or Peak covers the day. Our own entries never make a day busy. */
export function isBusyDay(events: readonly CalendarEvent[], iso: string): boolean {
  const impact = dayImpact(
    events.filter((event) => !isOwnEntry(event)),
    iso,
  )
  return impact === 'high' || impact === 'peak'
}

/** Our own entries that touch the range, in date order. */
function plannedIn(events: readonly CalendarEvent[], start: string, end: string): CalendarEvent[] {
  return events
    .filter((event) => isOwnEntry(event) && event.start_date <= end && event.end_date >= start)
    .sort(
      (a, b) =>
        (a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0) ||
        (a.title < b.title ? -1 : a.title > b.title ? 1 : 0),
    )
}

/** Inclusive number of days between two ISO dates. */
function dayCount(start: string, end: string): number {
  let count = 1
  for (let iso = start; iso < end; iso = addDaysIso(iso, 1)) count++
  return count
}

/** Fridays inside the range whose Saturday is inside it too. */
function countQuietWeekends(start: string, end: string): number {
  let count = 0
  for (let iso = start; iso < end; iso = addDaysIso(iso, 1)) {
    if (getISODay(parseISO(iso)) === 5 && addDaysIso(iso, 1) <= end) count++
  }
  return count
}

export function findGaps(events: readonly CalendarEvent[], minDays: number = DEFAULT_GAP_MIN_DAYS): Gap[] {
  const gaps: Gap[] = []
  let runStart: string | undefined
  let runEnd: string | undefined

  const closeRun = () => {
    if (runStart !== undefined && runEnd !== undefined) {
      const days = dayCount(runStart, runEnd)
      if (days >= minDays) {
        gaps.push({
          start: runStart,
          end: runEnd,
          days,
          weekends: countQuietWeekends(runStart, runEnd),
          planned: plannedIn(events, runStart, runEnd),
        })
      }
    }
    runStart = undefined
    runEnd = undefined
  }

  for (const iso of yearDays()) {
    if (isBusyDay(events, iso)) {
      closeRun()
    } else {
      runStart ??= iso
      runEnd = iso
    }
  }
  closeRun()
  return gaps
}

export function gapOn(gaps: readonly Gap[], iso: string): Gap | undefined {
  return gaps.find((gap) => gap.start <= iso && iso <= gap.end)
}

/**
 * Fridays of 2027 where Friday and Saturday are both quiet. 31 Dec is left out
 * (its Saturday is in 2028). 1 January 2027 is a Friday, so the walk starts there.
 */
export function quietWeekends(events: readonly CalendarEvent[]): string[] {
  const weekends: string[] = []
  for (let friday = YEAR_START; friday <= YEAR_END; friday = addDaysIso(friday, 7)) {
    const saturday = addDaysIso(friday, 1)
    if (saturday > YEAR_END) break
    if (!isBusyDay(events, friday) && !isBusyDay(events, saturday)) weekends.push(friday)
  }
  return weekends
}
