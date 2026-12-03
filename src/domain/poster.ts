import { format, getDaysInMonth, getISODay, parseISO } from 'date-fns'
import { compareImpactDesc, maxImpact } from './impact'
import type { CalendarEvent, Impact, Training } from './types'

/*
 * Pure poster layout maths. No rendering here.
 * Columns are 1-based day columns (1 to 37); the label column is not counted.
 * Column 1 is always a Monday, so weekends form vertical stripes.
 * Months are 0-based (0 = January), as in Date.
 */

export const POSTER_YEAR = 2027
export const POSTER_COLUMNS = 37
export const MAX_LANES = 3

/** A bar of one event inside one month. Columns are inclusive. */
export interface Bar {
  event: CalendarEvent
  startColumn: number
  endColumn: number
  lane: number
  /** The event started before this month, so the bar has a square left edge. */
  continuesBefore: boolean
  /** The event continues after this month, so the bar has a square right edge. */
  continuesAfter: boolean
}

export interface MonthLayout {
  bars: Bar[]
  /** Hidden event count per day of the month (1-based day). */
  hiddenByDay: Map<number, number>
}

/** Weekday of the 1st of the month, Monday = 0 ... Sunday = 6. */
export function monthOffset(month: number): number {
  return getISODay(new Date(POSTER_YEAR, month, 1)) - 1
}

export function daysInMonth(month: number): number {
  return getDaysInMonth(new Date(POSTER_YEAR, month, 1))
}

/** Month and 1-based column of a YYYY-MM-DD date. Parsed as local time. */
export function columnOf(isoDate: string): { month: number; column: number } {
  const date = parseISO(isoDate)
  const month = date.getMonth()
  return { month, column: monthOffset(month) + date.getDate() }
}

/** True for the Saturday and Sunday columns. */
export function isWeekendColumn(column: number): boolean {
  return (column - 1) % 7 >= 5
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** YYYY-MM-DD for a 0-based month and 1-based day in the poster year. */
export function isoDateOf(month: number, day: number): string {
  return `${POSTER_YEAR}-${pad2(month + 1)}-${pad2(day)}`
}

/**
 * The highest impact of the events covering a date. Placeholders are not
 * counted, because they are slots, not demand.
 */
export function dayImpact(events: readonly CalendarEvent[], isoDate: string): Impact | undefined {
  const impacts = events
    .filter(
      (event) =>
        event.status !== 'placeholder' &&
        event.start_date <= isoDate &&
        isoDate <= event.end_date,
    )
    .map((event) => event.impact)
  return maxImpact(impacts)
}

/**
 * Places the events that touch a month into lanes. Peak events are placed
 * first, so they win lanes. Events that find no free lane are counted as hidden.
 */
export function layoutMonth(
  events: readonly CalendarEvent[],
  month: number,
  maxLanes: number = MAX_LANES,
): MonthLayout {
  const firstIso = isoDateOf(month, 1)
  const lastIso = isoDateOf(month, daysInMonth(month))

  interface Candidate {
    event: CalendarEvent
    startColumn: number
    endColumn: number
    startDay: number
    endDay: number
    continuesBefore: boolean
    continuesAfter: boolean
  }

  const candidates: Candidate[] = []
  for (const event of events) {
    // Skip events that don't touch this month. ISO dates compare correctly as strings.
    if (event.end_date < firstIso || event.start_date > lastIso) {
      continue
    }
    const clippedStart = event.start_date < firstIso ? firstIso : event.start_date
    const clippedEnd = event.end_date > lastIso ? lastIso : event.end_date
    candidates.push({
      event,
      startColumn: columnOf(clippedStart).column,
      endColumn: columnOf(clippedEnd).column,
      startDay: parseISO(clippedStart).getDate(),
      endDay: parseISO(clippedEnd).getDate(),
      continuesBefore: event.start_date < firstIso,
      continuesAfter: event.end_date > lastIso,
    })
  }

  candidates.sort((a, b) => {
    const byImpact = compareImpactDesc(a.event.impact, b.event.impact)
    if (byImpact !== 0) return byImpact
    if (a.startColumn !== b.startColumn) return a.startColumn - b.startColumn
    const lengthA = a.endColumn - a.startColumn
    const lengthB = b.endColumn - b.startColumn
    if (lengthA !== lengthB) return lengthB - lengthA
    if (a.event.title !== b.event.title) return a.event.title < b.event.title ? -1 : 1
    return a.event.id < b.event.id ? -1 : a.event.id > b.event.id ? 1 : 0
  })

  const lanes: { startColumn: number; endColumn: number }[][] = Array.from(
    { length: maxLanes },
    () => [],
  )
  const bars: Bar[] = []
  const hiddenByDay = new Map<number, number>()

  for (const candidate of candidates) {
    const lane = lanes.findIndex((placed) =>
      placed.every(
        (other) =>
          other.endColumn < candidate.startColumn || candidate.endColumn < other.startColumn,
      ),
    )
    if (lane === -1) {
      for (let day = candidate.startDay; day <= candidate.endDay; day++) {
        hiddenByDay.set(day, (hiddenByDay.get(day) ?? 0) + 1)
      }
      continue
    }
    lanes[lane]?.push({ startColumn: candidate.startColumn, endColumn: candidate.endColumn })
    bars.push({
      event: candidate.event,
      startColumn: candidate.startColumn,
      endColumn: candidate.endColumn,
      lane,
      continuesBefore: candidate.continuesBefore,
      continuesAfter: candidate.continuesAfter,
    })
  }

  bars.sort((a, b) => a.lane - b.lane || a.startColumn - b.startColumn)
  return { bars, hiddenByDay }
}

/** Trainings in a month, keyed by 1-based day. Cancelled trainings are left out. */
export function trainingsByDay(
  trainings: readonly Training[],
  month: number,
): Map<number, Training[]> {
  const byDay = new Map<number, Training[]>()
  for (const training of trainings) {
    if (training.status === 'cancelled') continue
    const date = parseISO(training.date)
    if (date.getMonth() !== month) continue
    const day = date.getDate()
    const list = byDay.get(day) ?? []
    list.push(training)
    byDay.set(day, list)
  }
  return byDay
}

/** "20 Mar", "12 to 14 Jun" or "30 Jul to 2 Aug". */
export function formatDateRange(startDate: string, endDate: string): string {
  const start = parseISO(startDate)
  const end = parseISO(endDate)
  if (startDate === endDate) return format(start, 'd MMM')
  if (start.getMonth() === end.getMonth()) {
    return `${format(start, 'd')} to ${format(end, 'd MMM')}`
  }
  return `${format(start, 'd MMM')} to ${format(end, 'd MMM')}`
}

/** Visible bar text. TBC events get a " · TBC" suffix. */
export function eventLabel(event: CalendarEvent): string {
  return event.status === 'tbc' ? `${event.title} · TBC` : event.title
}

/** Full text for screen readers and the hover tooltip. */
export function eventDescription(event: CalendarEvent): string {
  const statusWord = event.status === 'tbc' ? 'TBC' : event.status
  return `${event.title}, ${formatDateRange(event.start_date, event.end_date)}, ${event.impact} impact, ${statusWord}`
}

/** Full text for one training tick, e.g. "Sample: Allergen refresher, FOH, 10:00 to 11:30, 8 Mar". */
export function trainingDescription(training: Training): string {
  const day = format(parseISO(training.date), 'd MMM')
  return `${training.title}, ${training.department}, ${training.start_time} to ${training.end_time}, ${day}`
}
