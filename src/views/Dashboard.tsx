import { useMemo } from 'react'
import { addDaysIso, formatDayLong, formatDayShort } from '../domain/calendar'
import { dashboardStats } from '../domain/dashboard'
import { GAP_MIN_DAY_OPTIONS, type Gap } from '../domain/gaps'
import { CATEGORY_LABEL, IMPACT_LABEL, MONTH_NAMES } from '../domain/labels'
import { formatDateRange } from '../domain/poster'
import { clashingTrainings, departmentHours, type ClashLevel } from '../domain/training'
import type { CalendarEvent, Training } from '../domain/types'
import { IMPACT_FILL } from '../components/poster/impactStyles'

/** Titles listed per busiest day before "+n more". */
const BUSY_DAY_TITLES = 3
/** Days in the longest month: the scale of the month bars. */
const MAX_DAYS_IN_MONTH = 31

interface DashboardProps {
  /** The filtered events. */
  events: CalendarEvent[]
  isFiltering: boolean
  /** Gaps and quiet weekends come from ALL events. */
  gaps: Gap[]
  gapMinDays: number
  quietWeekends: string[]
  /** Live trainings: the hours and the busy-day list use them. Not filtered. */
  trainings: Training[]
  /** Sessions on a High or Peak day, by id. */
  clashes: ReadonlyMap<string, ClashLevel>
  onGapMinDaysChange: (days: number) => void
  onOpenWeek: (iso: string) => void
  /** Opens a placeholder form on the day. */
  onAddFuture: (iso: string) => void
  onOpenTraining: (id: string) => void
}

const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'
/*
 * Every "Open week" button's name starts with its visible text (so voice control
 * finds it) and says which list it is in (so each name is unique).
 */
const OPEN_WEEK_BUTTON =
  'border border-line px-2 py-0.5 text-sm text-bone/80 hover:text-gold focus-visible:outline-2 focus-visible:outline-gold'

