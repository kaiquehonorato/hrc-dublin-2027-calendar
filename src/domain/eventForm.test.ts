import { describe, expect, it } from 'vitest'
import {
  draftFromEvent,
  eventFromDraft,
  newEventDraft,
  sameEventFields,
  setDraftStart,
  wholeNumber,
  type DraftResult,
} from './eventForm'
import type { CalendarEvent } from './types'

const SHOW: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Show',
  start_date: '2027-03-10',
  end_date: '2027-03-12',
  category: 'concert',
  impact: 'medium',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}

const DRAFT = draftFromEvent(SHOW)

function errorsOf(result: DraftResult) {
  return result.ok ? {} : result.errors
}

describe('draftFromEvent and eventFromDraft', () => {
  it('round-trips an event with every field set', () => {
    const full: CalendarEvent = {
      ...SHOW,
      short_title: 'Show',
      venue: 'Sample Hall',
      expected_attendance: 1200,
      notes: 'Doors 19:00',
      created_by: 'Sample Person',
    }
    expect(eventFromDraft(draftFromEvent(full), full)).toEqual({ ok: true, event: full })
  })

  it('trims text, turns blanks into "not set" and keeps fields the form does not show', () => {
    const result = eventFromDraft(
      { ...DRAFT, expected_attendance: ' 1200 ', short_title: ' ', venue: '' },
      { id: SHOW.id, created_by: 'Sample Person' },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.event.expected_attendance).toBe(1200)
    expect(result.event.short_title).toBeUndefined()
    expect(result.event.venue).toBeUndefined()
    expect(result.event.created_by).toBe('Sample Person')
  })
})

describe('eventFromDraft errors', () => {
  it('asks for a title', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, title: '  ' }, SHOW))).toEqual({ title: 'Required' })
  })

  it('puts an end before the start on the end date', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, end_date: '2027-03-09' }, SHOW))).toEqual({
      end_date: 'end_date must be on or after start_date',
    })
  })

  it('asks for a source on a confirmed outside event, not on a private event', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, source_url: '' }, SHOW))).toEqual({
      source_url: 'Confirmed concert events need a source_url',
    })
    expect(eventFromDraft({ ...DRAFT, source_url: '', category: 'private_event' }, SHOW).ok).toBe(true)
  })

  it('uses plain words for a bad number and a bad link', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, expected_attendance: 'abc' }, SHOW))).toEqual({
      expected_attendance: 'Enter a whole number, 0 or more',
    })
    expect(errorsOf(eventFromDraft({ ...DRAFT, expected_attendance: '12.5' }, SHOW))).toEqual({
      expected_attendance: 'Enter a whole number, 0 or more',
    })
    expect(errorsOf(eventFromDraft({ ...DRAFT, source_url: 'nope' }, SHOW))).toEqual({
      source_url: 'Enter a full link that starts with https://',
    })
  })

  it('refuses half-typed numbers instead of dropping them (R5)', () => {
    for (const expected_attendance of ['1e', '12-', '1e3', '-5', '0x10']) {
      expect(errorsOf(eventFromDraft({ ...DRAFT, expected_attendance }, SHOW))).toEqual({
        expected_attendance: 'Enter a whole number, 0 or more',
      })
    }
  })
})

describe('wholeNumber', () => {
  it('reads digits, leaves blank unset and makes anything else NaN', () => {
    expect(wholeNumber(' 1200 ')).toBe(1200)
    expect(wholeNumber('0')).toBe(0)
    expect(wholeNumber('  ')).toBeUndefined()
    expect(wholeNumber('1e3')).toBeNaN()
  })
})

describe('sameEventFields', () => {
  it('is true when the form would show the same values, so Save changes nothing (R5)', () => {
    const saved = eventFromDraft(DRAFT, SHOW)
    expect(saved.ok && sameEventFields(SHOW, saved.event)).toBe(true)
    expect(sameEventFields(SHOW, { ...SHOW, notes: 'New note' })).toBe(false)
    expect(sameEventFields(SHOW, { ...SHOW, end_date: '2027-03-13' })).toBe(false)
  })
})

describe('newEventDraft', () => {
  it('starts a future event as an HRC promo placeholder', () => {
    expect(newEventDraft('2027-03-10', 'future')).toEqual({
      ...DRAFT,
      title: '',
      start_date: '2027-03-10',
      end_date: '2027-03-10',
      category: 'hrc_promo',
      impact: 'medium',
      status: 'placeholder',
      source_url: '',
    })
  })

  it('starts an outside event as a TBC concert', () => {
    expect(newEventDraft('2027-03-10', 'event')).toMatchObject({ category: 'concert', status: 'tbc', impact: 'medium' })
  })
})

describe('setDraftStart', () => {
  it('moves the end date with the start', () => {
    expect(setDraftStart(DRAFT, '2027-03-15')).toMatchObject({ start_date: '2027-03-15', end_date: '2027-03-17' })
  })

  it('only sets the start while the date is not complete', () => {
    expect(setDraftStart(DRAFT, '')).toMatchObject({ start_date: '', end_date: '2027-03-12' })
  })
})
