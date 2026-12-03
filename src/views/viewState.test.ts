import { describe, expect, it } from 'vitest'
import { FIRST_WEEK, LAST_WEEK } from '../domain/calendar'
import { DEFAULT_GAP_MIN_DAYS } from '../domain/gaps'
import { NO_FILTERS } from '../domain/filters'
import {
  DEFAULT_VIEW_STATE,
  openWeek,
  parseViewState,
  serializeViewState,
  switchView,
  type ViewState,
} from './viewState'

describe('parseViewState', () => {
  it('returns the defaults for an empty query string', () => {
    expect(parseViewState('')).toEqual(DEFAULT_VIEW_STATE)
  })

  it('reads the view and the month (1-based in the URL)', () => {
    const state = parseViewState('?view=month&month=3')
    expect(state.view).toBe('month')
    expect(state.month).toBe(2)
  })

  it('snaps a week to its Monday', () => {
    expect(parseViewState('?view=week&week=2027-03-17').week).toBe('2027-03-15')
  })

  it('clamps weeks into 2027 and rejects invalid dates', () => {
    expect(parseViewState('?week=2026-12-01').week).toBe(FIRST_WEEK)
    expect(parseViewState('?week=2028-01-05').week).toBe(LAST_WEEK)
    expect(parseViewState('?week=2027-02-30').week).toBe(FIRST_WEEK)
  })

  it('keeps only known filter values, in enum order, without duplicates', () => {
    const state = parseViewState('?cat=sport,bogus,concert,sport&impact=peak,high')
    expect(state.filters.categories).toEqual(['concert', 'sport'])
    expect(state.filters.impacts).toEqual(['high', 'peak'])
  })

  it('falls back to the defaults for unknown or out-of-range values', () => {
    expect(parseViewState('?view=nope&month=13&gap=4')).toEqual(DEFAULT_VIEW_STATE)
  })

  it('reads the gap length, 3 or 7', () => {
    expect(parseViewState('?gap=3').gapMinDays).toBe(3)
    expect(parseViewState('?gap=7').gapMinDays).toBe(7)
    expect(parseViewState('?gap=7').gapMinDays).not.toBe(DEFAULT_GAP_MIN_DAYS)
  })

  it('decodes the search text', () => {
    expect(parseViewState('?q=Bord%20G%C3%A1is').filters.query).toBe('Bord Gáis')
  })
})

describe('serializeViewState', () => {
  it('writes nothing for the defaults', () => {
    expect(serializeViewState(DEFAULT_VIEW_STATE, false)).toBe('')
  })

  it('writes a bare sample flag for sample data', () => {
    expect(serializeViewState(DEFAULT_VIEW_STATE, true)).toBe('sample')
  })

  it('writes the month view for March on sample data', () => {
    const state: ViewState = { ...DEFAULT_VIEW_STATE, view: 'month', month: 2 }
    expect(serializeViewState(state, true)).toBe('sample&view=month&month=3')
  })

  it('encodes the search text and keeps commas unencoded', () => {
    const state: ViewState = {
      ...DEFAULT_VIEW_STATE,
      filters: { ...NO_FILTERS, query: 'Bord Gáis', categories: ['concert', 'sport'] },
    }
    const text = serializeViewState(state, false)
    expect(text).toContain('q=Bord%20G%C3%A1is')
    expect(text).toContain('cat=concert,sport')
  })

  it('survives a round trip with every field set', () => {
    const state: ViewState = {
      view: 'week',
      month: 6,
      week: '2027-06-21',
      filters: { categories: ['concert', 'tourism_peak'], impacts: ['high', 'peak'], statuses: ['tbc'], query: 'a&b c+d' },
      gapMinDays: 7,
    }
    expect(parseViewState('?' + serializeViewState(state, false))).toEqual(state)
  })
})

describe('switchView', () => {
  it('opens the week of the current month when the week is outside it', () => {
    expect(switchView({ ...DEFAULT_VIEW_STATE, month: 2 }, 'week').week).toBe('2027-03-01')
  })

  it('keeps the week when it already touches the month', () => {
    expect(switchView({ ...DEFAULT_VIEW_STATE, month: 2, week: '2027-03-15' }, 'week').week).toBe('2027-03-15')
  })

  it('takes the month from the Thursday of the week', () => {
    expect(switchView({ ...DEFAULT_VIEW_STATE, week: '2027-03-29' }, 'month').month).toBe(3)
  })

  it('clamps the month into 2027', () => {
    expect(switchView(DEFAULT_VIEW_STATE, 'month').month).toBe(0)
  })

  it('changes only the view for the year and dashboard', () => {
    const state: ViewState = { ...DEFAULT_VIEW_STATE, month: 5 }
    expect(switchView(state, 'dashboard')).toEqual({ ...state, view: 'dashboard' })
    expect(switchView(state, 'year')).toEqual({ ...state, view: 'year' })
  })
})

describe('openWeek', () => {
  it('opens the week view on the Monday of the clicked day', () => {
    expect(openWeek(DEFAULT_VIEW_STATE, '2027-06-26')).toMatchObject({ view: 'week', week: '2027-06-21' })
  })
})
