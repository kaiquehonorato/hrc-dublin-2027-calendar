import { describe, expect, it } from 'vitest'
import {
  FIRST_WEEK,
  LAST_WEEK,
  clampWeek,
  eventsOnDay,
  firstOfMonth,
  formatDayLong,
  formatDayShort,
  formatWeekTitle,
  isInYear,
  isIsoDate,
  mondayOf,
  monthWeeks,
  shiftWeek,
  trainingsOnDay,
  weekDays,
  weekTouchesMonth,
} from './calendar'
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
    title: 'Allergen refresher',
    department: 'FOH',
    trainer: 'Sample trainer',
    date: '2027-03-17',
    start_time: '10:00',
    end_time: '11:30',
    attendees: [],
    mandatory: false,
    status: 'planned',
    ...overrides,
  }
}

describe('mondayOf', () => {
  it('finds the Monday of the ISO week', () => {
    expect(mondayOf('2027-01-01')).toBe('2026-12-28')
    expect(mondayOf('2027-03-17')).toBe('2027-03-15')
    expect(mondayOf('2027-03-21')).toBe('2027-03-15')
    expect(mondayOf('2027-12-31')).toBe('2027-12-27')
  })
})

describe('monthWeeks', () => {
  it('lists the Mondays of every week touching February 2027', () => {
    expect(monthWeeks(1)).toEqual(['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'])
  })

  it('lists the Mondays of every week touching August 2027', () => {
    expect(monthWeeks(7)).toEqual([
      '2027-07-26',
      '2027-08-02',
      '2027-08-09',
      '2027-08-16',
      '2027-08-23',
      '2027-08-30',
    ])
  })

  it('starts January with the Monday of the week holding 1 January', () => {
    const weeks = monthWeeks(0)
    expect(weeks).toHaveLength(5)
    expect(weeks[0]).toBe('2026-12-28')
  })
})

describe('weekDays', () => {
  it('lists seven dates, Monday first, across the March clock change', () => {
    const days = weekDays('2027-03-22')
    expect(days).toHaveLength(7)
    expect(days[0]).toBe('2027-03-22')
    expect(days[6]).toBe('2027-03-28')
  })

  it('crosses the October clock change', () => {
    expect(weekDays('2027-10-25')[6]).toBe('2027-10-31')
  })
})

describe('shiftWeek and clampWeek', () => {
  it('stops at the first and last week of 2027', () => {
    expect(shiftWeek(FIRST_WEEK, -1)).toBe(FIRST_WEEK)
    expect(shiftWeek('2027-12-20', 1)).toBe(LAST_WEEK)
    expect(shiftWeek(LAST_WEEK, 1)).toBe(LAST_WEEK)
  })

  it('moves by whole weeks inside the year', () => {
    expect(shiftWeek('2027-03-15', 1)).toBe('2027-03-22')
    expect(clampWeek('2027-03-15')).toBe('2027-03-15')
  })
})

describe('year and month checks', () => {
  it('knows which dates are in 2027', () => {
    expect(isInYear('2026-12-31')).toBe(false)
    expect(isInYear('2027-12-31')).toBe(true)
  })

  it('knows real YYYY-MM-DD dates', () => {
    expect(isIsoDate('2027-02-28')).toBe(true)
    expect(isIsoDate('2027-02-30')).toBe(false)
    expect(isIsoDate('2027-2-3')).toBe(false)
    expect(isIsoDate('')).toBe(false)
  })

  it('gives the 1st of a month', () => {
    expect(firstOfMonth(0)).toBe('2027-01-01')
    expect(firstOfMonth(11)).toBe('2027-12-01')
  })

  it('knows which weeks touch a month', () => {
    expect(weekTouchesMonth('2027-03-29', 3)).toBe(true)
    expect(weekTouchesMonth('2027-03-22', 3)).toBe(false)
  })
})

describe('eventsOnDay', () => {
  it('lists high before low before placeholder on the same day', () => {
    const placeholder = makeEvent({ id: 'p', title: 'Sample: Slot', status: 'placeholder', impact: 'peak' })
    const low = makeEvent({ id: 'l', title: 'Sample: Quiet', impact: 'low' })
    const high = makeEvent({ id: 'h', title: 'Sample: Big', impact: 'high' })
    const day = eventsOnDay([placeholder, low, high], '2027-06-15').map((event) => event.id)
    expect(day).toEqual(['h', 'l', 'p'])
  })

  it('only lists events that cover the day', () => {
    const later = makeEvent({ id: 'x', start_date: '2027-06-16', end_date: '2027-06-16' })
    expect(eventsOnDay([later], '2027-06-15')).toEqual([])
  })
})

describe('trainingsOnDay', () => {
  it('leaves out cancelled trainings and sorts by start time', () => {
    const late = makeTraining({ id: 't1', start_time: '14:00', end_time: '15:00' })
    const early = makeTraining({ id: 't2', start_time: '09:00', end_time: '10:00' })
    const cancelled = makeTraining({ id: 't3', status: 'cancelled' })
    const other = makeTraining({ id: 't4', date: '2027-03-18' })
    expect(trainingsOnDay([late, early, cancelled, other], '2027-03-17').map((t) => t.id)).toEqual(['t2', 't1'])
  })
})

describe('formatters', () => {
  it('formats a short day', () => {
    expect(formatDayShort('2027-03-17')).toBe('Wed 17 Mar')
  })

  it('formats a long day', () => {
    expect(formatDayLong('2027-03-17')).toBe('Wednesday 17 March')
  })

  it('formats a week title', () => {
    expect(formatWeekTitle('2026-12-28')).toBe('Week of 28 December 2026')
  })
})
