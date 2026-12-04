import { POSTER_COLUMNS, isWeekendColumn } from '../domain/poster'
import type { ClashLevel } from '../domain/training'
import type { CalendarEvent, Training } from '../domain/types'
import { Legend } from '../components/poster/Legend'
import { MonthRow } from '../components/poster/MonthRow'
import { PosterHeader } from '../components/poster/PosterHeader'

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const
const MONTHS = Array.from({ length: 12 }, (_, month) => month)

/** The weekday header row. Hidden from screen readers: the month rows carry the meaning. */
function WeekdayRow() {
  return (
    <div aria-hidden="true" className="poster-columns grid h-poster-weekday items-center">
      {Array.from({ length: POSTER_COLUMNS }, (_, index) => {
        const column = index + 1
        return (
          <span
            key={column}
            style={{ gridColumn: column + 1 }}
            className={`text-center text-poster-small font-medium ${isWeekendColumn(column) ? 'text-gold' : 'text-bone/60'}`}
          >
            {WEEKDAY_LETTERS[index % 7]}
          </span>
        )
      })}
    </div>
  )
}

interface YearPosterProps {
  events: CalendarEvent[]
  trainings: Training[]
  /** Sessions on a High or Peak day, by id: drawn as clash ticks. */
  clashes: ReadonlyMap<string, ClashLevel>
  isSample: boolean
  /** The live site's address, for the QR code in the header (Phase 7). */
  siteUrl: string | null
  onOpenEvent: (id: string) => void
}

/** The static 2027 year poster: 12 month rows aligned by weekday. */
export function YearPoster({ events, trainings, clashes, isSample, siteUrl, onOpenEvent }: YearPosterProps) {
  return (
    <div className="poster-frame">
      <div data-testid="year-poster" className="poster flex flex-col bg-page p-poster-pad">
        <PosterHeader isSample={isSample} siteUrl={siteUrl} />
        <WeekdayRow />
        <div className="grid min-h-0 flex-1 grid-rows-[repeat(12,minmax(0,1fr))] gap-poster-gap">
          {MONTHS.map((month) => (
            <MonthRow
              key={month}
              month={month}
              events={events}
              trainings={trainings}
              clashes={clashes}
              onOpenEvent={onOpenEvent}
            />
          ))}
        </div>
        <Legend isSample={isSample} />
      </div>
    </div>
  )
}
