import { useDroppable } from '@dnd-kit/core'
import { useState } from 'react'
import { dayDropId, type DropData } from '../components/dragDrop'
import { IMPACT_FILL, IMPACT_HEAT } from '../components/poster/impactStyles'
import {
  YEAR_END,
  YEAR_START,
  addDaysIso,
  eventsOnDay,
  formatDayLong,
  isInYear,
  isIsoDate,
  trainingsOnDay,
} from '../domain/calendar'
import { gapOn, type Gap } from '../domain/gaps'
import { CATEGORY_LABEL, IMPACT_LABEL, STATUS_LABEL, TRAINING_STATUS_LABEL } from '../domain/labels'
import { dayImpact, formatDateRange } from '../domain/poster'
import type { ClashLevel } from '../domain/training'
import type { CalendarEvent, Training } from '../domain/types'

const NAV_BUTTON =
  'border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden'
const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'
const TITLE_BUTTON = 'text-left font-semibold text-bone hover:text-gold focus-visible:outline-2 focus-visible:outline-gold'

interface DayViewProps {
  /** YYYY-MM-DD inside 2027. */
  day: string
  /** The events the switches and the search let through. */
  events: CalendarEvent[]
  /** The sessions to show: none while Training is switched off. */
  trainings: Training[]
  /** True while Training is switched off: the Training section is left out. */
  trainingHidden: boolean
  gaps: Gap[]
  gapMinDays: number
  clashes: ReadonlyMap<string, ClashLevel>
  onDayChange: (iso: string) => void
  onOpenEvent: (id: string) => void
  onOpenTraining: (id: string) => void
}

interface DayPickerProps {
  day: string
  onDayChange: (iso: string) => void
}

/**
 * The date field. While a year is typed digit by digit, Chrome reports
 * "0002-09-25", then "0020-09-25", and so on. Those stay in the field as a draft
 * and only a real day of 2027 moves the view; leaving the field puts the shown
 * day back (R5V fix: the view used to jump to 1 January).
 */
function DayPicker({ day, onDayChange }: DayPickerProps) {
  const [draft, setDraft] = useState(day)
  const [draftDay, setDraftDay] = useState(day)
  // The day changed from outside (Previous day, Next day, a typed day): show it.
  if (draftDay !== day) {
    setDraftDay(day)
    setDraft(day)
  }
  return (
    <input
      type="date"
      aria-label="Day"
      min={YEAR_START}
      max={YEAR_END}
      value={draft}
      onChange={(event) => {
        const value = event.target.value
        setDraft(value)
        if (isIsoDate(value) && isInYear(value)) onDayChange(value)
      }}
      onBlur={() => setDraft(day)}
      className="border border-line bg-panel px-2 py-1 text-sm text-bone scheme-dark focus-visible:outline-2 focus-visible:outline-gold print:hidden"
    />
  )
}

/**
 * One day in full, for planning a shift: how busy it is, every event with its
 * details, and every training session with its attendees. Prints on A4 portrait.
 */
export function DayView({
  day,
  events,
  trainings,
  trainingHidden,
  gaps,
  gapMinDays,
  clashes,
  onDayChange,
  onOpenEvent,
  onOpenTraining,
}: DayViewProps) {
  const data: DropData = { iso: day }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(day), data })
  const impact = dayImpact(events, day)
  const gap = gapOn(gaps, day)
  const dayEvents = eventsOnDay(events, day)
  const sessions = trainingsOnDay(trainings, day)

  return (
    <section
      ref={setNodeRef}
      data-day={day}
      className={`flex flex-col gap-5 ${isOver ? 'outline-2 outline-offset-4 outline-gold' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase tracking-widest text-gold">{`${formatDayLong(day)} 2027`}</h1>
        <button
          type="button"
          disabled={day <= YEAR_START}
          onClick={() => onDayChange(addDaysIso(day, -1))}
          className={NAV_BUTTON}
        >
          Previous day
        </button>
        <button
          type="button"
          disabled={day >= YEAR_END}
          onClick={() => onDayChange(addDaysIso(day, 1))}
          className={NAV_BUTTON}
        >
          Next day
        </button>
        <DayPicker day={day} onDayChange={onDayChange} />
      </div>

      <div className="flex flex-col gap-1 text-sm">
        <p className="flex items-center gap-2">
          {impact && <span aria-hidden="true" className={`inline-block h-3 w-8 ${IMPACT_HEAT[impact]}`} />}
          {impact ? `Busy level: ${IMPACT_LABEL[impact]}` : 'Busy level: no events'}
        </p>
        {gap && (
          <p className="text-bone/70">
            {`Opportunity: part of a run of ${gap.days} days (${formatDateRange(gap.start, gap.end)}) with no High or Peak event. Gaps of ${gapMinDays} or more days count.`}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Events</h2>
        {dayEvents.length === 0 ? (
          <p className="text-sm text-bone/70">No events on this day.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {dayEvents.map((event) => (
              <li key={event.id} className="flex flex-col gap-1 border border-line bg-panel p-3 text-sm break-inside-avoid">
                <button type="button" aria-label={`Edit ${event.title}`} onClick={() => onOpenEvent(event.id)} className={TITLE_BUTTON}>
                  {event.title}
                </button>
                <p className="text-bone/70">
                  {[formatDateRange(event.start_date, event.end_date), event.venue, CATEGORY_LABEL[event.category]]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="flex flex-wrap items-center gap-2">
                  <span className={`px-1 text-xs ${IMPACT_FILL[event.impact]}`}>{IMPACT_LABEL[event.impact]}</span>
                  <span className="text-xs text-bone/70">{STATUS_LABEL[event.status]}</span>
                  {event.expected_attendance !== undefined && (
                    <span className="text-xs text-bone/70">{`~${event.expected_attendance.toLocaleString('en-IE')} people`}</span>
                  )}
                </p>
                {event.notes && <p className="text-bone/80">{event.notes}</p>}
                {event.source_url && (
                  <a
                    href={event.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start text-xs text-gold underline focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    {event.source_url}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {!trainingHidden && (
        <div className="flex flex-col gap-2">
          <h2 className={SECTION_HEADING}>Training</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-bone/70">No training on this day.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {sessions.map((training) => {
                const clash = clashes.get(training.id)
                return (
                  <li
                    key={training.id}
                    className={`flex flex-col gap-1 border-l-4 bg-panel p-3 text-sm break-inside-avoid ${clash ? 'border-alert' : 'border-training'}`}
                  >
                    <button
                      type="button"
                      aria-label={`Edit ${training.title}`}
                      onClick={() => onOpenTraining(training.id)}
                      className={TITLE_BUTTON}
                    >
                      {training.title}
                    </button>
                    <p className="text-bone/70">
                      {[
                        `${training.start_time} to ${training.end_time}`,
                        training.department,
                        training.trainer,
                        training.location,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="text-xs text-bone/70">
                      {[TRAINING_STATUS_LABEL[training.status], training.mandatory ? 'Mandatory' : undefined]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {clash && (
                      <p className="text-alert">{`! ${IMPACT_LABEL[clash]} day: staff will be busy.`}</p>
                    )}
                    <p>
                      {`Attendees (${training.attendees.length}${training.capacity === undefined ? '' : ` of ${training.capacity}`}): `}
                      {training.attendees.length > 0 ? training.attendees.join(', ') : 'none yet'}
                    </p>
                    {training.notes && <p className="text-bone/80">{training.notes}</p>}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
