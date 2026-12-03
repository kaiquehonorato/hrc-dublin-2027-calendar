import { parseISO } from 'date-fns'
import { eventsOnDay, yearDays } from './calendar'
import { compareImpactDesc } from './impact'
import { dayImpact } from './poster'
import { EVENT_CATEGORIES } from './schemas'
import type { CalendarEvent, EventCategory, EventStatus, Impact } from './types'

/* Numbers for the dashboard tiles and tables. Pure: the caller passes the events it wants counted. */

export interface BusyDay {
  date: string
  impact: Impact
  /** The day's real events (placeholders left out), highest impact first. */
  events: CalendarEvent[]
}

export interface DashboardStats {
  total: number
  byStatus: Record<EventStatus, number>
  /** All nine categories, in EVENT_CATEGORIES order, zeros included. */
  byCategory: { category: EventCategory; count: number }[]
  /** 2027 days whose dayImpact is each level. */
  dayCounts: Record<Impact, number>
  /** Twelve entries, 0-based month: days at High and at Peak. */
  months: { month: number; high: number; peak: number }[]
  busiestDays: BusyDay[]
}

function emptyImpactCounts(): Record<Impact, number> {
  return { low: 0, medium: 0, high: 0, peak: 0 }
}

/**
 * Ranks days by dayImpact (high to low), then by the number of real events that
 * day (more first), then by date (earlier first). Placeholders never make a day busy.
 */
export function dashboardStats(events: readonly CalendarEvent[], busiestCount = 10): DashboardStats {
  const byStatus: Record<EventStatus, number> = { confirmed: 0, tbc: 0, placeholder: 0 }
  for (const event of events) byStatus[event.status]++

  const categoryCounts = new Map<EventCategory, number>(EVENT_CATEGORIES.map((category) => [category, 0]))
  for (const event of events) {
    categoryCounts.set(event.category, (categoryCounts.get(event.category) ?? 0) + 1)
  }

  const dayCounts = emptyImpactCounts()
  const months = Array.from({ length: 12 }, (_, month) => ({ month, high: 0, peak: 0 }))
  const busy: BusyDay[] = []

  for (const date of yearDays()) {
    const impact = dayImpact(events, date)
    if (impact === undefined) continue
    dayCounts[impact]++
    const month = months[parseISO(date).getMonth()]
    if (month && impact === 'high') month.high++
    if (month && impact === 'peak') month.peak++

    const real = eventsOnDay(events, date).filter((event) => event.status !== 'placeholder')
    busy.push({ date, impact, events: real })
  }

  busy.sort(
    (a, b) =>
      compareImpactDesc(a.impact, b.impact) ||
      b.events.length - a.events.length ||
      (a.date < b.date ? -1 : a.date > b.date ? 1 : 0),
  )

  return {
    total: events.length,
    byStatus,
    byCategory: EVENT_CATEGORIES.map((category) => ({ category, count: categoryCounts.get(category) ?? 0 })),
    dayCounts,
    months,
    busiestDays: busy.slice(0, busiestCount),
  }
}
