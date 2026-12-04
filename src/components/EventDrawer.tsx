import { useState, type FormEvent } from 'react'
import { YEAR_END, YEAR_START } from '../domain/calendar'
import {
  eventFromDraft,
  setDraftStart,
  type DraftErrors,
  type DraftField,
  type EventDraft,
} from '../domain/eventForm'
import { CATEGORY_LABEL, IMPACT_LABEL, STATUS_LABEL } from '../domain/labels'
import { EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS, SHORT_TITLE_MAX } from '../domain/schemas'
import type { DrawerConflict } from '../domain/rebase'
import type { CalendarEvent } from '../domain/types'
import { Drawer } from './Drawer'
import { FormField } from './FormField'
import { BUTTON, DANGER_BUTTON, INPUT, PRIMARY_BUTTON } from './formStyles'

/** Field labels, also used in the error summary. */
const LABELS: Record<DraftField, string> = {
  title: 'Title',
  short_title: 'Short title',
  start_date: 'Start date',
  end_date: 'End date',
  category: 'Category',
  venue: 'Venue',
  impact: 'Impact',
  status: 'Status',
  expected_attendance: 'Expected attendance',
  source_url: 'Source URL',
  notes: 'Notes',
}

interface EventDrawerProps {
  heading: string
  initial: EventDraft
  /** The id and, for an existing event, its fields the form doesn't show. */
  base: { id: string } & Partial<CalendarEvent>
  onSave: (event: CalendarEvent) => void
  /** Only for an existing event. */
  onDelete?: () => void
  onClose: () => void
  /**
   * Set when a save or delete was refused because someone else saved the event meanwhile (Phase 8): the form then
   * shows this draft (their version with the person's changes on top) under the message.
   */
  conflict?: DrawerConflict<EventDraft>
}


/** Add or edit one event. Save validates with EventSchema; errors show next to their fields. */
export function EventDrawer({ heading, initial, base, onSave, onDelete, onClose, conflict }: EventDrawerProps) {
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<DraftErrors>({})
  // A new conflict replaces the form with its draft. The drawer stays open, so focus and the typed text stay put.
  const [shownConflict, setShownConflict] = useState(conflict)
  if (conflict !== shownConflict) {
    setShownConflict(conflict)
    if (conflict) {
      setDraft(conflict.draft)
      setErrors({})
    }
  }

  const set = <K extends DraftField>(field: K, value: EventDraft[K]) =>
    setDraft((current) => ({ ...current, [field]: value }))

  /** id, aria-invalid and aria-describedby for one control. */
  const control = (field: DraftField, hint = false) => {
    const id = `event-${field}`
    const described = [hint ? `${id}-hint` : '', errors[field] ? `${id}-error` : ''].filter(Boolean).join(' ')
    return { id, 'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': described || undefined }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = eventFromDraft(draft, base)
    if (result.ok) onSave(result.event)
    else setErrors(result.errors)
  }

  const errorFields = Object.keys(errors) as DraftField[]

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
        <FormField id="event-title" label={LABELS.title} error={errors.title}>
          <input {...control('title')} value={draft.title} onChange={(e) => set('title', e.target.value)} className={INPUT} />
        </FormField>
        <FormField
          id="event-short_title"
          label={LABELS.short_title}
          hint={`Shown on short poster bars. Up to ${SHORT_TITLE_MAX} characters.`}
          error={errors.short_title}
        >
          <input
            {...control('short_title', true)}
            maxLength={SHORT_TITLE_MAX}
            value={draft.short_title}
            onChange={(e) => set('short_title', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="event-start_date" label={LABELS.start_date} error={errors.start_date}>
            <input
              {...control('start_date')}
              type="date"
              min={YEAR_START}
              max={YEAR_END}
              value={draft.start_date}
              onChange={(e) => setDraft((current) => setDraftStart(current, e.target.value))}
              className={INPUT}
            />
          </FormField>
          <FormField id="event-end_date" label={LABELS.end_date} error={errors.end_date}>
            <input
              {...control('end_date')}
              type="date"
              min={YEAR_START}
              max={YEAR_END}
              value={draft.end_date}
              onChange={(e) => set('end_date', e.target.value)}
              className={INPUT}
            />
          </FormField>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <FormField id="event-category" label={LABELS.category} error={errors.category}>
            <select
              {...control('category')}
              value={draft.category}
              onChange={(e) => set('category', e.target.value as EventDraft['category'])}
              className={INPUT}
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABEL[category]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="event-impact" label={LABELS.impact} error={errors.impact}>
            <select
              {...control('impact')}
              value={draft.impact}
              onChange={(e) => set('impact', e.target.value as EventDraft['impact'])}
              className={INPUT}
            >
              {IMPACTS.map((impact) => (
                <option key={impact} value={impact}>
                  {IMPACT_LABEL[impact]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="event-status" label={LABELS.status} error={errors.status}>
            <select
              {...control('status')}
              value={draft.status}
              onChange={(e) => set('status', e.target.value as EventDraft['status'])}
              className={INPUT}
            >
              {EVENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField id="event-venue" label={LABELS.venue} error={errors.venue}>
          <input {...control('venue')} value={draft.venue} onChange={(e) => set('venue', e.target.value)} className={INPUT} />
        </FormField>
        <FormField id="event-expected_attendance" label={LABELS.expected_attendance} error={errors.expected_attendance}>
          <input
            {...control('expected_attendance')}
            inputMode="numeric"
            value={draft.expected_attendance}
            onChange={(e) => set('expected_attendance', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <FormField
          id="event-source_url"
          label={LABELS.source_url}
          hint="Needed when the status is Confirmed, except for HRC promo and Private event."
          error={errors.source_url}
        >
          <input
            {...control('source_url', true)}
            type="url"
            value={draft.source_url}
            onChange={(e) => set('source_url', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <FormField id="event-notes" label={LABELS.notes} error={errors.notes}>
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
