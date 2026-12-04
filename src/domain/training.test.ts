import { describe, expect, it } from 'vitest'
import { loadData } from '../data/loadData'
import {
  clashOnDay,
  clashingTrainings,
  departmentHours,
  suggestQuietDays,
  trainingClash,
  trainingClashes,
  trainingHours,
} from './training'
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
    title: 'Sample: Briefing',
    department: 'FOH',
    trainer: 'Sample Trainer',
    date: '2027-06-10',
    start_time: '10:00',
    end_time: '11:00',
    attendees: [],
    mandatory: false,
    status: 'planned',
    ...overrides,
  }
}

// June 2027: Monday 7, 14 and 21.
const EVENTS = [
  makeEvent({ id: 'concert', impact: 'peak', start_date: '2027-06-12', end_date: '2027-06-14' }),
  makeEvent({ id: 'low', impact: 'low', start_date: '2027-06-15', end_date: '2027-06-15' }),
  makeEvent({ id: 'match', category: 'sport', impact: 'high', start_date: '2027-06-16', end_date: '2027-06-16' }),
  makeEvent({ id: 'medium', impact: 'medium', start_date: '2027-06-17', end_date: '2027-06-17' }),
  makeEvent({ id: 'slot', status: 'placeholder', impact: 'peak', start_date: '2027-06-18', end_date: '2027-06-18' }),
  makeEvent({ id: 'party', category: 'private_event', source_url: undefined, impact: 'high', start_date: '2027-06-21', end_date: '2027-06-21' }),
]

describe('clashOnDay', () => {
  it('is the level of a High or Peak day, our own events included', () => {
    expect(clashOnDay(EVENTS, '2027-06-13')).toBe('peak')
    expect(clashOnDay(EVENTS, '2027-06-16')).toBe('high')
    expect(clashOnDay(EVENTS, '2027-06-21')).toBe('high')
  })

  it('is undefined on Medium, Low, empty and placeholder-only days', () => {
    expect(clashOnDay(EVENTS, '2027-06-17')).toBeUndefined()
    expect(clashOnDay(EVENTS, '2027-06-15')).toBeUndefined()
    expect(clashOnDay(EVENTS, '2027-06-10')).toBeUndefined()
    expect(clashOnDay(EVENTS, '2027-06-18')).toBeUndefined()
  })
})

describe('trainingClash', () => {
  it('flags planned and confirmed sessions on a busy day', () => {
    expect(trainingClash(EVENTS, makeTraining({ id: 'a', date: '2027-06-12' }))).toBe('peak')
    expect(trainingClash(EVENTS, makeTraining({ id: 'b', date: '2027-06-16', status: 'confirmed' }))).toBe('high')
  })

  it('ignores done and cancelled sessions', () => {
    expect(trainingClash(EVENTS, makeTraining({ id: 'c', date: '2027-06-12', status: 'done' }))).toBeUndefined()
    expect(trainingClash(EVENTS, makeTraining({ id: 'd', date: '2027-06-12', status: 'cancelled' }))).toBeUndefined()
  })
})

describe('trainingClashes', () => {
  it('maps only the clashing sessions', () => {
    const trainings = [
      makeTraining({ id: 'a', date: '2027-06-12' }),
      makeTraining({ id: 'b', date: '2027-06-10' }),
      makeTraining({ id: 'c', date: '2027-06-16', status: 'done' }),
    ]
    expect(trainingClashes(EVENTS, trainings)).toEqual(new Map([['a', 'peak']]))
  })
})

describe('suggestQuietDays', () => {
  it('prefers quiet weekdays near the day, then days with fewer sessions', () => {
    const trainings = [
      makeTraining({ id: 'busy', date: '2027-06-10' }),
      makeTraining({ id: 'gone', date: '2027-06-09', status: 'cancelled' }),
    ]
    expect(suggestQuietDays(EVENTS, trainings, '2027-06-14')).toEqual([
      { date: '2027-06-09', impact: undefined, sessions: 0 },
      { date: '2027-06-08', impact: undefined, sessions: 0 },
      { date: '2027-06-07', impact: undefined, sessions: 0 },
    ])
  })

  it('ranks quiet Friday to Sunday before Low and Medium days, and never offers High or Peak', () => {
    const days = suggestQuietDays(EVENTS, [], '2027-06-14', 15).map((day) => day.date)
    expect(days).toEqual([
      '2027-06-10',
      '2027-06-09',
      '2027-06-08',
      '2027-06-07',
      '2027-06-11',
      '2027-06-18',
      '2027-06-19',
      '2027-06-20',
      '2027-06-15',
      '2027-06-17',
    ])
  })

  it('suggests 10, 9 and 15 June for the sample briefing on the Arena concert day', () => {
    const { events, trainings } = loadData('sample')
    expect(suggestQuietDays(events, trainings, '2027-06-12').map((day) => day.date)).toEqual([
      '2027-06-10',
      '2027-06-09',
      '2027-06-15',
    ])
  })

  it('stays inside 2027', () => {
    const days = suggestQuietDays([], [], '2027-01-02', 15).map((day) => day.date)
    expect(days[0]).toBe('2027-01-04')
    expect(days.every((day) => day >= '2027-01-01')).toBe(true)
    expect(days).toHaveLength(8)
  })
})

describe('hours', () => {
  it('measures a session in hours', () => {
    expect(trainingHours(makeTraining({ id: 'a', start_time: '10:00', end_time: '11:30' }))).toBe(1.5)
    expect(trainingHours(makeTraining({ id: 'b', start_time: '09:45', end_time: '10:00' }))).toBe(0.25)
  })

  it('totals the sample sessions per department, without cancelled ones', () => {
    const { trainings } = loadData('sample')
    expect(departmentHours(trainings)).toEqual([
      { department: 'FOH', sessions: 2, hours: 3 },
      { department: 'BOH', sessions: 1, hours: 1.5 },
      { department: 'Bar', sessions: 1, hours: 2 },
      { department: 'Rock Shop', sessions: 1, hours: 1 },
      { department: 'Management', sessions: 1, hours: 1 },
      { department: 'All', sessions: 2, hours: 3 },
    ])
  })
})

describe('clashingTrainings', () => {
  it('finds the one sample clash: the briefing on the Arena concert day', () => {
    const { events, trainings } = loadData('sample')
    const clashes = trainingClashes(events, trainings)
    expect(clashingTrainings(trainings, clashes).map((training) => `${training.date} ${training.title}`)).toEqual([
      '2027-06-12 Sample: Management briefing',
    ])
  })
})
