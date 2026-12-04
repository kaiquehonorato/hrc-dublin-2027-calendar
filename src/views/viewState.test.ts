import { describe, expect, it } from 'vitest'
import { FIRST_WEEK, LAST_WEEK } from '../domain/calendar'
import { DEFAULT_GAP_MIN_DAYS } from '../domain/gaps'
import { NO_FILTERS } from '../domain/filters'
import {
  DEFAULT_VIEW_STATE,
  changeDay,
  changeMonth,
  changeWeek,
  contextDate,
  openDay,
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
    expect(parseViewState('?view=week&week=2026-12-01').week).toBe(FIRST_WEEK)
    expect(parseViewState('?view=week&week=2028-01-05').week).toBe(LAST_WEEK)
    expect(parseViewState('?view=week&week=2027-02-30').week).toBe(FIRST_WEEK)
  })

  it('reads the switches that are off from one hide list, in enum order, dropping unknown values', () => {
    const state = parseViewState('?hide=sport,bogus,peak,training,concert,sport,tbc,low')
    expect(state.filters).toEqual({
      hiddenCategories: ['concert', 'sport'],
      hiddenImpacts: ['low', 'peak'],
      hiddenStatuses: ['tbc'],
      hideTraining: true,
      query: '',
    })
  })

  it("ignores Phase 4's show-only parameters", () => {
    expect(parseViewState('?cat=cruise&impact=high&status=tbc').filters).toEqual(NO_FILTERS)
  })

  it('falls back to the defaults for unknown or out-of-range values', () => {
    expect(parseViewState('?view=nope&month=13&gap=4')).toEqual(DEFAULT_VIEW_STATE)
  })

  it('reads the gap length, 3 or 7', () => {
    expect(parseViewState('?gap=3').gapMinDays).toBe(3)
    expect(parseViewState('?gap=7').gapMinDays).toBe(7)
    expect(parseViewState('?gap=7').gapMinDays).not.toBe(DEFAULT_GAP_MIN_DAYS)
  })

  it('puts month and week in step: the week wins in the Week view, the month everywhere else', () => {
    expect(parseViewState('?view=week&week=2027-06-23')).toMatchObject({ week: '2027-06-21', month: 5 })
    expect(parseViewState('?view=month&month=6')).toMatchObject({ month: 5, week: '2027-05-31' })
    expect(parseViewState('?month=3&week=2027-03-29')).toMatchObject({ month: 2, week: '2027-03-29' })
  })

  it('puts the day in step too: the day wins in the Day view', () => {
    expect(parseViewState('?view=day&day=2027-06-12&month=2')).toMatchObject({
      day: '2027-06-12',
      week: '2027-06-07',
      month: 5,
    })
    expect(parseViewState('?view=month&month=6&day=2027-03-03')).toMatchObject({ month: 5, day: '2027-06-01' })
    expect(parseViewState('?view=week&week=2027-06-07&day=2027-06-10')).toMatchObject({ day: '2027-06-10' })
  })

  it('reads only real days of 2027', () => {
    expect(parseViewState('?view=day&day=2027-02-30').day).toBe('2027-01-01')
    expect(parseViewState('?view=day&day=2028-01-01').day).toBe('2027-01-01')
  })

  it('decodes the search text', () => {
    expect(parseViewState('?q=Bord%20G%C3%A1is').filters.query).toBe('Bord Gáis')
  })

  it('reads the training view and its department', () => {
    const state = parseViewState('?view=training&month=6&dept=Rock%20Shop')
    expect(state).toMatchObject({ view: 'training', month: 5, department: 'Rock Shop' })
    const training: ViewState = { ...DEFAULT_VIEW_STATE, view: 'training', month: 5, department: 'Rock Shop' }
    expect(serializeViewState(training, 'live')).toBe('view=training&month=6&dept=Rock%20Shop')
  })

  it('reads a plus-encoded department and drops unknown ones', () => {
    expect(parseViewState('?dept=Rock+Shop').department).toBe('Rock Shop')
    expect(parseViewState('?dept=Kitchen').department).toBeNull()
  })
})

