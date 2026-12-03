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
/** Event lanes per month. poster.css repeats the lane row this many times. */
export const MAX_LANES = 3
/** Grid row of the training band: day numbers, the lanes, then the band. */
export const BAND_ROW = MAX_LANES + 2
/** How many free columns a short label may run on into, past its event's last day. */
export const LABEL_RUN_ON_MAX = 3

/** Grid row of an event lane (lane 0 sits under the day-number row). */
export function laneRow(lane: number): number {
  return lane + 2
}

/** One drawn piece of an event inside one month. Columns are inclusive. */
export interface Bar {
  event: CalendarEvent
  startColumn: number
  endColumn: number
  lane: number
  /** The event goes on before this bar (previous month or a crowded day), so the left edge is square. */
  continuesBefore: boolean
  /** The event goes on after this bar (next month or a crowded day), so the right edge is square. */
  continuesAfter: boolean
  /** Last column the label may use. Past endColumn it runs on into free cells of the same lane. */
  labelEndColumn: number
  /**
   * True for the event's first bar in this month. Only that bar carries the
   * screen-reader description, so a split event is announced once.
   */
  isFirstSegment: boolean
}

export interface MonthLayout {
  /** Bars in reading order: by start column, then lane. */
  bars: Bar[]
  /** Hidden event count per day of the month (1-based day). */
  hiddenByDay: Map<number, number>
  /** Events that touch the month but got no bar at all, in date order. */
  hiddenEvents: CalendarEvent[]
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
 * Lane order: real events before placeholders (slots, not demand), then the
 * highest impact, the earliest start, the longest, and finally title and id.
 */
function compareForLanes(
  a: { event: CalendarEvent; startColumn: number; endColumn: number },
  b: { event: CalendarEvent; startColumn: number; endColumn: number },
): number {
  const placeholderA = a.event.status === 'placeholder' ? 1 : 0
  const placeholderB = b.event.status === 'placeholder' ? 1 : 0
  if (placeholderA !== placeholderB) return placeholderA - placeholderB
  const byImpact = compareImpactDesc(a.event.impact, b.event.impact)
  if (byImpact !== 0) return byImpact
  if (a.startColumn !== b.startColumn) return a.startColumn - b.startColumn
  const lengthA = a.endColumn - a.startColumn
  const lengthB = b.endColumn - b.startColumn
  if (lengthA !== lengthB) return lengthB - lengthA
  if (a.event.title !== b.event.title) return a.event.title < b.event.title ? -1 : 1
  return a.event.id < b.event.id ? -1 : a.event.id > b.event.id ? 1 : 0
}

/**
 * Places the events that touch a month into lanes.
 *
 * Events are placed in `compareForLanes` order, each in the lowest lane that is
 * free for its whole span. When no lane is free for the whole span, the event is
 * split: it is drawn on the runs of days that still have room, and counted in
 * `hiddenByDay` only on the days that are full. So one crowded day never hides
 * a long event for the whole month.
 */
export function layoutMonth(
  events: readonly CalendarEvent[],
  month: number,
  maxLanes: number = MAX_LANES,
): MonthLayout {
  const firstIso = isoDateOf(month, 1)
  const lastIso = isoDateOf(month, daysInMonth(month))
  const offset = monthOffset(month)

  interface Candidate {
    event: CalendarEvent
    startColumn: number
    endColumn: number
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
      continuesBefore: event.start_date < firstIso,
      continuesAfter: event.end_date > lastIso,
    })
  }
  candidates.sort(compareForLanes)

  // occupied[lane][column] is true once a bar covers that cell.
  const occupied: boolean[][] = Array.from({ length: Math.max(0, maxLanes) }, () =>
    Array.from({ length: POSTER_COLUMNS + 1 }, () => false),
  )
  const isFree = (lane: number, column: number) => occupied[lane]?.[column] === false
  const isFreeRange = (lane: number, from: number, to: number) => {
    for (let column = from; column <= to; column++) {
      if (!isFree(lane, column)) return false
    }
    return true
  }
  /** Last column of the free run in `lane` that starts at `from`, capped at `to`. */
  const freeRunEnd = (lane: number, from: number, to: number) => {
    let end = from
    while (end < to && isFree(lane, end + 1)) end++
    return end
  }

  const bars: Bar[] = []
  const hiddenByDay = new Map<number, number>()
  const hiddenEvents: CalendarEvent[] = []

  for (const candidate of candidates) {
    const { event, startColumn, endColumn } = candidate
    const pieces: { lane: number; startColumn: number; endColumn: number }[] = []

    const wholeLane = occupied.findIndex((_, lane) => isFreeRange(lane, startColumn, endColumn))
    if (wholeLane !== -1) {
      pieces.push({ lane: wholeLane, startColumn, endColumn })
    } else {
      let column = startColumn
      while (column <= endColumn) {
        // Of the lanes free on this day, take the one whose free run reaches furthest
        // (the lowest lane on a tie), so a split event breaks into as few pieces as possible.
        let best: { lane: number; end: number } | undefined
        for (let lane = 0; lane < occupied.length; lane++) {
          if (!isFree(lane, column)) continue
          const end = freeRunEnd(lane, column, endColumn)
          if (best === undefined || end > best.end) best = { lane, end }
        }
        if (best === undefined) {
          const day = column - offset
          hiddenByDay.set(day, (hiddenByDay.get(day) ?? 0) + 1)
          column++
          continue
        }
        pieces.push({ lane: best.lane, startColumn: column, endColumn: best.end })
        column = best.end + 1
      }
    }

    if (pieces.length === 0) {
      hiddenEvents.push(event)
      continue
    }
    pieces.forEach((piece, index) => {
      for (let column = piece.startColumn; column <= piece.endColumn; column++) {
        const laneCells = occupied[piece.lane]
        if (laneCells) laneCells[column] = true
      }
      bars.push({
        event,
        startColumn: piece.startColumn,
        endColumn: piece.endColumn,
        lane: piece.lane,
        continuesBefore: candidate.continuesBefore || piece.startColumn > startColumn,
        continuesAfter: candidate.continuesAfter || piece.endColumn < endColumn,
        isFirstSegment: index === 0,
        labelEndColumn: piece.endColumn,
      })
    })
  }

  // Occupancy is final now, so each label can run on into the cells that are still free.
  const monthEndColumn = offset + daysInMonth(month)
  for (const bar of bars) {
    if (bar.continuesAfter) continue
    while (
      bar.labelEndColumn - bar.endColumn < LABEL_RUN_ON_MAX &&
      bar.labelEndColumn + 1 <= monthEndColumn &&
      isFree(bar.lane, bar.labelEndColumn + 1)
    ) {
      bar.labelEndColumn++
    }
  }

  bars.sort((a, b) => a.startColumn - b.startColumn || a.lane - b.lane)
  hiddenEvents.sort(
    (a, b) =>
      (a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0) ||
      (a.title < b.title ? -1 : a.title > b.title ? 1 : 0),
  )
  return { bars, hiddenByDay, hiddenEvents }
}

