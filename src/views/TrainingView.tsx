import { useDroppable } from '@dnd-kit/core'
import { getISODay, parseISO } from 'date-fns'
import { MonthNav } from '../components/MonthNav'
import { TrainingChip } from '../components/TrainingChip'
import { slotDropId, type DropData } from '../components/dragDrop'
import { IMPACT_HEAT } from '../components/poster/impactStyles'
import { PRIMARY_BUTTON } from '../components/formStyles'
import { firstOfMonth, formatDayLong, formatDayShort, trainingsOnDay } from '../domain/calendar'
import { IMPACT_LABEL, MONTH_NAMES, TRAINING_STATUS_LABEL } from '../domain/labels'
import { DEPARTMENTS } from '../domain/schemas'
import { daysInMonth, dayImpact, isoDateOf } from '../domain/poster'
import type { ClashLevel } from '../domain/training'
import type { CalendarEvent, Department, Training } from '../domain/types'

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const

/** A department chip: pressed chips are gold, the others are outlined. */
const CHIP = 'border px-2 py-0.5 text-sm focus-visible:outline-2 focus-visible:outline-gold'
const CHIP_ON = `${CHIP} border-gold bg-gold/15 text-gold`
const CHIP_OFF = `${CHIP} border-line text-bone/70 hover:text-gold`

const ACTION_BUTTON =
  'border border-line px-2 py-0.5 text-sm text-bone/80 hover:text-gold focus-visible:outline-2 focus-visible:outline-gold'

interface TrainingViewProps {
  /** 0-based month of 2027. */
  month: number
  /** Every live event (unfiltered): the busy strip uses them. */
  events: CalendarEvent[]
  trainings: Training[]
  clashes: ReadonlyMap<string, ClashLevel>
  department: Department | null
  onMonthChange: (month: number) => void
  onDepartmentChange: (department: Department | null) => void
  onOpenTraining: (id: string) => void
  onAddTraining: (iso: string, department: Department | undefined) => void
  onDuplicateTraining: (id: string) => void
}

/**
 * The Training view: a planner for one month (departments down, days across, with a
 * busy strip), and the month's sessions as a list with Edit and Duplicate.
 */
