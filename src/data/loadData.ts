import liveEventRows from '../../data/events-2027.json'
import liveTrainingRows from '../../data/trainings-2027.json'
import sampleEventRows from '../../data/sample-events-2027.json'
import sampleTrainingRows from '../../data/sample-trainings-2027.json'
import { parseEvents, parseTrainings } from '../domain/schemas'
import type { CalendarEvent, Training } from '../domain/types'

/**
 * Where the poster's data comes from.
 * - live: the researched files data/events-2027.json and data/trainings-2027.json
 *   (Supabase replaces them in Phase 6).
 * - sample: the obviously fake files in data/sample-*.json. Used by the visual
 *   snapshot and for design previews; open the app with ?sample to see it.
 */
export type DataSource = 'live' | 'sample'

export interface LoadedData {
  events: CalendarEvent[]
  trainings: Training[]
  errors: { source: 'events' | 'trainings'; index: number; message: string }[]
  isSample: boolean
}

/**
 * Validates raw event and training rows and drops soft-deleted ones. Never throws.
 * Rows that fail validation are reported in `errors`, not returned.
 */
export function buildLoadedData(rawEvents: unknown, rawTrainings: unknown, isSample: boolean): LoadedData {
  const events = parseEvents(rawEvents)
  const trainings = parseTrainings(rawTrainings)
  return {
    events: events.valid.filter((event) => !event.deleted_at),
    trainings: trainings.valid.filter((training) => !training.deleted_at),
    errors: [
      ...events.errors.map((error) => ({ source: 'events' as const, ...error })),
      ...trainings.errors.map((error) => ({ source: 'trainings' as const, ...error })),
    ],
    isSample,
  }
}

/** `?sample` in the page URL selects the sample data; anything else is live. */
export function dataSourceFromSearch(search: string): DataSource {
  return new URLSearchParams(search).has('sample') ? 'sample' : 'live'
}

/** Loads one data source through the zod parsers. */
export function loadData(source: DataSource): LoadedData {
  return source === 'sample'
    ? buildLoadedData(sampleEventRows, sampleTrainingRows, true)
    : buildLoadedData(liveEventRows, liveTrainingRows, false)
}
