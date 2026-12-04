import { useDroppable } from '@dnd-kit/core'
import { format } from 'date-fns'
import {
  POSTER_YEAR,
  daysInMonth,
  dayImpact,
  eventDescription,
  isWeekendColumn,
  isoDateOf,
  layoutMonth,
  monthOffset,
} from '../../domain/poster'
import type { ClashLevel } from '../../domain/training'
import type { CalendarEvent, Impact, Training } from '../../domain/types'
import { dayDropId, type DropData } from '../dragDrop'
import { EventBar } from './EventBar'
import { TrainingBand } from './TrainingBand'
import { IMPACT_HEAT } from './impactStyles'

interface MonthRowProps {
  month: number
  events: CalendarEvent[]
  trainings: Training[]
  clashes: ReadonlyMap<string, ClashLevel>
  onOpenEvent: (id: string) => void
}

/**
 * One month as a grid: day cells underneath, event bars and the training band on top.
 * Rows: day numbers, three event lanes, training band.
 */
export function MonthRow({ month, events, trainings, clashes, onOpenEvent }: MonthRowProps) {
  const monthStart = new Date(POSTER_YEAR, month, 1)
  const monthName = format(monthStart, 'MMMM')
  const shortName = format(monthStart, 'MMM').toUpperCase()
  const headingId = `month-${month}`
  const offset = monthOffset(month)
  const layout = layoutMonth(events, month)

  const dayCells = Array.from({ length: daysInMonth(month) }, (_, index) => {
    const day = index + 1
    return (
      <PosterDayCell
        key={day}
        iso={isoDateOf(month, day)}
        day={day}
        column={offset + day}
        impact={dayImpact(events, isoDateOf(month, day))}
        hidden={layout.hiddenByDay.get(day) ?? 0}
      />
    )
  })

  return (
    <section
      aria-labelledby={headingId}
      className="poster-columns poster-month-rows relative grid min-h-0"
    >
      <h2 id={headingId} className="col-start-1 row-span-full flex items-center pl-poster-gap font-display text-poster-month text-gold">
        <span aria-hidden="true">{shortName}</span>
        <span className="sr-only">{`${monthName} ${POSTER_YEAR}`}</span>
      </h2>
      {dayCells}
      <ul
        aria-label={`Events, ${monthName} ${POSTER_YEAR}`}
        className="poster-columns poster-month-rows pointer-events-none absolute inset-0 grid"
      >
        {layout.bars.map((bar) => (
          <EventBar key={`${bar.event.id}-${bar.startColumn}`} bar={bar} month={month} onOpenEvent={onOpenEvent} />
        ))}
        {/* Events with no room on the poster: shown as +N, and still listed for screen readers. */}
        {layout.hiddenEvents.map((event) => (
          <li key={event.id} className="sr-only">
            {`${eventDescription(event)}, not shown: day full`}
          </li>
        ))}
      </ul>
      <TrainingBand month={month} trainings={trainings} clashes={clashes} />
    </section>
  )
}

interface PosterDayCellProps {
  iso: string
  day: number
  column: number
  impact: Impact | undefined
  /** Events hidden on this day (the +N mark). */
  hidden: number
}

/** One day under the bars: a drop target. It looks exactly as before Phase 5 until something is dragged over it. */
function PosterDayCell({ iso, day, column, impact, hidden }: PosterDayCellProps) {
  const data: DropData = { iso }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(iso), data })
  return (
    <div
      ref={setNodeRef}
      data-day={iso}
      aria-hidden="true"
      style={{ gridColumn: column + 1, gridRow: '1 / -1' }}
      className={`relative border border-line ${isWeekendColumn(column) ? 'bg-weekend' : 'bg-panel'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
    >
      {impact && <div className={`absolute inset-x-0 top-0 h-poster-heat ${IMPACT_HEAT[impact]}`} />}
      <span className="absolute top-0 left-0 flex h-poster-daynum items-center px-poster-gap text-poster-small text-bone/70 tabular-nums">
        {day}
      </span>
      {hidden > 0 && (
        <span className="absolute top-0 right-0 flex h-poster-daynum items-center px-poster-gap text-poster-small text-gold tabular-nums">
          {`+${hidden}`}
        </span>
      )}
    </div>
  )
}
