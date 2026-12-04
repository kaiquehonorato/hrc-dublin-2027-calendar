import { describe, expect, it } from 'vitest'
import {
  addEventChange,
  daysBetween,
  deleteEventChange,
  editEventChange,
  grabbedDay,
  moveEvent,
  shiftEvent,
} from './eventEdits'
import type { CalendarEvent } from './types'

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Show',
    start_date: '2027-03-10',
    end_date: '2027-03-12',
    category: 'concert',
    impact: 'medium',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

const SHOW = makeEvent({ id: 'a' })
const NEW_YEARS_EVE = makeEvent({ id: 'b', start_date: '2027-12-30', end_date: '2027-12-31' })

describe('daysBetween', () => {
  it('counts calendar days, negative when going back', () => {
    expect(daysBetween('2027-03-10', '2027-03-12')).toBe(2)
    expect(daysBetween('2027-03-12', '2027-03-10')).toBe(-2)
  })

  it('is not thrown off by the clock changes', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(daysBetween('2027-10-30', '2027-11-01')).toBe(2)
  })
})

describe('shiftEvent', () => {
  it('moves both dates and keeps the length', () => {
    expect(shiftEvent(SHOW, 3)).toEqual({ ...SHOW, start_date: '2027-03-13', end_date: '2027-03-15' })
  })

  it('refuses to leave 2027', () => {
    expect(shiftEvent(SHOW, -70)).toBeUndefined()
    expect(shiftEvent(NEW_YEARS_EVE, 1)).toBeUndefined()
  })
})

describe('grabbedDay', () => {
  it('keeps a day inside the event', () => {
    expect(grabbedDay(SHOW, '2027-03-11')).toBe('2027-03-11')
  })

  it('clamps a run-on label to the last day, and an unknown point to the first', () => {
    expect(grabbedDay(SHOW, '2027-03-14')).toBe('2027-03-12')
    expect(grabbedDay(SHOW, '2027-03-01')).toBe('2027-03-10')
    expect(grabbedDay(SHOW, undefined)).toBe('2027-03-10')
  })
})

describe('moveEvent', () => {
  it('moves every day by the distance from the grabbed day to the drop day', () => {
    expect(moveEvent(SHOW, '2027-03-11', '2027-03-20')).toEqual({
      ok: true,
      change: {
        entity: 'event',
        label: 'Moved Sample: Show to 19 to 21 March',
        before: SHOW,
        after: { ...SHOW, start_date: '2027-03-19', end_date: '2027-03-21' },
      },
    })
  })

  it('does nothing when dropped on the grabbed day', () => {
    expect(moveEvent(SHOW, '2027-03-11', '2027-03-11')).toEqual({ ok: false, reason: 'same-day' })
  })

  it('refuses a move out of 2027', () => {
    expect(moveEvent(NEW_YEARS_EVE, '2027-12-30', '2027-12-31')).toEqual({ ok: false, reason: 'outside-2027' })
  })
})

describe('changes', () => {
  it('labels add, edit and delete', () => {
    const renamed = { ...SHOW, title: 'Sample: Gig' }
    expect(addEventChange(SHOW)).toEqual({ entity: 'event', label: 'Added Sample: Show', before: null, after: SHOW })
    expect(editEventChange(SHOW, renamed)).toEqual({ entity: 'event', label: 'Edited Sample: Gig', before: SHOW, after: renamed })
  })

  it('deletes softly, with the timestamp it is given', () => {
    expect(deleteEventChange(SHOW, '2027-01-01T10:00:00.000Z')).toEqual({
      entity: 'event',
      label: 'Deleted Sample: Show',
      before: SHOW,
      after: { ...SHOW, deleted_at: '2027-01-01T10:00:00.000Z' },
    })
  })
})
