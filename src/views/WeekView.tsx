import { parseISO } from 'date-fns'
import { IMPACT_BORDER, IMPACT_FILL, IMPACT_HEAT } from '../components/poster/impactStyles'
import {
  FIRST_WEEK,
  LAST_WEEK,
  eventsOnDay,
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
import type { CalendarEvent, Training } from '../domain/types'

interface WeekViewProps {
  /** A Monday, FIRST_WEEK..LAST_WEEK. */
  weekStart: string
  events: CalendarEvent[]
  trainings: Training[]
  gaps: Gap[]
  onWeekChange: (weekStart: string) => void
}

/** Seven day columns, each with its event cards and trainings. */
export function WeekView({ weekStart, events, trainings, gaps, onWeekChange }: WeekViewProps) {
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
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Previous week
        </button>
        <button
          type="button"
          disabled={weekStart >= LAST_WEEK}
          onClick={() => onWeekChange(shiftWeek(weekStart, 1))}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Next week
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weekDays(weekStart).map((iso) => {
          const headingId = `week-day-${iso}`
          const weekend = [0, 6].includes(parseISO(iso).getDay())
          if (!isInYear(iso)) {
            return (
              <section key={iso} aria-labelledby={headingId} className="flex flex-col gap-2 border border-line bg-panel p-2">
                <h2 id={headingId} className="font-display text-sm uppercase tracking-widest text-bone/50">
                  {formatDayShort(iso)}
                </h2>
                <p className="text-sm text-bone/50">Outside 2027</p>
              </section>
            )
          }

          const impact = dayImpact(events, iso)
          const gap = gapOn(gaps, iso)
          const dayEvents = eventsOnDay(events, iso)
          const dayTrainings = trainingsOnDay(trainings, iso)

          return (
            <section
              key={iso}
              aria-labelledby={headingId}
              className={`flex min-w-0 flex-col gap-2 border border-line p-2 ${weekend ? 'bg-weekend' : 'bg-ink'}`}
            >
              {impact && <div aria-hidden="true" className={`h-1 ${IMPACT_HEAT[impact]}`} />}
              <div className="flex items-center justify-between gap-1">
                <h2 id={headingId} className="font-display text-sm uppercase tracking-widest text-gold">
                  {formatDayShort(iso)}
                </h2>
                {gap && <span className="border border-dashed border-gap px-1 text-xs text-bone/70">Opportunity</span>}
              </div>

              {dayEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}

              {dayTrainings.map((training) => (
                <p key={training.id} className="bg-training px-2 py-1 text-xs text-ink">
                  {`${training.start_time} to ${training.end_time} · ${training.title} · ${training.department}`}
                </p>
              ))}
            </section>
          )
        })}
      </div>
    </section>
  )
}

/** One event as a card: title, venue, category, impact, status, attendance and source. */
function EventCard({ event }: { event: CalendarEvent }) {
  const venueLine = event.venue ? `${event.venue} · ${CATEGORY_LABEL[event.category]}` : CATEGORY_LABEL[event.category]
  const statusBadge =
    event.status === 'tbc' ? (
      <span className="border border-dashed border-current px-1 text-xs">TBC</span>
    ) : event.status === 'placeholder' ? (
      <span className="border border-dotted border-gold px-1 text-xs italic text-gold-soft">Placeholder</span>
    ) : null

  return (
    <article className={`border-l-4 bg-panel p-2 ${IMPACT_BORDER[event.impact]}`}>
      <h3 className="text-sm font-semibold text-bone">{event.title}</h3>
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
