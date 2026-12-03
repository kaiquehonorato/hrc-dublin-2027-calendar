import { describe, expect, it } from 'vitest'
import {
  columnOf,
  dayImpact,
  daysInMonth,
  eventDescription,
  eventLabel,
  formatDateRange,
  isWeekendColumn,
  layoutMonth,
  monthOffset,
  trainingDescription,
  trainingsByDay,
} from './poster'
import type { CalendarEvent, Training } from './types'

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

function makeTraining(overrides: Partial<Training> & { id: string }): Training {
  return {
    title: 'Sample: Training',
    department: 'FOH',
    trainer: 'Sample Trainer',
    date: '2027-03-08',
    start_time: '10:00',
    end_time: '11:30',
    attendees: [],
    mandatory: false,
    status: 'planned',
    ...overrides,
  }
}

describe('monthOffset', () => {
  it('gives the weekday of the 1st, Monday = 0', () => {
    expect(monthOffset(0)).toBe(4) // 1 Jan 2027 is a Friday
    expect(monthOffset(1)).toBe(0) // 1 Feb 2027 is a Monday
    expect(monthOffset(7)).toBe(6) // 1 Aug 2027 is a Sunday
  })
})

describe('daysInMonth', () => {
  it('counts days, including February 2027', () => {
    expect(daysInMonth(1)).toBe(28)
    expect(daysInMonth(7)).toBe(31)
  })
})

describe('columnOf', () => {
  it('maps dates to month and column, parsed as local time', () => {
    expect(columnOf('2027-01-01')).toEqual({ month: 0, column: 5 })
    expect(columnOf('2027-08-31')).toEqual({ month: 7, column: 37 })
    expect(columnOf('2027-03-28')).toEqual({ month: 2, column: 28 }) // Irish DST change
    expect(columnOf('2027-10-31')).toEqual({ month: 9, column: 35 }) // DST change
  })
})

describe('isWeekendColumn', () => {
  it('marks Saturday and Sunday columns', () => {
    expect(isWeekendColumn(6)).toBe(true)
    expect(isWeekendColumn(7)).toBe(true)
    expect(isWeekendColumn(1)).toBe(false)
    expect(isWeekendColumn(8)).toBe(false)
  })
})

describe('layoutMonth', () => {
  it('splits a cross-month event into a continuing bar in each month', () => {
    const event = makeEvent({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      start_date: '2027-07-30',
      end_date: '2027-08-02',
    })

    const july = layoutMonth([event], 6)
    expect(july.bars).toHaveLength(1)
    expect(july.bars[0]).toMatchObject({
      startColumn: 33,
      endColumn: 34,
      continuesBefore: false,
      continuesAfter: true,
    })

    const august = layoutMonth([event], 7)
    expect(august.bars).toHaveLength(1)
    expect(august.bars[0]).toMatchObject({
      startColumn: 7,
      endColumn: 8,
      continuesBefore: true,
      continuesAfter: false,
    })
  })

  it('leaves out events that do not touch the month', () => {
    const event = makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3302', start_date: '2027-02-10', end_date: '2027-02-12' })
    expect(layoutMonth([event], 5).bars).toHaveLength(0)
  })

  it('puts two non-overlapping events in the same lane', () => {
    const first = makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3303', start_date: '2027-06-01', end_date: '2027-06-03' })
    const second = makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3304', start_date: '2027-06-10', end_date: '2027-06-12' })
    const layout = layoutMonth([first, second], 5)
    expect(layout.bars.map((bar) => bar.lane)).toEqual([0, 0])
  })

  it('shows three of five events on one day and counts two as hidden', () => {
    const events = [
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3310', title: 'Sample: A', impact: 'low' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3311', title: 'Sample: B', impact: 'low' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3312', title: 'Sample: C', impact: 'medium' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3313', title: 'Sample: D', impact: 'high' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3314', title: 'Sample: E', impact: 'peak' }),
    ]
    const layout = layoutMonth(events, 5)
    expect(layout.bars).toHaveLength(3)
    expect(layout.hiddenByDay.get(15)).toBe(2)
  })

  it('keeps a peak event visible even when it is listed last', () => {
    const events = [
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3320', title: 'Sample: A', impact: 'low' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3321', title: 'Sample: B', impact: 'low' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3322', title: 'Sample: C', impact: 'medium' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3323', title: 'Sample: D', impact: 'high' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3324', title: 'Sample: Last peak', impact: 'peak' }),
    ]
    const layout = layoutMonth(events, 5)
    const titles = layout.bars.map((bar) => bar.event.title)
    expect(titles).toContain('Sample: Last peak')
  })
})