export function TrainingView({
  month,
  events,
  trainings,
  clashes,
  department,
  onMonthChange,
  onDepartmentChange,
  onOpenTraining,
  onAddTraining,
  onDuplicateTraining,
}: TrainingViewProps) {
  const monthName = MONTH_NAMES[month]
  const days = Array.from({ length: daysInMonth(month) }, (_, index) => isoDateOf(month, index + 1))
  const dayIsos = new Set(days)
  // Every department is a row; a filtered view shows its department and the "All" row.
  const rows: Department[] = department === null ? [...DEPARTMENTS] : [...new Set<Department>([department, 'All'])]
  const sessions = trainings
    .filter((training) => dayIsos.has(training.date) && rows.includes(training.department))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time))

  return (
    <section className="flex flex-col gap-4">
      <MonthNav title={`Training · ${monthName} 2027`} month={month} onMonthChange={onMonthChange} />

      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button
          type="button"
          onClick={() => onAddTraining(firstOfMonth(month), department ?? undefined)}
          className={PRIMARY_BUTTON}
        >
          Add training
        </button>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mr-2 text-xs uppercase tracking-widest text-bone/70">Department</legend>
          <button
            type="button"
            aria-pressed={department === null}
            className={department === null ? CHIP_ON : CHIP_OFF}
            onClick={() => onDepartmentChange(null)}
          >
            Every department
          </button>
          {DEPARTMENTS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={department === name}
              className={department === name ? CHIP_ON : CHIP_OFF}
              onClick={() => onDepartmentChange(name)}
            >
              {name}
            </button>
          ))}
        </fieldset>
      </div>

      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-0.5 text-sm print:w-full print:table-fixed print:border-collapse print:text-xs">
          <caption className="sr-only">{`Training planner, ${monthName} 2027`}</caption>
          <thead>
            <tr>
              <th scope="col" className="print:w-20" />
              {days.map((iso) => {
                const weekday = isoDay(iso)
                return (
                  <th
                    key={iso}
                    scope="col"
                    aria-label={formatDayLong(iso)}
                    className={`min-w-12 px-1 font-normal print:min-w-0 print:px-0 ${weekday >= 6 ? 'bg-weekend' : ''}`}
                  >
                    <span className="block tabular-nums">{parseISO(iso).getDate()}</span>
                    <span aria-hidden="true" className="block text-xs text-bone/60">
                      {WEEKDAY_LETTERS[weekday - 1]}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className="pr-2 text-left font-normal text-bone/70">
                Busy
              </th>
              {days.map((iso) => {
                const impact = dayImpact(events, iso)
                return (
                  <td key={iso} className={`h-4 min-w-12 align-middle print:min-w-0 ${isoDay(iso) >= 6 ? 'bg-weekend' : ''}`}>
                    {impact && (
                      <>
                        <div aria-hidden="true" className={`h-2 ${IMPACT_HEAT[impact]}`} />
                        <span className="sr-only">{IMPACT_LABEL[impact]}</span>
                      </>
                    )}
                  </td>
                )
              })}
            </tr>
            {rows.map((name) => (
              <tr key={name}>
                <th scope="row" className="pr-2 text-left font-normal whitespace-nowrap">
                  {name}
                </th>
                {days.map((iso) => (
                  <PlannerCell
                    key={iso}
                    iso={iso}
                    department={name}
                    trainings={trainings}
                    clashes={clashes}
                    onOpenTraining={onOpenTraining}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="font-display text-lg uppercase tracking-widest text-gold">Sessions</h2>
        {sessions.length === 0 ? (
          <p>{`No training in ${monthName} 2027.`}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-bone/70">
                  <th scope="col" className="py-1 font-normal">Date</th>
                  <th scope="col" className="py-1 font-normal">Time</th>
                  <th scope="col" className="py-1 font-normal">Title</th>
                  <th scope="col" className="py-1 font-normal">Department</th>
                  <th scope="col" className="py-1 font-normal">Trainer</th>
                  <th scope="col" className="py-1 font-normal">Attendees</th>
                  <th scope="col" className="py-1 font-normal">Mandatory</th>
                  <th scope="col" className="py-1 font-normal">Status</th>
                  <th scope="col" className="py-1 font-normal">Clash</th>
                  <th scope="col" className="py-1 font-normal print:hidden">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((training) => {
                  const clash = clashes.get(training.id)
                  const when = formatDayLong(training.date)
                  return (
                    <tr key={training.id} className="border-t border-line">
                      <td className="py-1 tabular-nums">{formatDayShort(training.date)}</td>
                      <td className="py-1 tabular-nums">{`${training.start_time} to ${training.end_time}`}</td>
                      <td className="py-1">{training.title}</td>
                      <td className="py-1">{training.department}</td>
                      <td className="py-1">{training.trainer}</td>
                      <td className="py-1">
                        <span className="tabular-nums">
                          {training.capacity === undefined
                            ? `${training.attendees.length}`
                            : `${training.attendees.length} / ${training.capacity}`}
                        </span>
                        {/* Names only on paper, so staff find themselves on the wall copy (user, R5). */}
                        {training.attendees.length > 0 && (
                          <span className="hidden text-xs print:block">{training.attendees.join(', ')}</span>
                        )}
                      </td>
                      <td className="py-1">{training.mandatory ? 'Yes' : ''}</td>
                      <td className="py-1">{TRAINING_STATUS_LABEL[training.status]}</td>
                      <td className="py-1 text-alert">{clash ? `${IMPACT_LABEL[clash]} day` : ''}</td>
                      <td className="py-1 print:hidden">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-label={`Edit ${training.title}, ${when}`}
                            onClick={() => onOpenTraining(training.id)}
                            className={ACTION_BUTTON}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Duplicate ${training.title}, ${when}`}
                            onClick={() => onDuplicateTraining(training.id)}
                            className={ACTION_BUTTON}
                          >
                            Duplicate
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}

interface PlannerCellProps {
  iso: string
  department: Department
  trainings: Training[]
  clashes: ReadonlyMap<string, ClashLevel>
  onOpenTraining: (id: string) => void
}

/** One planner cell: a drop target for its department and day, holding that day's sessions. */
function PlannerCell({ iso, department, trainings, clashes, onOpenTraining }: PlannerCellProps) {
  const data: DropData = { iso, department }
  const { setNodeRef, isOver } = useDroppable({ id: slotDropId(department, iso), data })
  const sessions = trainingsOnDay(trainings, iso).filter((training) => training.department === department)
  const weekend = isoDay(iso) >= 6

  return (
    <td
      ref={setNodeRef}
      data-day={iso}
      data-department={department}
      className={`min-w-12 border border-line p-0.5 align-top print:min-w-0 print:p-0 ${weekend ? 'bg-weekend' : 'bg-panel'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
    >
      <div className="flex flex-col gap-0.5">
        {sessions.map((training) => (
          <TrainingChip
            key={training.id}
            training={training}
            clash={clashes.get(training.id)}
            label={training.start_time}
            onOpen={onOpenTraining}
          />
        ))}
      </div>
    </td>
  )
}

/** ISO weekday of a YYYY-MM-DD string, Monday 1 to Sunday 7. */
function isoDay(iso: string): number {
  return getISODay(parseISO(iso))
}