/** Stats, busy days, opportunities, quiet weekends and category counts. */
export function Dashboard({
  events,
  isFiltering,
  gaps,
  gapMinDays,
  quietWeekends,
  trainings,
  clashes,
  onGapMinDaysChange,
  onOpenWeek,
  onAddFuture,
  onOpenTraining,
}: DashboardProps) {
  const stats = useMemo(() => dashboardStats(events), [events])
  const quietDays = gaps.reduce((sum, gap) => sum + gap.days, 0)
  const hours = useMemo(() => departmentHours(trainings), [trainings])
  const busyTraining = useMemo(() => clashingTrainings(trainings, clashes), [trainings, clashes])

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl uppercase tracking-widest text-gold">Dashboard</h1>
        {isFiltering && (
          <p className="text-sm text-bone/70">Stats use the current filters. Opportunities always use every event.</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Events" value={stats.total} note={`${stats.byStatus.confirmed} confirmed · ${stats.byStatus.tbc} TBC`} />
        <Tile label="Peak days" value={stats.dayCounts.peak} />
        <Tile label="High days" value={stats.dayCounts.high} />
        <Tile label="Opportunities" value={gaps.length} note={`${quietDays} quiet days in runs of ${gapMinDays}+`} />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Busy days by month</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-bone/70">
              <th scope="col" className="py-1 font-normal">Month</th>
              <th scope="col" className="py-1 font-normal">High</th>
              <th scope="col" className="py-1 font-normal">Peak</th>
              <th scope="col" className="w-1/2 py-1 font-normal" aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {stats.months.map((row) => (
              <tr key={row.month} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal">{MONTH_NAMES[row.month]}</th>
                <td className="py-1 tabular-nums">{row.high}</td>
                <td className="py-1 tabular-nums">{row.peak}</td>
                <td className="py-1" aria-hidden="true">
                  <div className="flex h-3 w-full bg-line">
                    <span className="h-full bg-impact-peak" style={{ width: `${(row.peak / MAX_DAYS_IN_MONTH) * 100}%` }} />
                    <span className="h-full bg-impact-high" style={{ width: `${(row.high / MAX_DAYS_IN_MONTH) * 100}%` }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Busiest days</h2>
        <ol className="flex flex-col gap-2">
          {stats.busiestDays.map((day) => (
            <li key={day.date} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-28 tabular-nums">{formatDayShort(day.date)}</span>
              <span className={`px-1 text-xs ${IMPACT_FILL[day.impact]}`}>{IMPACT_LABEL[day.impact]}</span>
              <span className="text-bone/80">
                {day.events.slice(0, BUSY_DAY_TITLES).map((event) => event.title).join(', ')}
                {day.events.length > BUSY_DAY_TITLES ? ` +${day.events.length - BUSY_DAY_TITLES} more` : ''}
              </span>
              <button
                type="button"
                aria-label={`Open week of ${formatDayLong(day.date)}`}
                onClick={() => onOpenWeek(day.date)}
                className={OPEN_WEEK_BUTTON}
              >
                Open week
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className={`mr-auto ${SECTION_HEADING}`}>Opportunities</h2>
          <select
            aria-label="Minimum quiet days"
            value={gapMinDays}
            onChange={(event) => onGapMinDaysChange(Number(event.target.value))}
            className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold"
          >
            {GAP_MIN_DAY_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {`${days} days`}
              </option>
            ))}
          </select>
        </div>
        <ul className="flex flex-col gap-2">
          {gaps.map((gap) => (
            <li key={gap.start} className="flex flex-wrap items-center gap-2 text-sm">
              <p>{`${formatDateRange(gap.start, gap.end)} · ${gap.days} days · ${gap.weekends} quiet ${gap.weekends === 1 ? 'weekend' : 'weekends'}`}</p>
              {gap.planned.length > 0 && (
                <p className="text-bone/70">{`Planned: ${gap.planned.map((event) => event.title).join(', ')}`}</p>
              )}
              <button
                type="button"
                aria-label={`Open week of the opportunity from ${formatDayLong(gap.start)}`}
                onClick={() => onOpenWeek(gap.start)}
                className={OPEN_WEEK_BUTTON}
              >
                Open week
              </button>
              <button
                type="button"
                aria-label={`Add future event in the opportunity from ${formatDayLong(gap.start)}`}
                onClick={() => onAddFuture(gap.start)}
                className={OPEN_WEEK_BUTTON}
              >
                Add future event
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Training hours by department</h2>
        <table className="w-full max-w-md text-sm">
          <thead>
            <tr className="text-left text-bone/70">
              <th scope="col" className="py-1 font-normal">Department</th>
              <th scope="col" className="py-1 font-normal">Sessions</th>
              <th scope="col" className="py-1 font-normal">Hours</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((row) => (
              <tr key={row.department} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal">{row.department}</th>
                <td className="py-1 tabular-nums">{row.sessions}</td>
                <td className="py-1 tabular-nums">{Math.round(row.hours * 10) / 10}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Training on busy days</h2>
        {busyTraining.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {busyTraining.map((training) => {
              const clash = clashes.get(training.id)
              return (
                <li key={training.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="tabular-nums">
                    {`${formatDayShort(training.date)} · ${training.start_time} to ${training.end_time} · ${training.title} · ${training.department} · `}
                  </span>
                  {clash && <span className="text-alert">{`${IMPACT_LABEL[clash]} day`}</span>}
                  <button
                    type="button"
                    aria-label={`Edit ${training.title}, ${formatDayLong(training.date)}`}
                    onClick={() => onOpenTraining(training.id)}
                    className={OPEN_WEEK_BUTTON}
                  >
                    Edit
                  </button>
                </li>
              )
            })}
          </ol>
        ) : (
          <p>No training on High or Peak days.</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Quiet weekends</h2>
        <ul className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
          {quietWeekends.map((friday) => {
            const saturday = addDaysIso(friday, 1)
            return (
              <li key={friday} className="flex items-center justify-between gap-2">
                <span>{`${formatDayShort(friday)} – ${formatDayShort(saturday)}`}</span>
                <button
                  type="button"
                  aria-label={`Open week of the quiet weekend from ${formatDayLong(friday)}`}
                  onClick={() => onOpenWeek(friday)}
                  className={OPEN_WEEK_BUTTON}
                >
                  Open week
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Events by category</h2>
        <table className="w-full max-w-md text-sm">
          <thead>
            <tr className="text-left text-bone/70">
              <th scope="col" className="py-1 font-normal">Category</th>
              <th scope="col" className="py-1 font-normal">Events</th>
            </tr>
          </thead>
          <tbody>
            {stats.byCategory.map((row) => (
              <tr key={row.category} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal">{CATEGORY_LABEL[row.category]}</th>
                <td className="py-1 tabular-nums">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Tile({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="flex flex-col gap-1 border border-line bg-panel p-4">
      <p className="text-sm uppercase tracking-widest text-bone/70">{label}</p>
      <p className="font-display text-4xl tabular-nums text-gold">{value}</p>
      {note && <p className="text-xs text-bone/70">{note}</p>}
    </div>
  )
}
