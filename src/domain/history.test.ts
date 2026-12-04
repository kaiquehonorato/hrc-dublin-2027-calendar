import { describe, expect, it } from 'vitest'
import { HISTORY_LIMIT, editorReducer, hasEdits, initEditor, liveRows, type Change } from './history'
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

const A = makeEvent({ id: 'a' })
const B = makeEvent({ id: 'b', title: 'Sample: Other' })
const MOVED_A = { ...A, start_date: '2027-03-11', end_date: '2027-03-13' }

function change(label: string, before: CalendarEvent | null, after: CalendarEvent): Change {
  return { entity: 'event', label, before, after }
}

describe('editorReducer', () => {
  it('commits a change in place and clears the redo list', () => {
    const state = editorReducer(initEditor([A, B], []), { type: 'commit', change: change('Moved', A, MOVED_A) })
    expect(state.events).toEqual([MOVED_A, B])
    expect(state.past).toHaveLength(1)
    expect(state.future).toEqual([])
  })

  it('appends a new row and removes it again on undo', () => {
    let state = editorReducer(initEditor([A], []), { type: 'commit', change: change('Added', null, B) })
    expect(state.events.map((event) => event.id)).toEqual(['a', 'b'])
    state = editorReducer(state, { type: 'undo' })
    expect(state.events).toEqual([A])
    expect(state.future).toHaveLength(1)
  })

  it('undoes and redoes in order', () => {
    let state = initEditor([A], [])
    state = editorReducer(state, { type: 'commit', change: change('Moved', A, MOVED_A) })
    state = editorReducer(state, { type: 'commit', change: change('Added', null, B) })
    state = editorReducer(state, { type: 'undo' })
    state = editorReducer(state, { type: 'undo' })
    expect(state.events).toEqual([A])
    state = editorReducer(state, { type: 'redo' })
    expect(state.events).toEqual([MOVED_A])
    expect(state.past.map((step) => step.label)).toEqual(['Moved'])
    expect(state.future.map((step) => step.label)).toEqual(['Added'])
  })

  it('returns the same state when there is nothing to undo or redo', () => {
    const state = initEditor([A], [])
    expect(editorReducer(state, { type: 'undo' })).toBe(state)
    expect(editorReducer(state, { type: 'redo' })).toBe(state)
  })

  it('drops redo steps after a new commit', () => {
    let state = editorReducer(initEditor([A], []), { type: 'commit', change: change('Moved', A, MOVED_A) })
    state = editorReducer(state, { type: 'undo' })
    state = editorReducer(state, { type: 'commit', change: change('Added', null, B) })
    expect(state.future).toEqual([])
  })

  it(`keeps only the last ${HISTORY_LIMIT} steps`, () => {
    let state = initEditor([A], [])
    for (let step = 0; step < 60; step++) {
      state = editorReducer(state, { type: 'commit', change: change(String(step), A, A) })
    }
    expect(state.past).toHaveLength(50)
    expect(state.past[0]?.label).toBe('10')
  })

  it('knows when there are edits a reload would lose', () => {
    let state = initEditor([A], [])
    expect(hasEdits(state)).toBe(false)
    state = editorReducer(state, { type: 'commit', change: change('Moved', A, MOVED_A) })
    expect(hasEdits(state)).toBe(true)
    state = editorReducer(state, { type: 'undo' })
    expect(hasEdits(state)).toBe(false)
  })

  it('still has edits after undoing every step it kept (R5)', () => {
    let state = initEditor([A], [])
    for (let step = 0; step <= HISTORY_LIMIT; step++) {
      state = editorReducer(state, { type: 'commit', change: change(String(step), A, MOVED_A) })
    }
    for (let step = 0; step < HISTORY_LIMIT; step++) state = editorReducer(state, { type: 'undo' })
    expect(state.past).toEqual([])
    expect(hasEdits(state)).toBe(true)
  })

  it('edits trainings through the same steps', () => {
    const training = {
      id: 't',
      title: 'Sample: Briefing',
      department: 'FOH' as const,
      trainer: 'Sample Trainer',
      date: '2027-03-08',
      start_time: '10:00',
      end_time: '11:00',
      attendees: [],
      mandatory: false,
      status: 'planned' as const,
    }
    const moved = { ...training, date: '2027-03-09' }
    let state = initEditor([A], [training])
    state = editorReducer(state, { type: 'commit', change: { entity: 'training', label: 'Moved', before: training, after: moved } })
    expect(state.trainings).toEqual([moved])
    expect(state.events).toEqual([A])
    state = editorReducer(state, { type: 'undo' })
    expect(state.trainings).toEqual([training])
  })
})

describe('liveRows', () => {
  it('leaves out soft-deleted rows and keeps the order', () => {
    const deleted = { ...B, deleted_at: '2027-01-01T10:00:00.000Z' }
    const C = makeEvent({ id: 'c' })
    expect(liveRows([A, deleted, C])).toEqual([A, C])
  })
})
