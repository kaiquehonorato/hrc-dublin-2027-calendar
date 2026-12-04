import { useDroppable } from '@dnd-kit/core'
import { parseISO } from 'date-fns'
import { EventChip } from '../components/EventChip'
import { dayDropId, type DropData } from '../components/dragDrop'
import { IMPACT_HEAT } from '../components/poster/impactStyles'
import { MonthNav } from '../components/MonthNav'
import { TrainingChip } from '../components/TrainingChip'
import { eventsOnDay, formatDayLong, isInYear, monthWeeks, trainingsOnDay, weekDays } from '../domain/calendar'
import { gapOn, type Gap } from '../domain/gaps'
import { MONTH_NAMES, WEEKDAY_SHORT } from '../domain/labels'
import { dayImpact } from '../domain/poster'
import type { ClashLevel } from '../domain/training'
import type { CalendarEvent, Training } from '../domain/types'

/** Events shown in a day cell before the "+n more" line. */
const MONTH_CELL_MAX_EVENTS = 4

interface MonthViewProps {
  /** 0-based month of 2027. */
  month: number
  events: CalendarEvent[]
  trainings: Training[]
  gaps: Gap[]
  gapMinDays: number
  /** Sessions on a High or Peak day, by id. */
  clashes: ReadonlyMap<string, ClashLevel>
  onMonthChange: (month: number) => void
  onOpenWeek: (iso: string) => void
  onOpenEvent: (id: string) => void
  onOpenTraining: (id: string) => void
}

/** A month as a grid of weeks, with event chips, trainings and opportunity tags. */
export function MonthView({
  month,
  events,
  trainings,
  gaps,
  gapMinDays,
  clashes,
  onMonthChange,
  onOpenWeek,
  onOpenEvent,
  onOpenTraining,
}: MonthViewProps) {
  const title = `${MONTH_NAMES[month]} 2027`
  const cells = monthWeeks(month).flatMap((monday) => weekDays(monday))

  return (
    <section className="flex flex-col gap-3">
      <MonthNav title={title} month={month} onMonthChange={onMonthChange} />

      <ul className="grid grid-cols-7 gap-1 text-xs uppercase tracking-widest text-bone/60">
        {WEEKDAY_SHORT.map((name) => (
          <li key={name} className="px-1">
            {name}
          </li>
        ))}
      </ul>

      <ol aria-label={`Days, ${title}`} className="grid grid-cols-7 gap-1">
        {cells.map((iso) => {
          const inMonth = isInYear(iso) && parseISO(iso).getMonth() === month
          if (!inMonth) return <li key={iso} aria-hidden="true" />

          return (
            <MonthDayCell
              key={iso}
              iso={iso}
              events={events}
              trainings={trainings}
              clashes={clashes}
              gap={gapOn(gaps, iso)}
              onOpenWeek={onOpenWeek}
              onOpenEvent={onOpenEvent}
              onOpenTraining={onOpenTraining}
            />
          )
        })}
      </ol>

      <p className="text-sm text-bone/70">
        {`Opportunity: part of a run of ${gapMinDays} or more days with no High or Peak event. Room for our own events.`}
      </p>
    </section>
  )
}

interface MonthDayCellProps {
  iso: string
  events: CalendarEvent[]
  trainings: Training[]
  clashes: ReadonlyMap<string, ClashLevel>
  gap: Gap | undefined
  onOpenWeek: (iso: string) => void
  onOpenEvent: (id: string) => void
  onOpenTraining: (id: string) => void
}

/** One day of the month: a drop target holding the heat strip, the day button, chips and trainings. */
function MonthDayCell({ iso, events, trainings, clashes, gap, onOpenWeek, onOpenEvent, onOpenTraining }: MonthDayCellProps) {
  const data: DropData = { iso }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(iso), data })
  const impact = dayImpact(events, iso)
  const dayEvents = eventsOnDay(events, iso)
  const dayTrainings = trainingsOnDay(trainings, iso)
  const date = parseISO(iso)
  const weekend = date.getDay() === 0 || date.getDay() === 6
  const dayNumber = date.getDate()

  return (
    <li
    ref={setNodeRef}
    data-day={iso}
    className={`flex min-h-28 flex-col gap-1 border border-line p-1 ${weekend ? 'bg-weekend' : 'bg-panel'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
  >
      {impact && <div aria-hidden="true" className={`h-1 ${IMPACT_HEAT[impact]}`} />}
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          aria-label={`Open week of ${formatDayLong(iso)}`}
          onClick={() => onOpenWeek(iso)}
          className="px-1 text-sm tabular-nums text-bone hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
        >
          {dayNumber}
        </button>
        {gap && (
          <span className="border border-dashed border-gap px-1 text-xs text-bone/70">Opportunity</span>
        )}
      </div>
      {dayEvents.length > 0 && (
        <ul aria-label="Events" className="flex flex-col gap-0.5">
          {dayEvents.slice(0, MONTH_CELL_MAX_EVENTS).map((event) => (
            <EventChip
              key={event.id}
              event={event}
              label={event.status === 'tbc' ? `${event.title} · TBC` : event.title}
              dayIso={iso}
              onOpen={onOpenEvent}
            />
          ))}
        </ul>
      )}
      {dayEvents.length > MONTH_CELL_MAX_EVENTS && (
        <p className="text-xs text-bone/70">{`+${dayEvents.length - MONTH_CELL_MAX_EVENTS} more`}</p>
      )}
      {dayTrainings.length > 0 && (
        <ul aria-label="Trainings" className="flex flex-col gap-0.5">
          {dayTrainings.map((training) => (
            <li key={training.id} className="min-w-0">
              <TrainingChip
                training={training}
                clash={clashes.get(training.id)}
                label={`${training.start_time} ${training.title}`}
                onOpen={onOpenTraining}
              />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
