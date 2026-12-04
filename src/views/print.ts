import { format, parseISO } from 'date-fns'
import { formatDayLong, formatWeekTitle } from '../domain/calendar'
import { isSearching, type EventFilters } from '../domain/filters'
import { CATEGORY_LABEL, IMPACT_LABEL, MONTH_NAMES, STATUS_LABEL } from '../domain/labels'
import type { View, ViewState } from './viewState'

/*
 * Printing (user, 4 Dec 2026). A print is what the screen shows, so it follows
 * the switches and the search. These pure helpers pick the paper and write the
 * print header; App.tsx renders them, and src/theme/print.css does the rest.
 */

export const PAPERS = ['A4', 'A3'] as const
export type Paper = (typeof PAPERS)[number]

export interface PageSetup {
  paper: Paper
  orientation: 'portrait' | 'landscape'
}

/** Paper sides in mm. */
const PAPER_MM: Record<Paper, { short: number; long: number }> = {
  A4: { short: 210, long: 297 },
  A3: { short: 297, long: 420 },
}

export const PRINT_MARGIN_MM = 10

/** The views with a Print button. The Dashboard has none. */
export function isPrintable(view: View): boolean {
  return view !== 'dashboard'
}

/** Day on A4 portrait; Week, Month and Training on A4 landscape; Year on A4 or A3 landscape. */
export function pageSetup(view: View, yearPaper: Paper): PageSetup {
  if (view === 'year') return { paper: yearPaper, orientation: 'landscape' }
  if (view === 'day' || view === 'dashboard') return { paper: 'A4', orientation: 'portrait' }
  return { paper: 'A4', orientation: 'landscape' }
}

/** "A4 landscape" */
export function pageLabel(setup: PageSetup): string {
  return `${setup.paper} ${setup.orientation}`
}

/**
 * The @page rule for the current view, plus the printable height that the poster
 * sizes itself by (--print-area-height, used in print.css). Both are print-only,
 * so a PDF made with screen media (the Phase 7 A1 poster) keeps its own size and
 * margins (R5V).
 */
export function pageCss(setup: PageSetup): string {
  const sides = PAPER_MM[setup.paper]
  const height = (setup.orientation === 'portrait' ? sides.long : sides.short) - 2 * PRINT_MARGIN_MM
  return (
    `@media print {\n` +
    `  @page { size: ${setup.paper} ${setup.orientation}; margin: ${PRINT_MARGIN_MM}mm; }\n` +
    `  :root { --print-area-height: ${height}mm; }\n` +
    `}`
  )
}

/** The first header line after "HRC Dublin 2027": the view and its dates. */
export function printTitle(state: ViewState): string {
  switch (state.view) {
    case 'year':
      return 'Year 2027'
    case 'month':
      return `${MONTH_NAMES[state.month]} 2027`
    case 'week':
      return formatWeekTitle(state.week)
    case 'day':
      return `${formatDayLong(state.day)} 2027`
    case 'training':
      return `Training · ${MONTH_NAMES[state.month]} 2027`
    case 'dashboard':
      return 'Dashboard'
  }
}

/** What the switches hide, in the switch bar's order, e.g. ["Cruise", "Training", "Low impact", "TBC"]. */
export function hiddenLabels(filters: EventFilters): string[] {
  return [
    ...filters.hiddenCategories.map((category) => CATEGORY_LABEL[category]),
    ...(filters.hideTraining ? ['Training'] : []),
    ...filters.hiddenImpacts.map((impact) => `${IMPACT_LABEL[impact]} impact`),
    ...filters.hiddenStatuses.map((status) => STATUS_LABEL[status]),
  ]
}

/**
 * The second header line: what the page leaves out, and the date it was printed.
 * The Training view ignores the switches and names its departments instead.
 */
export function printScope(state: ViewState, today: string): string {
  const parts: string[] = []
  if (state.view === 'training') {
    if (state.department === null) parts.push('Every department')
    else parts.push(state.department === 'All' ? 'Department: All' : `Departments: ${state.department} and All`)
  } else {
    const hidden = hiddenLabels(state.filters)
    parts.push(hidden.length > 0 ? `Hidden: ${hidden.join(', ')}` : 'Everything shown')
    // Only a search that narrows the events is named, as in the switch bar's count (R5V).
    if (isSearching(state.filters)) parts.push(`Search: “${state.filters.query.trim()}”`)
  }
  parts.push(`Printed ${format(parseISO(today), 'd MMMM yyyy')}`)
  return parts.join(' · ')
}
