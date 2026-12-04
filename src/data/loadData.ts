import sampleEventRows from '../../data/sample-events-2027.json'
import sampleTrainingRows from '../../data/sample-trainings-2027.json'
import { parseEvents, parseTrainings } from '../domain/schemas'
import type { CalendarEvent, Training } from '../domain/types'

/**
 * Where the calendar's data comes from.
 * - live: the shared Supabase database, behind the team login (Phase 6;
 *   src/data/remote.ts). The researched files in data/ are not bundled: they
 *   would put the whole calendar in a public page. They are imported into the
 *   database once, with the Dashboard's Import button.
 * - sample: the obviously fake files in data/sample-*.json, edited in this tab
 *   only. Used by the tests and the visual snapshot; open the app with ?sample.
 * - backup: a backup or research file the person picks, edited in this tab only
 *   (Phase 7): for printing the poster without logging in, and for
 *   `npm run poster`. Open the app with ?backup.
 */
export type DataSource = 'live' | 'sample' | 'backup'

export interface LoadedData {
  events: CalendarEvent[]
  trainings: Training[]
  errors: { source: 'events' | 'trainings'; index: number; message: string }[]
  /** Where the rows came from. Sample and backup rows are edited in this tab only; the URL keeps `?sample` or `?backup`. */
  source: DataSource
}

/**
 * Validates raw event and training rows and drops soft-deleted ones. Never throws.
 * Rows that fail validation are reported in `errors`, not returned.
 */
export function buildLoadedData(rawEvents: unknown, rawTrainings: unknown, source: DataSource): LoadedData {
  const events = parseEvents(rawEvents)
  const trainings = parseTrainings(rawTrainings)
  return {
    events: events.valid.filter((event) => !event.deleted_at),
    trainings: trainings.valid.filter((training) => !training.deleted_at),
    errors: [
      ...events.errors.map((error) => ({ source: 'events' as const, ...error })),
      ...trainings.errors.map((error) => ({ source: 'trainings' as const, ...error })),
    ],
    source,
  }
}

/** `?sample` in the page URL selects the sample data, `?backup` a file; anything else is live. */
export function dataSourceFromSearch(search: string): DataSource {
  const params = new URLSearchParams(search)
  if (params.has('sample')) return 'sample'
  return params.has('backup') ? 'backup' : 'live'
}

/** The sample data, through the zod parsers. */
export function loadSampleData(): LoadedData {
  return buildLoadedData(sampleEventRows, sampleTrainingRows, 'sample')
}
