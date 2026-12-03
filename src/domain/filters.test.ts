import { describe, expect, it } from 'vitest'
import { EVENT_CATEGORIES } from './schemas'
import {
  NO_FILTERS,
  filterEvents,
  isFiltering,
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
  it('keeps everything with no filters', () => {
    expect(filterEvents(events, NO_FILTERS).map((event) => event.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('filters by one category', () => {
    expect(filterEvents(events, withFilters({ categories: ['sport'] })).map((e) => e.id)).toEqual(['b'])
  })

  it('combines two impacts with OR', () => {
    expect(filterEvents(events, withFilters({ impacts: ['high', 'peak'] })).map((e) => e.id)).toEqual(['a', 'b'])
  })

  it('combines a category and a status with AND', () => {
    expect(
      filterEvents(events, withFilters({ categories: ['cruise', 'sport'], statuses: ['tbc'] })).map((e) => e.id),
    ).toEqual(['c'])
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
    expect(filterEvents([...events].reverse(), withFilters({ impacts: ['high', 'peak'] })).map((e) => e.id)).toEqual([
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
})

describe('toggleValue', () => {
  it('adds a value in the given order', () => {
    expect(toggleValue(['sport'], 'concert', EVENT_CATEGORIES)).toEqual(['concert', 'sport'])
  })

  it('removes a value that is already there', () => {
    expect(toggleValue(['concert', 'sport'], 'sport', EVENT_CATEGORIES)).toEqual(['concert'])
  })
})
