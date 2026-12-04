import { addDays, endOfMonth, format, isValid, parseISO, startOfISOWeek } from 'date-fns'
import { compareImpactDesc } from './impact'
import type { CalendarEvent, Training } from './types'

/*
 * Calendar helpers for the month and week views. Dates are YYYY-MM-DD strings,
 * parsed with parseISO (local time) and formatted back with format. ISO date
 * strings compare correctly with < and >, so ranges use plain comparisons.
 */

const YEAR = 2027

export const YEAR_START = '2027-01-01'
export const YEAR_END = '2027-12-31'
/** Monday of the week holding 1 January 2027. */
export const FIRST_WEEK = '2026-12-28'
/** Monday of the week holding 31 December 2027. */
export const LAST_WEEK = '2027-12-27'

const DAY_FORMAT = 'yyyy-MM-dd'

export function addDaysIso(iso: string, days: number): string {
  return format(addDays(parseISO(iso), days), DAY_FORMAT)
}

export function mondayOf(iso: string): string {
  return format(startOfISOWeek(parseISO(iso)), DAY_FORMAT)
}

/** Keeps a Monday inside FIRST_WEEK..LAST_WEEK. */
export function clampWeek(monday: string): string {
  if (monday < FIRST_WEEK) return FIRST_WEEK
  if (monday > LAST_WEEK) return LAST_WEEK
  return monday
}

export function shiftWeek(monday: string, weeks: number): string {
  return clampWeek(addDaysIso(monday, 7 * weeks))
}

/** The seven dates of the week, Monday first. */
export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDaysIso(monday, index))
}

/** Mondays of every week that touches the month (0-based month of 2027). */
export function monthWeeks(month: number): string[] {
  const firstDay = format(new Date(YEAR, month, 1), DAY_FORMAT)
  const lastDay = format(endOfMonth(parseISO(firstDay)), DAY_FORMAT)
  const last = mondayOf(lastDay)
  const weeks: string[] = []
  for (let monday = mondayOf(firstDay); monday <= last; monday = addDaysIso(monday, 7)) {
    weeks.push(monday)
  }
  return weeks
}

/** Every date of 2027, in order. */
export function yearDays(): string[] {
  const days: string[] = []
  for (let iso = YEAR_START; iso <= YEAR_END; iso = addDaysIso(iso, 1)) days.push(iso)
  return days
}

/** A real YYYY-MM-DD date (2027-02-30 is not). */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = parseISO(value)
  return isValid(date) && format(date, DAY_FORMAT) === value
}

/** YYYY-MM-DD of the 1st of a 0-based month of 2027. */
export function firstOfMonth(month: number): string {
  return format(new Date(YEAR, month, 1), DAY_FORMAT)
}

export function isInYear(iso: string): boolean {
  return iso >= YEAR_START && iso <= YEAR_END
}

/** True when some day of the week (inside 2027) falls in the 0-based month. */
export function weekTouchesMonth(monday: string, month: number): boolean {
  return weekDays(monday).some((iso) => isInYear(iso) && parseISO(iso).getMonth() === month)
}

/**
 * Events covering the day: real events first (placeholders last), then impact
 * high to low, then start date, then title.
 */
export function eventsOnDay(events: readonly CalendarEvent[], iso: string): CalendarEvent[] {
  return events
    .filter((event) => event.start_date <= iso && iso <= event.end_date)
    .sort(
      (a, b) =>
        Number(a.status === 'placeholder') - Number(b.status === 'placeholder') ||
        compareImpactDesc(a.impact, b.impact) ||
        (a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0) ||
        (a.title < b.title ? -1 : a.title > b.title ? 1 : 0),
    )
}

/** Trainings on the day, cancelled ones left out, sorted by start time then title. */
export function trainingsOnDay(trainings: readonly Training[], iso: string): Training[] {
  return trainings
    .filter((training) => training.date === iso && training.status !== 'cancelled')
    .sort(
      (a, b) =>
        (a.start_time < b.start_time ? -1 : a.start_time > b.start_time ? 1 : 0) ||
        (a.title < b.title ? -1 : a.title > b.title ? 1 : 0),
    )
}

/** "Wed 17 Mar" */
export function formatDayShort(iso: string): string {
  return format(parseISO(iso), 'EEE d MMM')
}

/** "Wednesday 17 March" */
export function formatDayLong(iso: string): string {
  return format(parseISO(iso), 'EEEE d MMMM')
}

/** "Week of 28 December 2026" */
export function formatWeekTitle(monday: string): string {
  return `Week of ${format(parseISO(monday), 'd MMMM yyyy')}`
}
