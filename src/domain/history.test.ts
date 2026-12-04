import { describe, expect, it } from 'vitest'
import { HISTORY_LIMIT, editorReducer, hasEdits, initEditor, liveRows, sameContent, type Change } from './history'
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

  it('starts over on a reset, which keeps the edits warning only for an import into the sample data (R6)', () => {
    let state = editorReducer(initEditor([A], []), { type: 'commit', change: change('Moved', A, MOVED_A) })
    state = editorReducer(state, { type: 'reset', events: [MOVED_A], trainings: [] })
    expect(state).toEqual(initEditor([MOVED_A], []))
    expect(hasEdits(state)).toBe(false)
    state = editorReducer(state, { type: 'reset', events: [A], trainings: [], edited: true })
    expect(state.past).toEqual([])
    expect(hasEdits(state)).toBe(true)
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

describe('editorReducer: rows from the server (Phase 6)', () => {
  const edited = () => editorReducer(initEditor([A, B], []), { type: 'commit', change: change('Moved', A, MOVED_A) })

  it('keeps the undo steps when our own save comes back with new stamps', () => {
    const state = editorReducer(edited(), {
      type: 'remote',
      entity: 'event',
      row: { ...MOVED_A, updated_by: 'Sam', updated_at: '2026-12-04T10:00:00.123456+00:00' },
    })
    expect(state.events[0]?.updated_by).toBe('Sam')
    expect(state.past).toHaveLength(1)
  })

  it("drops the undo and redo steps for a row someone else changed, and keeps the others'", () => {
    let state = editorReducer(edited(), { type: 'commit', change: change('Renamed', B, { ...B, title: 'Sample: Renamed' }) })
    state = editorReducer(state, { type: 'undo' })
    state = editorReducer(state, { type: 'remote', entity: 'event', row: { ...A, impact: 'peak', updated_by: 'Alex' } })
    expect(state.events[0]).toMatchObject({ id: 'a', impact: 'peak', start_date: '2027-03-10' })
    expect(state.past).toEqual([])
    expect(state.future.map((step) => step.label)).toEqual(['Renamed'])
  })

  it('adds a row it has not seen, and takes trainings too', () => {
    const training = {
      id: 't',
      title: 'Sample: Fire safety',
      department: 'BOH' as const,
      trainer: 'Sample Trainer',
      date: '2027-03-08',
      start_time: '14:00',
      end_time: '15:00',
      attendees: [],
      mandatory: false,
      status: 'planned' as const,
    }
    let state = editorReducer(initEditor([A], []), { type: 'remote', entity: 'event', row: B })
    state = editorReducer(state, { type: 'remote', entity: 'training', row: training })
    expect(state.events.map((event) => event.id)).toEqual(['a', 'b'])
    expect(state.trainings).toEqual([training])
  })

  it('starts over from a reset', () => {
    const state = editorReducer(edited(), { type: 'reset', events: [B], trainings: [] })
    expect(state).toEqual(initEditor([B], []))
  })
})

describe('sameContent', () => {
  it('ignores the stamps, missing versus null, and when a row was deleted', () => {
    expect(sameContent(A, { ...A, created_by: 'Sam', updated_by: 'Alex', updated_at: '2026-12-04T10:00:00Z' })).toBe(true)
    expect(sameContent({ ...A, venue: undefined }, { ...A, venue: null })).toBe(true)
    expect(sameContent({ ...A, deleted_at: '2026-12-04T10:00:00.000Z' }, { ...A, deleted_at: '2026-12-04T10:00:00+00:00' })).toBe(true)
  })

  it('sees any change to the content, including a delete', () => {
    expect(sameContent(A, MOVED_A)).toBe(false)
    expect(sameContent(A, { ...A, deleted_at: '2026-12-04T10:00:00Z' })).toBe(false)
    expect(sameContent({ attendees: ['A', 'B'] }, { attendees: ['B', 'A'] })).toBe(false)
  })
})
