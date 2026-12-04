import { parseISO } from 'date-fns'
import {
  FIRST_WEEK,
  YEAR_END,
  YEAR_START,
  addDaysIso,
  clampWeek,
  firstOfMonth,
  isInYear,
  isIsoDate,
  mondayOf,
  weekDays,
  weekTouchesMonth,
} from '../domain/calendar'
import { DEFAULT_GAP_MIN_DAYS, GAP_MIN_DAY_OPTIONS } from '../domain/gaps'
import { NO_FILTERS, type EventFilters } from '../domain/filters'
import { DEPARTMENTS, EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS } from '../domain/schemas'
import type { Department } from '../domain/types'
import type { DataSource } from '../data/loadData'

/*
 * The screen in the URL: which view, which month, week or day, the show/hide
 * switches and the gap length. A reload or a shared link opens the same screen.
 * Pure functions; App.tsx reads and writes the URL with them.
 */

export const VIEWS = ['year', 'month', 'week', 'day', 'training', 'dashboard'] as const
export type View = (typeof VIEWS)[number]

export interface ViewState {
  view: View
  /** 0-based month. */
  month: number
  /** A Monday, FIRST_WEEK..LAST_WEEK. */
  week: string
  /** The Day view's day, YYYY-MM-DD inside 2027. */
  day: string
  filters: EventFilters
  gapMinDays: number
  /** The Training view's department filter; null means every department. */
  department: Department | null
}

export const DEFAULT_VIEW_STATE: ViewState = {
  view: 'year',
  month: 0,
  week: FIRST_WEEK,
  day: YEAR_START,
  filters: NO_FILTERS,
  gapMinDays: DEFAULT_GAP_MIN_DAYS,
  department: null,
}

/** Keeps the listed values that are known, in enum order, with no duplicates. */
function knownValues<T extends string>(raw: string | null, known: readonly T[]): T[] {
  if (!raw) return []
  const requested = raw.split(',')
  return known.filter((value) => requested.includes(value))
}

function parseView(raw: string | null): View {
  return (VIEWS as readonly string[]).includes(raw ?? '') ? (raw as View) : 'year'
}

function parseMonth(raw: string | null): number {
  const number = Number(raw)
  return /^\d+$/.test(raw ?? '') && number >= 1 && number <= 12 ? number - 1 : 0
}

function parseWeek(raw: string | null): string {
  if (raw === null || !isIsoDate(raw)) return FIRST_WEEK
  return clampWeek(mondayOf(raw))
}

function parseDay(raw: string | null): string {
  return raw !== null && isIsoDate(raw) && isInYear(raw) ? raw : YEAR_START
}

/** The `hide` list: categories, `training`, impacts and statuses that are switched off. Unknown values are dropped. */
function parseHidden(raw: string | null, query: string): EventFilters {
  return {
    hiddenCategories: knownValues(raw, EVENT_CATEGORIES),
    hiddenImpacts: knownValues(raw, IMPACTS),
    hiddenStatuses: knownValues(raw, EVENT_STATUSES),
    hideTraining: knownValues(raw, ['training']).length > 0,
    query,
  }
}

function parseGap(raw: string | null): number {
  const number = Number(raw)
  return (GAP_MIN_DAY_OPTIONS as readonly number[]).includes(number) ? number : DEFAULT_GAP_MIN_DAYS
}

function parseDepartment(raw: string | null): Department | null {
  return (DEPARTMENTS as readonly string[]).includes(raw ?? '') ? (raw as Department) : null
}

export function parseViewState(search: string): ViewState {
  const params = new URLSearchParams(search)
  const state: ViewState = {
    view: parseView(params.get('view')),
    month: parseMonth(params.get('month')),
    week: parseWeek(params.get('week')),
    day: parseDay(params.get('day')),
    filters: parseHidden(params.get('hide'), params.get('q') ?? ''),
    gapMinDays: parseGap(params.get('gap')),
    department: parseDepartment(params.get('dept')),
  }
  // Month, week and day are always in step. The Day view's day wins, the Week view's week wins, and in every
  // other view the month wins.
  if (state.view === 'day') return changeDay(state, state.day)
  return state.view === 'week' ? changeWeek(state, state.week) : changeMonth(state, state.month)
}

/** Everything that is switched off, as the `hide` list: categories, then training, impacts and statuses. */
function hiddenList(filters: EventFilters): string[] {
  return [
    ...filters.hiddenCategories,
    ...(filters.hideTraining ? ['training'] : []),
    ...filters.hiddenImpacts,
    ...filters.hiddenStatuses,
  ]
}

