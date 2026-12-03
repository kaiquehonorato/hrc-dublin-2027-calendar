import { describe, expect, it } from 'vitest'
import {
  BAND_ROW,
  MAX_LANES,
  columnOf,
  dayImpact,
  daysInMonth,
  eventDescription,
  eventLabel,
  formatDateRange,
  isWeekendColumn,
  laneRow,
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

  it('checks every bar in a lane, not just the last one placed', () => {
    // Peaks go first: lane 0 gets 1-2 June, then 20 June. The high event on
    // 2 June must not join lane 0, although the last bar there (20 June) is clear of it.
    const events = [
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3350', start_date: '2027-06-01', end_date: '2027-06-02', impact: 'peak' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3351', start_date: '2027-06-20', end_date: '2027-06-20', impact: 'peak' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3352', start_date: '2027-06-02', end_date: '2027-06-02', impact: 'high' }),
    ]
    const lanes = Object.fromEntries(layoutMonth(events, 5).bars.map((bar) => [bar.event.id, bar.lane]))
    expect(lanes).toEqual({
      '3f2504e0-4f89-41d3-9a0c-0305e82c3350': 0,
      '3f2504e0-4f89-41d3-9a0c-0305e82c3351': 0,
      '3f2504e0-4f89-41d3-9a0c-0305e82c3352': 1,
    })
  })

  it('places real events before placeholders, whatever the impact', () => {
    const events = [
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3360', title: 'Sample: Slot A', impact: 'peak', status: 'placeholder' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3361', title: 'Sample: Slot B', impact: 'peak', status: 'placeholder' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3362', title: 'Sample: Slot C', impact: 'high', status: 'placeholder' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3363', title: 'Sample: Real gig', impact: 'low', status: 'tbc' }),
    ]
    const layout = layoutMonth(events, 5)
    expect(layout.bars.find((bar) => bar.lane === 0)?.event.title).toBe('Sample: Real gig')
    expect(layout.hiddenEvents.map((event) => event.title)).toEqual(['Sample: Slot C'])
  })

  it('lets a lone one-day label run on three free columns past its day', () => {
    const layout = layoutMonth([makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3390', start_date: '2027-03-10', end_date: '2027-03-10' })], 2)
    expect(layout.bars).toMatchObject([{ startColumn: 10, endColumn: 10, lane: 0, labelEndColumn: 13 }])
  })

  it('stops a run-on label at the end of the month', () => {
    const layout = layoutMonth([makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3391', start_date: '2027-03-30', end_date: '2027-03-30' })], 2)
    expect(layout.bars).toMatchObject([{ startColumn: 30, endColumn: 30, labelEndColumn: 31 }])
  })

  it('stops a run-on label before the next event in the same lane', () => {
    const layout = layoutMonth(
      [
        makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3392', start_date: '2027-03-10', end_date: '2027-03-10' }),
        makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3393', start_date: '2027-03-12', end_date: '2027-03-12' }),
      ],
      2,
    )
    expect(layout.bars).toMatchObject([
      { startColumn: 10, lane: 0, labelEndColumn: 11 },
      { startColumn: 12, lane: 0, labelEndColumn: 15 },
    ])
  })

  it('keeps a continuing bar label at its own end, and runs the next month on from its start', () => {
    const long = makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3394', start_date: '2027-03-30', end_date: '2027-04-02' })
    const march = layoutMonth([long], 2).bars
    const april = layoutMonth([long], 3).bars
    expect(march).toMatchObject([{ startColumn: 30, endColumn: 31, continuesAfter: true, labelEndColumn: 31 }])
    expect(april).toMatchObject([{ startColumn: 4, endColumn: 5, continuesBefore: true, labelEndColumn: 8 }])
  })

  it('splits a long event around a full day instead of hiding it for the whole month', () => {
    const market = makeEvent({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3370',
      title: 'Sample: Christmas market',
      start_date: '2027-12-01',
      end_date: '2027-12-24',
      impact: 'medium',
    })
    const gigs = ['71', '72', '73'].map((suffix) =>
      makeEvent({ id: `3f2504e0-4f89-41d3-9a0c-0305e82c33${suffix}`, start_date: '2027-12-10', end_date: '2027-12-10', impact: 'high' }),
    )
    const layout = layoutMonth([market, ...gigs], 11)
    const pieces = layout.bars.filter((bar) => bar.event.id === market.id)
    // December starts on a Wednesday (offset 2): 1 Dec is column 3, 10 Dec is column 12.
    expect(pieces).toMatchObject([
      { startColumn: 3, endColumn: 11, continuesBefore: false, continuesAfter: true, isFirstSegment: true, labelEndColumn: 11 },
      { startColumn: 13, endColumn: 26, continuesBefore: true, continuesAfter: false, isFirstSegment: false, labelEndColumn: 29 },
    ])
    expect([...layout.hiddenByDay]).toEqual([[10, 1]])
    expect(layout.hiddenEvents).toEqual([])
  })

  it('lists events with no bar at all as hidden events, in date order', () => {
    // Three peaks fill 14 and 15 June in every lane.
    const peaks = ['80', '81', '82'].map((suffix) =>
      makeEvent({ id: `3f2504e0-4f89-41d3-9a0c-0305e82c33${suffix}`, start_date: '2027-06-14', end_date: '2027-06-15', impact: 'peak' }),
    )
    const layout = layoutMonth(
      [
        ...peaks,
        makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3383', title: 'Sample: Later', start_date: '2027-06-15', end_date: '2027-06-15', impact: 'low' }),
        makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3384', title: 'Sample: Earlier', start_date: '2027-06-14', end_date: '2027-06-14', impact: 'low' }),
        // Partly blocked: keeps a piece on 16 June, so it is not listed as hidden.
        makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3385', title: 'Sample: Partly', start_date: '2027-06-15', end_date: '2027-06-16', impact: 'low' }),
      ],
      5,
    )
    expect(layout.hiddenEvents.map((event) => event.title)).toEqual(['Sample: Earlier', 'Sample: Later'])
    expect(layout.bars.filter((bar) => bar.event.title === 'Sample: Partly')).toMatchObject([
      { startColumn: 17, endColumn: 17, continuesBefore: true, continuesAfter: false }, // June starts on a Tuesday (offset 1)
    ])
    expect(layout.hiddenByDay.get(14)).toBe(1)
    expect(layout.hiddenByDay.get(15)).toBe(2)
  })

  it('returns bars in reading order: by start column, then lane', () => {
    const events = [
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3390', start_date: '2027-06-20', end_date: '2027-06-20', impact: 'peak' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3391', start_date: '2027-06-03', end_date: '2027-06-03', impact: 'low' }),
      makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3392', start_date: '2027-06-20', end_date: '2027-06-20', impact: 'high' }),
    ]
    const order = layoutMonth(events, 5).bars.map((bar) => `${bar.startColumn}:${bar.lane}`)
    expect(order).toEqual(['4:0', '21:0', '21:1'])
  })
})

