import { useDroppable } from '@dnd-kit/core'
import { parseISO } from 'date-fns'
import { EventChip } from '../components/EventChip'
import { dayDropId, type DropData } from '../components/dragDrop'
import { IMPACT_HEAT } from '../components/poster/impactStyles'
import { eventsOnDay, formatDayLong, isInYear, monthWeeks, trainingsOnDay, weekDays } from '../domain/calendar'
import { gapOn, type Gap } from '../domain/gaps'
import { MONTH_NAMES, WEEKDAY_SHORT } from '../domain/labels'
import { dayImpact } from '../domain/poster'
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
  onMonthChange: (month: number) => void
  onOpenWeek: (iso: string) => void
  onOpenEvent: (id: string) => void
}

/** A month as a grid of weeks, with event chips, trainings and opportunity tags. */
export function MonthView({
  month,
  events,
  trainings,
  gaps,
  gapMinDays,
  onMonthChange,
  onOpenWeek,
  onOpenEvent,
}: MonthViewProps) {
  const title = `${MONTH_NAMES[month]} 2027`
  const cells = monthWeeks(month).flatMap((monday) => weekDays(monday))

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase tracking-widest text-gold">{title}</h1>
        <button
          type="button"
          aria-label="Previous month"
          disabled={month === 0}
          onClick={() => onMonthChange(month - 1)}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Previous
        </button>
        <button
          type="button"
          aria-label="Next month"
          disabled={month === 11}
          onClick={() => onMonthChange(month + 1)}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Next
        </button>
        <select
          aria-label="Month"
          value={month}
          onChange={(event) => onMonthChange(Number(event.target.value))}
          className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold"
        >
          {MONTH_NAMES.map((name, index) => (
            <option key={name} value={index}>
              {name}
            </option>
          ))}
        </select>
      </div>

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
              gap={gapOn(gaps, iso)}
              onOpenWeek={onOpenWeek}
              onOpenEvent={onOpenEvent}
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
  gap: Gap | undefined
  onOpenWeek: (iso: string) => void
  onOpenEvent: (id: string) => void
}

/** One day of the month: a drop target holding the heat strip, the day button, chips and trainings. */
function MonthDayCell({ iso, events, trainings, gap, onOpenWeek, onOpenEvent }: MonthDayCellProps) {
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
            <li key={training.id} className="truncate bg-training px-1 text-xs text-ink">
              {`${training.start_time} ${training.title}`}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
