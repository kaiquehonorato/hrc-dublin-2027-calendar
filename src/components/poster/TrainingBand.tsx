import { format } from 'date-fns'
import {
  BAND_ROW,
  POSTER_YEAR,
  monthOffset,
  trainingDescription,
  trainingsByDay,
} from '../../domain/poster'
import type { Training } from '../../domain/types'

interface TrainingBandProps {
  month: number
  trainings: Training[]
}

/** The training band: one tick per day with training, on the last grid row of the month. */
export function TrainingBand({ month, trainings }: TrainingBandProps) {
  const monthName = format(new Date(POSTER_YEAR, month, 1), 'MMMM')
  const offset = monthOffset(month)
  const days = [...trainingsByDay(trainings, month).entries()].sort(([a], [b]) => a - b)

  return (
    <ul
      aria-label={`Training, ${monthName} ${POSTER_YEAR}`}
      className="poster-columns poster-month-rows pointer-events-none absolute inset-0 grid"
    >
      {days.map(([day, dayTrainings]) => {
        const description = dayTrainings.map(trainingDescription).join('; ')
        return (
          <li
            key={day}
            className="pointer-events-auto rounded-sm bg-training"
            style={{ gridColumn: offset + day + 1, gridRow: BAND_ROW }}
          >
            <span
              aria-hidden="true"
              title={description}
              className="flex h-full w-full items-center justify-center text-poster-tick leading-none font-semibold text-ink tabular-nums"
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