describe('grid rows', () => {
  it('puts lanes under the day-number row and the band after the last lane', () => {
    expect(laneRow(0)).toBe(2)
    expect(laneRow(MAX_LANES - 1)).toBe(4)
    expect(BAND_ROW).toBe(5)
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

  it('sorts a day by start time', () => {
    const trainings = [
      makeTraining({ id: '7c9e6679-7425-40de-944b-e07fc1f90ae6', title: 'Sample: Late', start_time: '14:00', end_time: '15:00' }),
      makeTraining({ id: '7c9e6679-7425-40de-944b-e07fc1f90ae8', title: 'Sample: Early', start_time: '09:00', end_time: '10:00' }),
    ]
    expect(trainingsByDay(trainings, 2).get(8)?.map((training) => training.title)).toEqual([
      'Sample: Early',
      'Sample: Late',
    ])
  })
})

describe('text helpers', () => {
  it('formats date ranges', () => {
    expect(formatDateRange('2027-03-20', '2027-03-20')).toBe('20 March')
    expect(formatDateRange('2027-06-12', '2027-06-14')).toBe('12 to 14 June')
    expect(formatDateRange('2027-07-30', '2027-08-02')).toBe('30 July to 2 August')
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
    expect(eventDescription(event)).toBe('Sample: Arena concert, 12 to 14 June, peak impact, TBC')
    expect(eventLabel(event)).toBe('Sample: Arena concert · TBC')
  })

  it('leaves the label alone for a confirmed event', () => {
    const event = makeEvent({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3341', title: 'Sample: Stadium match' })
    expect(eventLabel(event)).toBe('Sample: Stadium match')
  })

  it('uses the short title on the bar but the full title in the description', () => {
    const event = makeEvent({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3342',
      title: 'Sample: Ireland v France',
      short_title: 'IRE v FRA',
      status: 'tbc',
    })
    expect(eventLabel(event)).toBe('IRE v FRA · TBC')
    expect(eventDescription(event)).toBe('Sample: Ireland v France, 15 June, medium impact, TBC')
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
    expect(trainingDescription(training)).toBe('Sample: Allergen refresher, FOH, 10:00 to 11:30, 8 March')
  })
})
