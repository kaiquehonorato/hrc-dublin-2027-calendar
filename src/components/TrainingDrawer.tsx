import { useState, type FormEvent } from 'react'
import { YEAR_END, YEAR_START, eventsOnDay, formatDayShort, isIsoDate } from '../domain/calendar'
import { IMPACT_LABEL, TRAINING_STATUS_LABEL } from '../domain/labels'
import type { DrawerConflict } from '../domain/rebase'
import { DEPARTMENTS, TRAINING_STATUSES } from '../domain/schemas'
import { clashOnDay, suggestQuietDays } from '../domain/training'
import type { CalendarEvent, Training } from '../domain/types'
import {
  trainingFromDraft,
  type TrainingDraft,
  type TrainingDraftErrors,
  type TrainingDraftField,
} from '../domain/trainingForm'
import { Drawer } from './Drawer'
import { FormField } from './FormField'
import { BUTTON, DANGER_BUTTON, INPUT, PRIMARY_BUTTON } from './formStyles'

/** Field labels, also used in the error summary. The summary lists them in this order. */
const LABELS: Record<TrainingDraftField, string> = {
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

interface TrainingDrawerProps {
  /** 'Edit training' or 'New training'. */
  heading: string
  initial: TrainingDraft
  /** The id and, for an existing session, its fields the form doesn't show. */
  base: { id: string } & Partial<Training>
  /** Every live event (unfiltered), for the clash warning. */
  events: CalendarEvent[]
  /** Live trainings, for the quiet-day suggestions. */
  trainings: Training[]
  onSave: (training: Training) => void
  /** Only for an existing session. */
  onDelete?: () => void
  onClose: () => void
  /** Set when a save or delete was refused because someone else saved the session meanwhile (Phase 8). */
  conflict?: DrawerConflict<TrainingDraft>
}

/** Add or edit one training session. Save validates with TrainingSchema; a clash is a warning, never a block. */
export function TrainingDrawer({
  heading,
  initial,
  base,
  events,
  trainings,
  onSave,
  onDelete,
  onClose,
  conflict,
}: TrainingDrawerProps) {
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<TrainingDraftErrors>({})
  // A new conflict replaces the form with its draft, as in EventDrawer.
  const [shownConflict, setShownConflict] = useState(conflict)
  if (conflict !== shownConflict) {
    setShownConflict(conflict)
    if (conflict) {
      setDraft(conflict.draft)
      setErrors({})
    }
  }

  const set = <K extends TrainingDraftField>(field: K, value: TrainingDraft[K]) =>
    setDraft((current) => ({ ...current, [field]: value }))

  /** id, aria-invalid and aria-describedby for one control. */
  const control = (field: TrainingDraftField, hint = false) => {
    const id = `training-${field}`
    const described = [hint ? `${id}-hint` : '', errors[field] ? `${id}-error` : ''].filter(Boolean).join(' ')
    return { id, 'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': described || undefined }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = trainingFromDraft(draft, base)
    if (result.ok) onSave(result.training)
    else setErrors(result.errors)
  }

  const errorFields = (Object.keys(LABELS) as TrainingDraftField[]).filter((field) => errors[field])

  const active = draft.status === 'planned' || draft.status === 'confirmed'
  const clash = isIsoDate(draft.date) && active ? clashOnDay(events, draft.date) : undefined
  const busyTitles = isIsoDate(draft.date)
    ? eventsOnDay(events, draft.date)
        .filter((event) => event.status !== 'placeholder')
        .slice(0, 2)
        .map((event) => event.title)
        .join(', ')
    : ''
  const quietDays = clash
    ? suggestQuietDays(
        events,
        trainings.filter((training) => training.id !== base.id),
        draft.date,
      )
    : []

  return (
    <Drawer heading={heading} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        {conflict && (
          <p role="alert" className="border border-alert p-2 text-sm text-alert">
            {conflict.message}
          </p>
        )}
        {errorFields.length > 0 && (
          <p role="alert" className="border border-alert p-2 text-sm text-alert">
            {`Check ${errorFields.map((field) => LABELS[field]).join(', ')}.`}
          </p>
        )}
        <FormField id="training-title" label={LABELS.title} error={errors.title}>
          <input {...control('title')} value={draft.title} onChange={(e) => set('title', e.target.value)} className={INPUT} />
        </FormField>
        <FormField id="training-department" label={LABELS.department} error={errors.department}>
          <select
            {...control('department')}
            value={draft.department}
            onChange={(e) => set('department', e.target.value as TrainingDraft['department'])}
            className={INPUT}
          >
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="training-trainer" label={LABELS.trainer} error={errors.trainer}>
          <input {...control('trainer')} value={draft.trainer} onChange={(e) => set('trainer', e.target.value)} className={INPUT} />
        </FormField>
        <div className="grid grid-cols-3 gap-3">
          <FormField id="training-date" label={LABELS.date} error={errors.date}>
            <input
              {...control('date')}
              type="date"
              min={YEAR_START}
              max={YEAR_END}
              value={draft.date}
              onChange={(e) => set('date', e.target.value)}
              className={INPUT}
            />
          </FormField>
          <FormField id="training-start_time" label={LABELS.start_time} error={errors.start_time}>
            <input
              {...control('start_time')}
              type="time"
              value={draft.start_time}
              onChange={(e) => set('start_time', e.target.value)}
              className={INPUT}
            />
          </FormField>
          <FormField id="training-end_time" label={LABELS.end_time} error={errors.end_time}>
            <input
              {...control('end_time')}
              type="time"
              value={draft.end_time}
              onChange={(e) => set('end_time', e.target.value)}
              className={INPUT}
            />
          </FormField>
        </div>

        <div role="status" className="flex flex-col gap-2">
          {clash && (
            <div className="flex flex-col gap-2 border border-alert p-2 text-sm">
              <p className="text-alert">{`${IMPACT_LABEL[clash]} day (${busyTitles}). Staff will be busy.`}</p>
              {quietDays.length > 0 ? (
                <>
                  <p>Quieter days nearby:</p>
                  <div className="flex flex-wrap gap-2">
                    {quietDays.map((day) => (
                      <button key={day.date} type="button" onClick={() => set('date', day.date)} className={BUTTON}>
                        {formatDayShort(day.date)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p>No quieter day within a week either side.</p>
              )}
            </div>
          )}
        </div>

        <FormField id="training-location" label={LABELS.location} error={errors.location}>
          <input {...control('location')} value={draft.location} onChange={(e) => set('location', e.target.value)} className={INPUT} />
        </FormField>
        <FormField id="training-capacity" label={LABELS.capacity} error={errors.capacity}>
          <input
            {...control('capacity')}
            inputMode="numeric"
            value={draft.capacity}
            onChange={(e) => set('capacity', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <FormField
          id="training-attendees"
          label={LABELS.attendees}
          hint="One name per line."
          error={errors.attendees}
        >
          <textarea
            {...control('attendees', true)}
            rows={4}
            value={draft.attendees}
            onChange={(e) => set('attendees', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <label className="flex items-center gap-2 text-sm">
          <input
            id="training-mandatory"
            type="checkbox"
            checked={draft.mandatory}
            onChange={(e) => set('mandatory', e.target.checked)}
          />
          Mandatory
        </label>
        <FormField id="training-status" label={LABELS.status} error={errors.status}>
          <select
            {...control('status')}
            value={draft.status}
            onChange={(e) => set('status', e.target.value as TrainingDraft['status'])}
            className={INPUT}
          >
            {TRAINING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TRAINING_STATUS_LABEL[status]}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="training-notes" label={LABELS.notes} error={errors.notes}>
          <textarea
            {...control('notes')}
            rows={3}
            value={draft.notes}
            onChange={(e) => set('notes', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="submit" className={PRIMARY_BUTTON}>
            Save
          </button>
          <button type="button" onClick={onClose} className={BUTTON}>
            Cancel
          </button>
          {onDelete && (
            <button type="button" onClick={onDelete} className={`ml-auto ${DANGER_BUTTON}`}>
              Delete
            </button>
          )}
        </div>
      </form>
    </Drawer>
  )
}
