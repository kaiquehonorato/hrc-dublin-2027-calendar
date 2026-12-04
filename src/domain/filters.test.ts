import { describe, expect, it } from 'vitest'
import { EVENT_CATEGORIES } from './schemas'
import {
  NO_FILTERS,
  filterEvents,
  isFiltering,
  isShowingAll,
  toggleValue,
  type EventFilters,
} from './filters'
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

const events: CalendarEvent[] = [
  makeEvent({ id: 'a', title: 'Concert at the arena', category: 'concert', impact: 'high', status: 'confirmed', venue: 'Bord Gáis Energy Theatre' }),
  makeEvent({ id: 'b', title: 'IRE v ENG', short_title: 'IRE v ENG', category: 'sport', impact: 'peak', status: 'confirmed' }),
  makeEvent({ id: 'c', title: 'Cruise call', category: 'cruise', impact: 'low', status: 'tbc' }),
  makeEvent({ id: 'd', title: 'Own promo', category: 'hrc_promo', impact: 'medium', status: 'placeholder' }),
]

function withFilters(overrides: Partial<EventFilters>): EventFilters {
  return { ...NO_FILTERS, ...overrides }
}

describe('filterEvents', () => {
  it('keeps everything with every switch on', () => {
    expect(filterEvents(events, NO_FILTERS).map((event) => event.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('hides a category that is switched off', () => {
    expect(filterEvents(events, withFilters({ hiddenCategories: ['cruise'] })).map((e) => e.id)).toEqual(['a', 'b', 'd'])
  })

  it('hides every impact level that is switched off', () => {
    expect(filterEvents(events, withFilters({ hiddenImpacts: ['low', 'medium'] })).map((e) => e.id)).toEqual(['a', 'b'])
  })

  it('hides an event when any of its switches is off', () => {
    expect(
      filterEvents(events, withFilters({ hiddenCategories: ['sport'], hiddenStatuses: ['placeholder'] })).map((e) => e.id),
    ).toEqual(['a', 'c'])
  })

  it('hides no events when only Training is switched off', () => {
    expect(filterEvents(events, withFilters({ hideTraining: true }))).toHaveLength(4)
  })

  it('matches the venue without accents or case', () => {
    expect(filterEvents(events, withFilters({ query: 'gais' })).map((e) => e.id)).toEqual(['a'])
  })

  it('matches a short title with a space', () => {
    expect(filterEvents(events, withFilters({ query: 'ire v' })).map((e) => e.id)).toEqual(['b'])
  })

  it('ignores a query that is only spaces', () => {
    expect(filterEvents(events, withFilters({ query: '   ' }))).toHaveLength(4)
  })

  it('keeps the input order', () => {
    expect(filterEvents([...events].reverse(), withFilters({ hiddenImpacts: ['low', 'medium'] })).map((e) => e.id)).toEqual([
      'b',
      'a',
    ])
  })
})

describe('isFiltering', () => {
  it('is false with no filters and true with a query', () => {
    expect(isFiltering(NO_FILTERS)).toBe(false)
    expect(isFiltering({ ...NO_FILTERS, query: 'x' })).toBe(true)
    expect(isFiltering({ ...NO_FILTERS, query: '   ' })).toBe(false)
  })

  it('is false for a query of accents only, which matches everything (R4 fix)', () => {
    const accentsOnly = { ...NO_FILTERS, query: ' ^ · ' }
    expect(isFiltering(accentsOnly)).toBe(false)
    expect(filterEvents(events, accentsOnly)).toHaveLength(events.length)
  })

  it('is true for a switch that is off, but not for the Training switch', () => {
    expect(isFiltering(withFilters({ hiddenStatuses: ['tbc'] }))).toBe(true)
    expect(isFiltering(withFilters({ hideTraining: true }))).toBe(false)
  })
})

describe('isShowingAll', () => {
  it('is true only with every switch on and no search', () => {
    expect(isShowingAll(NO_FILTERS)).toBe(true)
    expect(isShowingAll(withFilters({ hideTraining: true }))).toBe(false)
    expect(isShowingAll(withFilters({ hiddenCategories: ['cruise'] }))).toBe(false)
    expect(isShowingAll(withFilters({ query: 'arena' }))).toBe(false)
    // "^" hides nothing, but Show all must still be able to clear it (R5V).
    expect(isShowingAll(withFilters({ query: '^' }))).toBe(false)
  })
})

describe('toggleValue', () => {
  it('adds a value in the given order', () => {
    expect(toggleValue(['sport'], 'concert', EVENT_CATEGORIES)).toEqual(['concert', 'sport'])
  })

  it('removes a value that is already there', () => {
    expect(toggleValue(['concert', 'sport'], 'sport', EVENT_CATEGORIES)).toEqual(['concert'])
  })
})
