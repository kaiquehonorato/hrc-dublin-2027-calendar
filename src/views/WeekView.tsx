import { useDraggable, useDroppable } from '@dnd-kit/core'
import { parseISO } from 'date-fns'
import { dayDropId, type DragData, type DropData } from '../components/dragDrop'
import { IMPACT_BORDER, IMPACT_FILL, IMPACT_HEAT } from '../components/poster/impactStyles'
import { TrainingChip } from '../components/TrainingChip'
import {
  FIRST_WEEK,
  LAST_WEEK,
  eventsOnDay,
  formatDayLong,
  formatDayShort,
  formatWeekTitle,
  isInYear,
  shiftWeek,
  trainingsOnDay,
  weekDays,
} from '../domain/calendar'
import { gapOn, type Gap } from '../domain/gaps'
import { CATEGORY_LABEL, IMPACT_LABEL } from '../domain/labels'
import { dayImpact } from '../domain/poster'
import type { ClashLevel } from '../domain/training'
import type { CalendarEvent, Training } from '../domain/types'

interface WeekViewProps {
  /** A Monday, FIRST_WEEK..LAST_WEEK. */
  weekStart: string
  events: CalendarEvent[]
  trainings: Training[]
  gaps: Gap[]
  /** Sessions on a High or Peak day, by id. */
  clashes: ReadonlyMap<string, ClashLevel>
  onWeekChange: (weekStart: string) => void
  /** Opens the Day view on a day (its heading is a button). */
  onOpenDay: (iso: string) => void
  onOpenEvent: (id: string) => void
  onOpenTraining: (id: string) => void
}

/** Seven day columns, each with its event cards and trainings. */
export function WeekView({
  weekStart,
  events,
  trainings,
  gaps,
  clashes,
  onWeekChange,
  onOpenDay,
  onOpenEvent,
  onOpenTraining,
}: WeekViewProps) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase tracking-widest text-gold">
          {formatWeekTitle(weekStart)}
        </h1>
        <button
          type="button"
          disabled={weekStart <= FIRST_WEEK}
          onClick={() => onWeekChange(shiftWeek(weekStart, -1))}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
        >
          Previous week
        </button>
        <button
          type="button"
          disabled={weekStart >= LAST_WEEK}
          onClick={() => onWeekChange(shiftWeek(weekStart, 1))}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
        >
          Next week
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weekDays(weekStart).map((iso) => {
          const headingId = `week-day-${iso}`
          const weekend = [0, 6].includes(parseISO(iso).getDay())
          if (!isInYear(iso)) return <OutsideDay key={iso} iso={iso} headingId={headingId} />

          return (
            <WeekDay
              key={iso}
              iso={iso}
              headingId={headingId}
              weekend={weekend}
              events={events}
              trainings={trainings}
              clashes={clashes}
              gap={gapOn(gaps, iso)}
              onOpenDay={onOpenDay}
              onOpenEvent={onOpenEvent}
              onOpenTraining={onOpenTraining}
            />
          )
        })}
      </div>
    </section>
  )
}

/**
 * A day of the first or last week that is outside 2027. It is a drop target too, so
 * a drop there gets the "can't move outside 2027" notice instead of nothing (R5).
 */
function OutsideDay({ iso, headingId }: { iso: string; headingId: string }) {
  const data: DropData = { iso }
  const { setNodeRef } = useDroppable({ id: dayDropId(iso), data })
  return (
    <section
      ref={setNodeRef}
      data-day={iso}
      aria-labelledby={headingId}
      className="flex flex-col gap-2 border border-line bg-panel p-2"
    >
      <h2 id={headingId} className="font-display text-sm uppercase tracking-widest text-bone/50">
        {formatDayShort(iso)}
      </h2>
      <p className="text-sm text-bone/50">Outside 2027</p>
    </section>
  )
}

interface WeekDayProps {
  iso: string
  headingId: string
  weekend: boolean
  events: CalendarEvent[]
  trainings: Training[]
  clashes: ReadonlyMap<string, ClashLevel>
  gap: Gap | undefined
  onOpenDay: (iso: string) => void
  onOpenEvent: (id: string) => void
  onOpenTraining: (id: string) => void
}

