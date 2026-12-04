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

/** A4 and A3 from an office printer; A1 is the black-and-gold poster for a print shop (Phase 7). */
export const PAPERS = ['A4', 'A3', 'A1'] as const
export type Paper = (typeof PAPERS)[number]

/** The Paper menu's words for each paper (only the Year chooses). */
export const PAPER_OPTION_LABEL: Record<Paper, string> = {
  A4: 'A4 landscape',
  A3: 'A3 landscape',
  A1: 'A1 poster (print shop)',
}

export interface PageSetup {
  paper: Paper
  orientation: 'portrait' | 'landscape'
}

/** Paper sides in mm. */
const PAPER_MM: Record<Paper, { short: number; long: number }> = {
  A4: { short: 210, long: 297 },
  A3: { short: 297, long: 420 },
  A1: { short: 594, long: 841 },
}

export const PRINT_MARGIN_MM = 10

/** The views with a Print button. The Dashboard has none. */
export function isPrintable(view: View): boolean {
  return view !== 'dashboard'
}

/** Day on A4 portrait; Week, Month and Training on A4 landscape; Year on A4, A3 or A1 landscape. */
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
 * sizes itself by (--print-area-height, used in print.css). Both are print-only
 * (R5V). Every paper prints with print media through this rule, the A1 poster
 * too (Phase 7): CSS has no A1 keyword, so A1 is given in mm.
 */
export function pageCss(setup: PageSetup): string {
  const sides = PAPER_MM[setup.paper]
  const [width, length] = setup.orientation === 'portrait' ? [sides.short, sides.long] : [sides.long, sides.short]
  const height = length - 2 * PRINT_MARGIN_MM
  // CSS names A5 to A3 but not A1: a size keyword it doesn't know drops the rule, and Chrome falls back to Letter.
  const size = setup.paper === 'A1' ? `${width}mm ${length}mm` : `${setup.paper} ${setup.orientation}`
  return (
    `@media print {\n` +
    `  @page { size: ${size}; margin: ${PRINT_MARGIN_MM}mm; }\n` +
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