/**
 * Trainings in a month, keyed by 1-based day, each day sorted by start time.
 * Cancelled trainings are left out.
 */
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
  for (const list of byDay.values()) {
    list.sort(
      (a, b) =>
        (a.start_time < b.start_time ? -1 : a.start_time > b.start_time ? 1 : 0) ||
        (a.title < b.title ? -1 : a.title > b.title ? 1 : 0),
    )
  }
  return byDay
}

/** "20 March", "12 to 14 June" or "30 July to 2 August". Full month names read well aloud. */
export function formatDateRange(startDate: string, endDate: string): string {
  const start = parseISO(startDate)
  const end = parseISO(endDate)
  if (startDate === endDate) return format(start, 'd MMMM')
  if (start.getMonth() === end.getMonth()) {
    return `${format(start, 'd')} to ${format(end, 'd MMMM')}`
  }
  return `${format(start, 'd MMMM')} to ${format(end, 'd MMMM')}`
}

/** Visible bar text: the short title when there is one. TBC events get a " · TBC" suffix. */
export function eventLabel(event: CalendarEvent): string {
  const text = event.short_title ?? event.title
  return event.status === 'tbc' ? `${text} · TBC` : text
}

/** Full text for screen readers and the hover tooltip. */
export function eventDescription(event: CalendarEvent): string {
  const statusWord = event.status === 'tbc' ? 'TBC' : event.status
  return `${event.title}, ${formatDateRange(event.start_date, event.end_date)}, ${event.impact} impact, ${statusWord}`
}

/** Full text for one training, e.g. "Sample: Allergen refresher, FOH, 10:00 to 11:30, 8 March". */
export function trainingDescription(training: Training): string {
  const day = format(parseISO(training.date), 'd MMMM')
  return `${training.title}, ${training.department}, ${training.start_time} to ${training.end_time}, ${day}`
}