/** One day of 2027 as a column: a drop target with its event cards and trainings. Its heading opens the Day view. */
function WeekDay({
  iso,
  headingId,
  weekend,
  events,
  trainings,
  clashes,
  gap,
  onOpenDay,
  onOpenEvent,
  onOpenTraining,
}: WeekDayProps) {
  const data: DropData = { iso }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(iso), data })
  const impact = dayImpact(events, iso)
  const dayEvents = eventsOnDay(events, iso)
  const dayTrainings = trainingsOnDay(trainings, iso)

  return (
    <section
      ref={setNodeRef}
      data-day={iso}
      aria-labelledby={headingId}
      className={`flex min-w-0 flex-col gap-2 border border-line p-2 ${weekend ? 'bg-weekend' : 'bg-page'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
    >
      {impact && <div aria-hidden="true" className={`h-1 ${IMPACT_HEAT[impact]}`} />}
      <div className="flex items-center justify-between gap-1">
        <h2 id={headingId} className="font-display text-sm uppercase tracking-widest text-gold">
          <button
            type="button"
            title={`Open ${formatDayLong(iso)}`}
            onClick={() => onOpenDay(iso)}
            className="uppercase tracking-widest hover:underline focus-visible:outline-2 focus-visible:outline-gold"
          >
            {formatDayShort(iso)}
          </button>
        </h2>
        {gap && <span className="border border-dashed border-gap px-1 text-xs text-bone/70">Opportunity</span>}
      </div>

      {dayEvents.map((event) => (
        <EventCard key={event.id} event={event} dayIso={iso} onOpen={onOpenEvent} />
      ))}

      {dayTrainings.map((training) => (
        <TrainingChip
          key={training.id}
          training={training}
          clash={clashes.get(training.id)}
          label={`${training.start_time} to ${training.end_time} · ${training.title} · ${training.department}`}
          onOpen={onOpenTraining}
        />
      ))}
    </section>
  )
}

/** One event as a card: title, venue, category, impact, status, attendance and source. */
function EventCard({ event, dayIso, onOpen }: { event: CalendarEvent; dayIso: string; onOpen: (id: string) => void }) {
  const data: DragData = { kind: 'event', eventId: event.id, fromIso: dayIso }
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `card:${event.id}:${dayIso}`, data })
  const venueLine = event.venue ? `${event.venue} · ${CATEGORY_LABEL[event.category]}` : CATEGORY_LABEL[event.category]
  const statusBadge =
    event.status === 'tbc' ? (
      <span className="border border-dashed border-current px-1 text-xs">TBC</span>
    ) : event.status === 'placeholder' ? (
      <span className="border border-dotted border-gold px-1 text-xs italic text-gold-soft">Placeholder</span>
    ) : null

  return (
    <article
      ref={setNodeRef}
      {...listeners}
      className={`cursor-grab border-l-4 bg-panel p-2 ${IMPACT_BORDER[event.impact]} ${isDragging ? 'opacity-50' : ''}`}
    >
      <h3 className="text-sm font-semibold text-bone">
        <button
          type="button"
          aria-label={`Edit ${event.title}`}
          onClick={() => onOpen(event.id)}
          className="text-left hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
        >
          {event.title}
        </button>
      </h3>
      <p className="text-xs text-bone/70">{venueLine}</p>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span className={`px-1 text-xs ${IMPACT_FILL[event.impact]}`}>{IMPACT_LABEL[event.impact]}</span>
        {statusBadge}
      </div>
      {event.expected_attendance !== undefined && (
        <p className="mt-1 text-xs text-bone/70">{`~${event.expected_attendance.toLocaleString('en-IE')} people`}</p>
      )}
      {event.source_url && (
        <a
          href={event.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-block text-xs text-gold underline focus-visible:outline-2 focus-visible:outline-gold"
        >
          Source
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </article>
  )
}
