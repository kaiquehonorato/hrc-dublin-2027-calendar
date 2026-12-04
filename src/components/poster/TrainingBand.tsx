import { format } from 'date-fns'
import { IMPACT_LABEL } from '../../domain/labels'
import {
  BAND_ROW,
  POSTER_YEAR,
  monthOffset,
  trainingDescription,
  trainingsByDay,
} from '../../domain/poster'
import type { ClashLevel } from '../../domain/training'
import type { Training } from '../../domain/types'

interface TrainingBandProps {
  month: number
  trainings: Training[]
  /** Sessions on a High or Peak day, by id. A day with any of them is drawn as a clash. */
  clashes: ReadonlyMap<string, ClashLevel>
}

/** The training band: one tick per day with training, on the last grid row of the month. A clash turns the tick orange. */
export function TrainingBand({ month, trainings, clashes }: TrainingBandProps) {
  const monthName = format(new Date(POSTER_YEAR, month, 1), 'MMMM')
  const offset = monthOffset(month)
  const days = [...trainingsByDay(trainings, month).entries()].sort(([a], [b]) => a - b)

  return (
    <ul
      aria-label={`Training, ${monthName} ${POSTER_YEAR}`}
      className="poster-columns poster-month-rows pointer-events-none absolute inset-0 grid"
    >
      {days.map(([day, dayTrainings]) => {
        const description = dayTrainings
          .map((training) => {
            const clash = clashes.get(training.id)
            return clash ? `${trainingDescription(training)}, clash: ${IMPACT_LABEL[clash]} day` : trainingDescription(training)
          })
          .join('; ')
        const clashing = dayTrainings.some((training) => clashes.has(training.id))
        return (
          <li
            key={day}
            className={`pointer-events-auto rounded-sm ${clashing ? 'bg-alert text-on-accent' : 'bg-training text-ink'}`}
            style={{ gridColumn: offset + day + 1, gridRow: BAND_ROW }}
          >
            <span
              aria-hidden="true"
              title={description}
              className="flex h-full w-full items-center justify-center text-poster-tick leading-none font-semibold tabular-nums"
            >
              {dayTrainings.length > 1 ? dayTrainings.length : null}
            </span>
            <span className="sr-only">{description}</span>
          </li>
        )
      })}
    </ul>
  )
}