/** The query string without the leading '?'. Parameters at their default are left out. */
export function serializeViewState(state: ViewState, source: DataSource): string {
  const parts: string[] = []
  // A reload of a sample or backup tab must not land on the shared calendar's login (Phase 8 fix).
  if (source !== 'live') parts.push(source)
  if (state.view !== DEFAULT_VIEW_STATE.view) parts.push(`view=${state.view}`)
  if (state.month !== DEFAULT_VIEW_STATE.month) parts.push(`month=${state.month + 1}`)
  if (state.week !== DEFAULT_VIEW_STATE.week) parts.push(`week=${state.week}`)
  if (state.day !== DEFAULT_VIEW_STATE.day) parts.push(`day=${state.day}`)
  if (state.department !== null) parts.push(`dept=${encodeURIComponent(state.department)}`)
  const hidden = hiddenList(state.filters)
  if (hidden.length > 0) parts.push(`hide=${hidden.join(',')}`)
  if (state.filters.query !== '') parts.push(`q=${encodeURIComponent(state.filters.query)}`)
  if (state.gapMinDays !== DEFAULT_GAP_MIN_DAYS) parts.push(`gap=${state.gapMinDays}`)
  return parts.join('&')
}

/** The month a week belongs to: the month of its Thursday, clamped into 2027. */
function monthOfWeek(monday: string): number {
  const thursday = addDaysIso(monday, 3)
  if (thursday < YEAR_START) return 0
  if (thursday > YEAR_END) return 11
  return parseISO(thursday).getMonth()
}

/** 0-based month of a YYYY-MM-DD date. */
function monthOf(iso: string): number {
  return parseISO(iso).getMonth()
}

/**
 * The day that is in step with a week and a month: `day` itself when it is in
 * both, otherwise the week's first day in the month. So the Day button opens on
 * a day the Week view shows (R5V).
 */
function dayInStep(day: string, week: string, month: number): string {
  const days = weekDays(week).filter((date) => isInYear(date) && monthOf(date) === month)
  return days.includes(day) ? day : (days[0] ?? YEAR_START)
}

/**
 * Shows `month` (0-based). The week moves to the week holding the 1st when it
 * doesn't touch the month, so the Week view follows the Month view. The day
 * stays when it is in the month (its week then touches the month too), and
 * otherwise becomes the week's first day in the month: the 1st when the week
 * moved, or the first day of a week kept across two months.
 */
export function changeMonth(state: ViewState, month: number): ViewState {
  const week = weekTouchesMonth(state.week, month) ? state.week : mondayOf(firstOfMonth(month))
  return { ...state, month, week, day: dayInStep(state.day, week, month) }
}

/**
 * Shows the week holding `iso`. The month stays when the week still touches it
 * (a week across two months keeps the month you came from); otherwise it
 * becomes the month of the week's Thursday. The day stays when it is in the
 * week, and otherwise becomes the week's first day in that month.
 */
export function changeWeek(state: ViewState, iso: string): ViewState {
  const week = clampWeek(mondayOf(iso))
  const month = weekTouchesMonth(week, state.month) ? state.month : monthOfWeek(week)
  return { ...state, week, month, day: dayInStep(state.day, week, month) }
}

/** Shows the day `iso` (kept inside 2027), with its week and month. */
export function changeDay(state: ViewState, iso: string): ViewState {
  const day = iso < YEAR_START ? YEAR_START : iso > YEAR_END ? YEAR_END : iso
  return { ...state, day, week: mondayOf(day), month: monthOf(day) }
}

/**
 * Changes only the view. Month, week and day are already in step (changeMonth,
 * changeWeek, changeDay and parseViewState keep them so), so every view opens
 * where the user last was.
 */
export function switchView(state: ViewState, view: View): ViewState {
  return { ...state, view }
}

/** Week view on the week holding `iso`. */
export function openWeek(state: ViewState, iso: string): ViewState {
  return { ...changeWeek(state, iso), view: 'week' }
}

/** Day view on `iso`. */
export function openDay(state: ViewState, iso: string): ViewState {
  return { ...changeDay(state, iso), view: 'day' }
}

/**
 * The day a new event starts on when it is added from the edit bar: the day in
 * the Day view, the week's Monday in the Week view (1 January for the first
 * week), otherwise the 1st of the current month.
 */
export function contextDate(state: ViewState): string {
  if (state.view === 'day') return state.day
  if (state.view === 'week') return state.week < YEAR_START ? YEAR_START : state.week
  return firstOfMonth(state.month)
}
