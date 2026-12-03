import eventRows from '../../data/sample-events-2027.json'
import trainingRows from '../../data/sample-trainings-2027.json'
import { parseEvents, parseTrainings } from '../domain/schemas'
import type { CalendarEvent, Training } from '../domain/types'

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

/** The sample data shipped in data/, loaded through the zod parsers. */
export function loadSampleData(): LoadedData {
  return buildLoadedData(eventRows, trainingRows, true)
}