describe('serializeViewState', () => {
  it('writes nothing for the defaults', () => {
    expect(serializeViewState(DEFAULT_VIEW_STATE, 'live')).toBe('')
  })

  it('writes a bare sample flag for sample data', () => {
    expect(serializeViewState(DEFAULT_VIEW_STATE, 'sample')).toBe('sample')
  })

  it('keeps a bare backup flag for a backup file, so a reload opens the file screen, not the login (Phase 8 fix)', () => {
    const state: ViewState = { ...DEFAULT_VIEW_STATE, view: 'month', month: 2 }
    expect(serializeViewState(state, 'backup')).toBe('backup&view=month&month=3')
  })

  it('writes the month view for March on sample data', () => {
    const state: ViewState = { ...DEFAULT_VIEW_STATE, view: 'month', month: 2 }
    expect(serializeViewState(state, 'sample')).toBe('sample&view=month&month=3')
  })

  it('encodes the search text and keeps commas unencoded', () => {
    const state: ViewState = {
      ...DEFAULT_VIEW_STATE,
      filters: { ...NO_FILTERS, query: 'Bord Gáis', hiddenCategories: ['concert', 'sport'] },
    }
    const text = serializeViewState(state, 'live')
    expect(text).toContain('q=Bord%20G%C3%A1is')
    expect(text).toContain('hide=concert,sport')
  })

  it('writes the switches that are off as one hide list: categories, training, impacts, statuses', () => {
    const state: ViewState = {
      ...DEFAULT_VIEW_STATE,
      filters: { ...NO_FILTERS, hiddenCategories: ['cruise'], hideTraining: true, hiddenImpacts: ['low'], hiddenStatuses: ['placeholder'] },
    }
    expect(serializeViewState(state, 'sample')).toBe('sample&hide=cruise,training,low,placeholder')
  })

  it('writes the Day view and its day', () => {
    expect(serializeViewState(openDay(DEFAULT_VIEW_STATE, '2027-06-12'), 'live')).toBe(
      'view=day&month=6&week=2027-06-07&day=2027-06-12',
    )
  })

  it('survives a round trip with every field set', () => {
    const state: ViewState = {
      view: 'week',
      month: 5,
      week: '2027-06-21',
      day: '2027-06-23',
      filters: {
        hiddenCategories: ['concert', 'tourism_peak'],
        hiddenImpacts: ['high', 'peak'],
        hiddenStatuses: ['tbc'],
        hideTraining: true,
        query: 'a&b c+d',
      },
      gapMinDays: 7,
      department: 'Rock Shop',
    }
    expect(parseViewState('?' + serializeViewState(state, 'live'))).toEqual(state)
  })
})

describe('changeMonth', () => {
  it('moves the week to the week holding the 1st when the week is outside the month', () => {
    expect(changeMonth(DEFAULT_VIEW_STATE, 2)).toMatchObject({ month: 2, week: '2027-03-01' })
  })

  it('keeps the week when it already touches the month', () => {
    expect(changeMonth({ ...DEFAULT_VIEW_STATE, week: '2027-03-29' }, 2).week).toBe('2027-03-29')
  })

  it('keeps the day when it is in the month, and otherwise moves it to the 1st', () => {
    const june12 = changeDay(DEFAULT_VIEW_STATE, '2027-06-12')
    expect(changeMonth(june12, 5).day).toBe('2027-06-12')
    expect(changeMonth(june12, 6).day).toBe('2027-07-01')
  })

  it('keeps the day inside the week it keeps, so the Week and Day views agree (R5V fix)', () => {
    // From 1 April back to March: the week of 29 March touches March and stays, so the day is 29 March, not 1 March.
    const march = changeMonth(changeDay(DEFAULT_VIEW_STATE, '2027-04-01'), 2)
    expect(march).toMatchObject({ month: 2, week: '2027-03-29', day: '2027-03-29' })
    // From 31 May forward to June: the week of 31 May stays, and 31 May isn't in June, so the day is 1 June.
    expect(changeMonth(changeDay(DEFAULT_VIEW_STATE, '2027-05-31'), 5)).toMatchObject({ week: '2027-05-31', day: '2027-06-01' })
  })
})

