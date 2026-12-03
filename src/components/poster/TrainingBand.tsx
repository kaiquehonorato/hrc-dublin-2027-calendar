import { format } from 'date-fns'
import {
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
      {days.map(([day, dayTrainings]) => (
        <li
          key={day}
          className="pointer-events-auto flex items-center justify-center rounded-sm bg-training text-poster-small leading-none text-ink"
          style={{ gridColumn: offset + day + 1, gridRow: 5 }}
        >
          {dayTrainings.length > 1 && <span aria-hidden="true">{dayTrainings.length}</span>}
          <span className="sr-only">{dayTrainings.map(trainingDescription).join('; ')}</span>
        </li>
      ))}
    </ul>
  )
}
