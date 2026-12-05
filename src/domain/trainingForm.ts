import { wholeNumber } from './eventForm'
import { TrainingSchema } from './schemas'
import type { Department, Training, TrainingStatus } from './types'

/*
 * The training drawer's form: text fields plus the enums and the mandatory box.
 * trainingFromDraft turns it back into a Training through TrainingSchema.
 */

export interface TrainingDraft {
  title: string
  department: Department
  trainer: string
  date: string
  start_time: string
  end_time: string
  location: string
  capacity: string
  /** One name per line. */
  attendees: string
  mandatory: boolean
  status: TrainingStatus
  notes: string
}

export type TrainingDraftField = keyof TrainingDraft

/** The form's field labels, in the order the error summary lists them. Also in the conflict message. */
export const TRAINING_FIELD_LABEL: Record<TrainingDraftField, string> = {
  title: 'Title',
  department: 'Department',
  trainer: 'Trainer',
  date: 'Date',
  start_time: 'Start',
  end_time: 'End',
  location: 'Location',
  capacity: 'Capacity',
  attendees: 'Attendees',
  mandatory: 'Mandatory',
  status: 'Status',
  notes: 'Notes',
}

/** Fields a conflict treats as one: a time range is taken whole, from one person (src/domain/rebase.ts). */
export const TRAINING_FIELD_GROUPS: readonly (readonly TrainingDraftField[])[] = [['start_time', 'end_time']]
export type TrainingDraftErrors = Partial<Record<TrainingDraftField, string>>
export type TrainingDraftResult = { ok: true; training: Training } | { ok: false; errors: TrainingDraftErrors }

export function draftFromTraining(training: Training): TrainingDraft {
  return {
    title: training.title,
    department: training.department,
    trainer: training.trainer,
    date: training.date,
    start_time: training.start_time,
    end_time: training.end_time,
    location: training.location ?? '',
    capacity: training.capacity === undefined ? '' : String(training.capacity),
    attendees: training.attendees.join('\n'),
    mandatory: training.mandatory,
    status: training.status,
    notes: training.notes ?? '',
  }
}

/** A blank form on one day: 10:00 to 11:00, planned. */
export function newTrainingDraft(date: string, department: Department = 'All'): TrainingDraft {
  return {
    title: '',
    department,
    trainer: '',
    date,
    start_time: '10:00',
    end_time: '11:00',
    location: '',
    capacity: '',
    attendees: '',
    mandatory: false,
    status: 'planned',
    notes: '',
  }
}

/** A copy of a session as a new, planned one (Duplicate). The caller gives it a new id. */
export function duplicateDraft(training: Training): TrainingDraft {
  return { ...draftFromTraining(training), status: 'planned' }
}

/** True when the form shows the same values for both, so saving one over the other changes nothing. */
export function sameTrainingFields(a: Training, b: Training): boolean {
  const left = draftFromTraining(a)
  const right = draftFromTraining(b)
  return (Object.keys(left) as TrainingDraftField[]).every((field) => left[field] === right[field])
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/** Names from the text area: one per line, trimmed, blanks and repeats dropped. */
export function parseAttendees(text: string): string[] {
  const names = text.split('\n').map((name) => name.trim()).filter((name) => name !== '')
  return [...new Set(names)]
}

/**
 * Builds the session from the form and validates it. `base` holds what the form
 * doesn't show: the id, and for an existing session its other fields.
 */
export function trainingFromDraft(
  draft: TrainingDraft,
  base: { id: string } & Partial<Training>,
): TrainingDraftResult {
  const candidate = {
    ...base,
    title: draft.title,
    department: draft.department,
    trainer: draft.trainer,
    date: draft.date,
    start_time: draft.start_time,
    end_time: draft.end_time,
    location: optionalText(draft.location),
    capacity: wholeNumber(draft.capacity),
    attendees: parseAttendees(draft.attendees),
    mandatory: draft.mandatory,
    status: draft.status,
    notes: optionalText(draft.notes),
  }
  const result = TrainingSchema.safeParse(candidate)
  if (result.success) return { ok: true, training: result.data }

  const errors: TrainingDraftErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && field in draft) {
      errors[field as TrainingDraftField] ??= issue.message
    }
  }
  if (errors.capacity) errors.capacity = 'Enter a whole number, 1 or more'
  if (errors.end_time === 'end_time must be after start_time') errors.end_time = 'End must be after the start'
  return { ok: false, errors }
}
