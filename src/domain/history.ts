import type { CalendarEvent, Training } from './types'

/** Undo steps kept. Older steps are dropped. */
export const HISTORY_LIMIT = 50

/**
 * One edit to one row, as the whole row before and after. `before` is null when
 * the row was created. Undo puts `before` back (null removes the row); redo puts
 * `after` back. Deleting is a soft delete: `after` has deleted_at set.
 * Phase 6 writes the same pairs to Supabase and the audit log.
 */
export type Change =
  | { entity: 'event'; label: string; before: CalendarEvent | null; after: CalendarEvent }
  | { entity: 'training'; label: string; before: Training | null; after: Training }

export interface EditorState {
  /** Every row, soft-deleted ones too. Views use liveRows(). */
  events: CalendarEvent[]
  trainings: Training[]
  /** Oldest first: the last entry is the next undo. */
  past: Change[]
  /** The first entry is the next redo. */
  future: Change[]
  /** True once a step fell off the start of `past` (HISTORY_LIMIT): its edit can't be undone, so the rows stay edited. */
  trimmed: boolean
}

export type EditorAction = { type: 'commit'; change: Change } | { type: 'undo' } | { type: 'redo' }

export function initEditor(events: CalendarEvent[], trainings: Training[]): EditorState {
  return { events, trainings, past: [], future: [], trimmed: false }
}

/** Replaces the row with the same id (keeping its place), appends a new one, or removes it when `row` is null. */
function putRow<T extends { id: string }>(rows: readonly T[], id: string, row: T | null): T[] {
  if (row === null) return rows.filter((item) => item.id !== id)
  const index = rows.findIndex((item) => item.id === id)
  if (index === -1) return [...rows, row]
  return rows.map((item, position) => (position === index ? row : item))
}

/** Writes one side of a change into the rows. */
function apply(state: EditorState, change: Change, side: 'before' | 'after'): EditorState {
  if (change.entity === 'event') {
    return { ...state, events: putRow(state.events, change.after.id, change[side]) }
  }
  return { ...state, trainings: putRow(state.trainings, change.after.id, change[side]) }
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'commit': {
      const next = apply(state, action.change, 'after')
      const past = [...state.past, action.change]
      return {
        ...next,
        past: past.slice(-HISTORY_LIMIT),
        future: [],
        trimmed: state.trimmed || past.length > HISTORY_LIMIT,
      }
    }
    case 'undo': {
      const change = state.past.at(-1)
      if (!change) return state
      const next = apply(state, change, 'before')
      return { ...next, past: state.past.slice(0, -1), future: [change, ...state.future] }
    }
    case 'redo': {
      const [change, ...rest] = state.future
      if (!change) return state
      const next = apply(state, change, 'after')
      return { ...next, past: [...state.past, change], future: rest }
    }
  }
}

/**
 * True while the rows hold edits a reload would throw away. Undoing every step
 * clears it, unless old steps were dropped (R5: `past` alone missed those).
 */
export function hasEdits(state: EditorState): boolean {
  return state.past.length > 0 || state.trimmed
}

/** The rows that are not soft-deleted, in order. */
export function liveRows<T extends { deleted_at?: string | null }>(rows: readonly T[]): T[] {
  return rows.filter((row) => !row.deleted_at)
}
