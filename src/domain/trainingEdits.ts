import { isInYear, formatDayLong } from './calendar'
import type { Change } from './history'
import type { Department, Training } from './types'

/* Edits to trainings, as Changes for the history. Pure: the caller passes ids and timestamps. */

export type TrainingMoveResult =
  | { ok: true; change: Change; moved: Training }
  | { ok: false; reason: 'same-slot' | 'outside-2027' }

/**
 * Moves a session to another day, and in the Training planner to another
 * department row. Its times stay the same.
 */
export function moveTraining(training: Training, toIso: string, department: Department = training.department): TrainingMoveResult {
  if (toIso === training.date && department === training.department) return { ok: false, reason: 'same-slot' }
  if (!isInYear(toIso)) return { ok: false, reason: 'outside-2027' }
  const moved = { ...training, date: toIso, department }
  const where = department === training.department ? '' : `, ${department}`
  const label = `Moved ${training.title} to ${formatDayLong(toIso)}${where}`
  return { ok: true, change: { entity: 'training', label, before: training, after: moved }, moved }
}

export function addTrainingChange(training: Training): Change {
  return { entity: 'training', label: `Added ${training.title}`, before: null, after: training }
}

export function editTrainingChange(before: Training, after: Training): Change {
  return { entity: 'training', label: `Edited ${after.title}`, before, after }
}

/** Soft delete: the row stays, with deleted_at set, so undo can bring it back. */
export function deleteTrainingChange(training: Training, at: string): Change {
  return { entity: 'training', label: `Deleted ${training.title}`, before: training, after: { ...training, deleted_at: at } }
}
