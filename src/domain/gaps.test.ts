import { describe, expect, it } from 'vitest'
import { DEFAULT_GAP_MIN_DAYS, findGaps, gapOn, quietWeekends } from './gaps'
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

describe('findGaps', () => {
  it('finds one whole-year gap when there are no events', () => {
    expect(findGaps([])).toEqual([
      { start: '2027-01-01', end: '2027-12-31', days: 365, weekends: 52, planned: [] },
    ])
  })

  it('splits the year around one high event', () => {
    const gaps = findGaps([makeEvent({ id: 'h', start_date: '2027-03-10', end_date: '2027-03-10', impact: 'high' })])
    expect(gaps.map((gap) => [gap.start, gap.end, gap.days, gap.weekends])).toEqual([
      ['2027-01-01', '2027-03-09', 68, 10],
      ['2027-03-11', '2027-12-31', 296, 42],
    ])
  })

  it('ignores a medium event', () => {
    const gaps = findGaps([makeEvent({ id: 'm', start_date: '2027-03-10', end_date: '2027-03-10', impact: 'medium' })])
    expect(gaps).toHaveLength(1)
    expect(gaps[0]?.days).toBe(365)
  })

  it('ignores a peak placeholder but lists it as planned', () => {
    const slot = makeEvent({
      id: 'p',
      title: 'Sample: Open slot',
      start_date: '2027-03-10',
      end_date: '2027-03-10',
      impact: 'peak',
      status: 'placeholder',
      category: 'private_event',
    })
    const gaps = findGaps([slot])
    expect(gaps).toHaveLength(1)
    expect(gaps[0]?.days).toBe(365)
    expect(gaps[0]?.planned.map((event) => event.id)).toEqual(['p'])
  })

  it('does not count our own promos and private bookings as demand (R4 fix)', () => {
    const promo = makeEvent({
      id: 'promo',
      title: 'Sample: Promo night',
      start_date: '2027-03-10',
      end_date: '2027-03-10',
      impact: 'peak',
      category: 'hrc_promo',
    })
    const booking = makeEvent({
      id: 'booking',
      title: 'Sample: Private party',
      start_date: '2027-03-12',
      end_date: '2027-03-12',
      impact: 'high',
      category: 'private_event',
    })
    const gaps = findGaps([booking, promo])
    expect(gaps).toHaveLength(1)
    expect(gaps[0]?.days).toBe(365)
    expect(gaps[0]?.planned.map((event) => event.id)).toEqual(['promo', 'booking'])
    expect(quietWeekends([promo, booking])).toHaveLength(52)
  })

  it('respects the minimum length', () => {
    const highs = [
      makeEvent({ id: 'h1', start_date: '2027-03-10', end_date: '2027-03-10', impact: 'high' }),
      makeEvent({ id: 'h2', start_date: '2027-03-14', end_date: '2027-03-14', impact: 'high' }),
    ]
    const three = findGaps(highs, 3).find((gap) => gap.start === '2027-03-11')
    expect(three).toMatchObject({ start: '2027-03-11', end: '2027-03-13', days: 3, weekends: 1 })
    expect(findGaps(highs, 5).some((gap) => gap.start === '2027-03-11')).toBe(false)
  })

  it('uses 5 days by default', () => {
    expect(DEFAULT_GAP_MIN_DAYS).toBe(5)
  })
})

describe('gapOn', () => {
  it('finds the gap holding a day', () => {
    const gaps = findGaps([makeEvent({ id: 'h', start_date: '2027-03-10', end_date: '2027-03-10', impact: 'high' })])
    expect(gapOn(gaps, '2027-03-11')?.start).toBe('2027-03-11')
    expect(gapOn(gaps, '2027-03-10')).toBeUndefined()
  })
})

describe('quietWeekends', () => {
  it('lists 52 Fridays from 1 January to 24 December when nothing is busy', () => {
    const weekends = quietWeekends([])
    expect(weekends).toHaveLength(52)
    expect(weekends[0]).toBe('2027-01-01')
    expect(weekends[51]).toBe('2027-12-24')
  })

  it('skips a weekend whose Saturday is busy', () => {
    const weekends = quietWeekends([makeEvent({ id: 'h', start_date: '2027-01-02', end_date: '2027-01-02', impact: 'high' })])
    expect(weekends[0]).toBe('2027-01-08')
  })
})
