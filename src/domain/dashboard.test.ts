import { describe, expect, it } from 'vitest'
import { dashboardStats } from './dashboard'
import type { CalendarEvent } from './types'

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Event',
    start_date: '2027-06-15',
    end_date: '2027-06-15',
    category: 'concert',
    impact: 'medium',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

describe('dashboardStats', () => {
  it('is empty for no events', () => {
    const stats = dashboardStats([])
    expect(stats.total).toBe(0)
    expect(stats.busiestDays).toEqual([])
    expect(stats.months).toHaveLength(12)
  })

  it('counts status and category, zeros included', () => {
    const stats = dashboardStats([
      makeEvent({ id: '1', category: 'sport', status: 'confirmed' }),
      makeEvent({ id: '2', category: 'sport', status: 'tbc' }),
      makeEvent({ id: '3', category: 'cruise', status: 'placeholder' }),
    ])
    expect(stats.total).toBe(3)
    expect(stats.byStatus).toEqual({ confirmed: 1, tbc: 1, placeholder: 1 })
    expect(stats.byCategory).toHaveLength(9)
    expect(stats.byCategory.find((row) => row.category === 'sport')?.count).toBe(2)
    expect(stats.byCategory.find((row) => row.category === 'cruise')?.count).toBe(1)
    expect(stats.byCategory.find((row) => row.category === 'festival')?.count).toBe(0)
  })

  it('counts peak days and March high and peak days', () => {
    const peak = makeEvent({ id: 'p', start_date: '2027-03-13', end_date: '2027-03-17', impact: 'peak' })
    const high = makeEvent({ id: 'h', start_date: '2027-03-17', end_date: '2027-03-17', impact: 'high' })
    const stats = dashboardStats([peak, high])
    expect(stats.dayCounts).toEqual({ peak: 5, high: 0, medium: 0, low: 0 })
    expect(stats.months[2]).toEqual({ month: 2, high: 0, peak: 5 })
  })

  it('ranks busy days by impact, then event count, then date', () => {
    const peakA = makeEvent({ id: 'A', title: 'Sample: A', start_date: '2027-06-26', end_date: '2027-06-26', impact: 'peak' })
    const highB = makeEvent({ id: 'B', title: 'Sample: B', start_date: '2027-06-26', end_date: '2027-06-26', impact: 'high' })
    const highC = makeEvent({ id: 'C', title: 'Sample: C', start_date: '2027-06-25', end_date: '2027-06-25', impact: 'high' })
    const stats = dashboardStats([peakA, highB, highC], 2)
    expect(stats.busiestDays).toEqual([
      { date: '2027-06-26', impact: 'peak', events: [peakA, highB] },
      { date: '2027-06-25', impact: 'high', events: [highC] },
    ])
  })

  it('leaves placeholders out of the busiest days', () => {
    const slot = makeEvent({ id: 's', start_date: '2027-06-26', end_date: '2027-06-26', impact: 'peak', status: 'placeholder' })
    expect(dashboardStats([slot]).busiestDays).toEqual([])
  })
})
