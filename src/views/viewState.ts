import { parseISO } from 'date-fns'
import {
  FIRST_WEEK,
  YEAR_END,
  YEAR_START,
  addDaysIso,
  clampWeek,
  firstOfMonth,
  isIsoDate,
  mondayOf,
  weekTouchesMonth,
} from '../domain/calendar'
import { DEFAULT_GAP_MIN_DAYS, GAP_MIN_DAY_OPTIONS } from '../domain/gaps'
import { NO_FILTERS, type EventFilters } from '../domain/filters'
import { DEPARTMENTS, EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS } from '../domain/schemas'
import type { Department } from '../domain/types'

/*
 * The screen in the URL: which view, which month or week, the filters and the
 * gap length. A reload or a shared link opens the same screen. Pure functions;
 * App.tsx reads and writes the URL with them.
 */

export const VIEWS = ['year', 'month', 'week', 'training', 'dashboard'] as const
export type View = (typeof VIEWS)[number]

export interface ViewState {
  view: View
  /** 0-based month. */
  month: number
  /** A Monday, FIRST_WEEK..LAST_WEEK. */
  week: string
  filters: EventFilters
  gapMinDays: number
  /** The Training view's department filter; null means every department. */
  department: Department | null
}

export const DEFAULT_VIEW_STATE: ViewState = {
  view: 'year',
  month: 0,
  week: FIRST_WEEK,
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
    filters: {
      categories: knownValues(params.get('cat'), EVENT_CATEGORIES),
      impacts: knownValues(params.get('impact'), IMPACTS),
      statuses: knownValues(params.get('status'), EVENT_STATUSES),
      query: params.get('q') ?? '',
    },
    gapMinDays: parseGap(params.get('gap')),
    department: parseDepartment(params.get('dept')),
  }
  // Month and week are always in step. The Week view's week wins; in every other view the month wins.
  return state.view === 'week' ? changeWeek(state, state.week) : changeMonth(state, state.month)
}

/** The query string without the leading '?'. Parameters at their default are left out. */
export function serializeViewState(state: ViewState, isSample: boolean): string {
  const parts: string[] = []
  if (isSample) parts.push('sample')
  if (state.view !== DEFAULT_VIEW_STATE.view) parts.push(`view=${state.view}`)
  if (state.month !== DEFAULT_VIEW_STATE.month) parts.push(`month=${state.month + 1}`)
  if (state.week !== DEFAULT_VIEW_STATE.week) parts.push(`week=${state.week}`)
  if (state.department !== null) parts.push(`dept=${encodeURIComponent(state.department)}`)
  if (state.filters.categories.length > 0) parts.push(`cat=${state.filters.categories.join(',')}`)
  if (state.filters.impacts.length > 0) parts.push(`impact=${state.filters.impacts.join(',')}`)
  if (state.filters.statuses.length > 0) parts.push(`status=${state.filters.statuses.join(',')}`)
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

/**
 * Shows `month` (0-based). The week moves to the week holding the 1st when it
 * doesn't touch the month, so the Week view follows the Month view.
 */
export function changeMonth(state: ViewState, month: number): ViewState {
  if (weekTouchesMonth(state.week, month)) return { ...state, month }
  return { ...state, month, week: mondayOf(firstOfMonth(month)) }
}

/**
 * Shows the week holding `iso`. The month stays when the week still touches it
 * (a week across two months keeps the month you came from); otherwise it
 * becomes the month of the week's Thursday.
 */
export function changeWeek(state: ViewState, iso: string): ViewState {
  const week = clampWeek(mondayOf(iso))
  const month = weekTouchesMonth(week, state.month) ? state.month : monthOfWeek(week)
  return { ...state, week, month }
}

/**
 * Changes only the view. Month and week are already in step (changeMonth,
 * changeWeek and parseViewState keep them so), so every view opens where the
 * user last was.
 */
export function switchView(state: ViewState, view: View): ViewState {
  return { ...state, view }
}

/** Week view on the week holding `iso`. */
export function openWeek(state: ViewState, iso: string): ViewState {
  return { ...changeWeek(state, iso), view: 'week' }
}

/**
 * The day a new event starts on when it is added from the edit bar: the week's
 * Monday in the Week view (1 January for the first week), otherwise the 1st of
 * the current month.
 */
export function contextDate(state: ViewState): string {
  if (state.view === 'week') return state.week < YEAR_START ? YEAR_START : state.week
  return firstOfMonth(state.month)
}