describe('changeWeek', () => {
  it('snaps to the Monday and takes the month of the Thursday', () => {
    expect(changeWeek(DEFAULT_VIEW_STATE, '2027-03-31')).toMatchObject({ week: '2027-03-29', month: 3 })
  })

  it('keeps the month while the week still touches it', () => {
    expect(changeWeek({ ...DEFAULT_VIEW_STATE, month: 2 }, '2027-03-31')).toMatchObject({ week: '2027-03-29', month: 2 })
  })

  it('clamps into the weeks of 2027', () => {
    expect(changeWeek(DEFAULT_VIEW_STATE, '2026-12-01').week).toBe(FIRST_WEEK)
    expect(changeWeek(DEFAULT_VIEW_STATE, '2028-01-05')).toMatchObject({ week: LAST_WEEK, month: 11 })
  })

  it('keeps the day when it is in the week, and otherwise takes its first day in the month', () => {
    const june12 = changeDay(DEFAULT_VIEW_STATE, '2027-06-12')
    expect(changeWeek(june12, '2027-06-09').day).toBe('2027-06-12')
    expect(changeWeek(june12, '2027-06-16').day).toBe('2027-06-14')
    // The week of 31 May keeps June (it touches it), so its day is 1 June, not Monday 31 May.
    expect(changeWeek(june12, '2027-05-31')).toMatchObject({ month: 5, day: '2027-06-01' })
    expect(changeWeek(DEFAULT_VIEW_STATE, FIRST_WEEK).day).toBe('2027-01-01')
  })
})

describe('changeDay and openDay', () => {
  it('moves the week and the month with the day', () => {
    expect(changeDay(DEFAULT_VIEW_STATE, '2027-03-31')).toMatchObject({ day: '2027-03-31', week: '2027-03-29', month: 2 })
    expect(changeDay(DEFAULT_VIEW_STATE, '2027-01-01')).toMatchObject({ week: FIRST_WEEK, month: 0 })
  })

  it('keeps the day inside 2027', () => {
    expect(changeDay(DEFAULT_VIEW_STATE, '2026-12-31').day).toBe('2027-01-01')
    expect(changeDay(DEFAULT_VIEW_STATE, '2028-01-01').day).toBe('2027-12-31')
  })

  it('opens the Day view, and the other views follow it', () => {
    const day = openDay({ ...DEFAULT_VIEW_STATE, view: 'week' }, '2027-09-25')
    expect(day).toMatchObject({ view: 'day', day: '2027-09-25' })
    expect(switchView(day, 'week').week).toBe('2027-09-20')
    expect(switchView(day, 'month').month).toBe(8)
  })
})

describe('switchView', () => {
  it('changes only the view', () => {
    const state: ViewState = { ...DEFAULT_VIEW_STATE, month: 5, week: '2027-05-31' }
    for (const view of ['year', 'month', 'week', 'day', 'training', 'dashboard'] as const) {
      expect(switchView(state, view)).toEqual({ ...state, view })
    }
  })

  it('comes back to the month you left (R4 fix)', () => {
    const june = changeMonth({ ...DEFAULT_VIEW_STATE, view: 'month' }, 5)
    const back = switchView(switchView(june, 'year'), 'month')
    expect(back.month).toBe(5)
    expect(switchView(june, 'week').week).toBe('2027-05-31')
  })

  it('comes back to the week you left (R4 fix)', () => {
    const week = changeWeek({ ...DEFAULT_VIEW_STATE, view: 'week' }, '2027-02-08')
    expect(switchView(switchView(week, 'dashboard'), 'week').week).toBe('2027-02-08')
    expect(switchView(week, 'month').month).toBe(1)
  })

  it('keeps March after opening the week of 31 March from the March view (R4 fix)', () => {
    const march = changeMonth({ ...DEFAULT_VIEW_STATE, view: 'month' }, 2)
    expect(switchView(openWeek(march, '2027-03-31'), 'month').month).toBe(2)
  })
})

describe('openWeek', () => {
  it('opens the week view on the Monday of the clicked day', () => {
    expect(openWeek(DEFAULT_VIEW_STATE, '2027-06-26')).toMatchObject({ view: 'week', week: '2027-06-21', month: 5 })
  })
})

describe('contextDate', () => {
  it('is the 1st of the month outside the Week view', () => {
    expect(contextDate(DEFAULT_VIEW_STATE)).toBe('2027-01-01')
    expect(contextDate({ ...DEFAULT_VIEW_STATE, month: 5 })).toBe('2027-06-01')
  })

  it('is the day in the Day view', () => {
    expect(contextDate(openDay(DEFAULT_VIEW_STATE, '2027-06-12'))).toBe('2027-06-12')
  })

  it('is the Monday in the Week view, and 1 January for the first week', () => {
    expect(contextDate({ ...DEFAULT_VIEW_STATE, view: 'week', week: '2027-03-15', month: 2 })).toBe('2027-03-15')
    expect(contextDate({ ...DEFAULT_VIEW_STATE, view: 'week' })).toBe('2027-01-01')
  })
})