describe('dayImpact', () => {
  const date = '2027-06-15'

  it('returns the highest impact covering the date', () => {
    const events = [
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3330', impact: 'low' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3331', impact: 'high' }),
    ]
    expect(dayImpact(events, date)).toBe('high')
  })

  it('ignores a placeholder', () => {
    const events = [
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3332', impact: 'peak', status: 'placeholder' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3333', impact: 'medium' }),
    ]
    expect(dayImpact(events, date)).toBe('medium')
    expect(dayImpact([events[0]!], date)).toBeUndefined()
  })

  it('returns undefined when no event covers the date', () => {
    const events = [makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3334', start_date: '2027-06-20', end_date: '2027-06-21' })]
    expect(dayImpact(events, date)).toBeUndefined()
  })
})

describe('trainingsByDay', () => {
  it('drops cancelled trainings and groups by day', () => {
    const trainings = [
      makeTraining({ id: '7c9e6679-7425-40de-944b-e07fc1f90ae1', date: '2027-03-08' }),
      makeTraining({ id: '7c9e6679-7425-40de-944b-e07fc1f90ae2', date: '2027-03-08' }),
      makeTraining({ id: '7c9e6679-7425-40de-944b-e07fc1f90ae3', date: '2027-03-09', status: 'cancelled' }),
      makeTraining({ id: '7c9e6679-7425-40de-944b-e07fc1f90ae4', date: '2027-04-01' }),
    ]
    const march = trainingsByDay(trainings, 2)
    expect(march.get(8)).toHaveLength(2)
    expect(march.has(9)).toBe(false)
    expect(march.has(1)).toBe(false)
  })
})

describe('text helpers', () => {
  it('formats date ranges', () => {
    expect(formatDateRange('2027-03-20', '2027-03-20')).toBe('20 Mar')
    expect(formatDateRange('2027-06-12', '2027-06-14')).toBe('12 to 14 Jun')
    expect(formatDateRange('2027-07-30', '2027-08-02')).toBe('30 Jul to 2 Aug')
  })

  it('describes a TBC event for screen readers and tooltips', () => {
    const event = makeEvent({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3340',
      title: 'Sample: Arena concert',
      start_date: '2027-06-12',
      end_date: '2027-06-14',
      impact: 'peak',
      status: 'tbc',
    })
    expect(eventDescription(event)).toBe('Sample: Arena concert, 12 to 14 Jun, peak impact, TBC')
    expect(eventLabel(event)).toBe('Sample: Arena concert · TBC')
  })

  it('leaves the label alone for a confirmed event', () => {
    const event = makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3341', title: 'Sample: Stadium match' })
    expect(eventLabel(event)).toBe('Sample: Stadium match')
  })

  it('describes a training tick', () => {
    const training = makeTraining({
      id: '7c9e6679-7425-40de-944b-e07fc1f90ae5',
      title: 'Sample: Allergen refresher',
      department: 'FOH',
      date: '2027-03-08',
      start_time: '10:00',
      end_time: '11:30',
    })
    expect(trainingDescription(training)).toBe('Sample: Allergen refresher, FOH, 10:00 to 11:30, 8 Mar')
  })
})
