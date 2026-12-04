import { getISODay, parseISO } from 'date-fns'
import { addDaysIso, isInYear } from './calendar'
import { daysBetween } from './eventEdits'
import { IMPACT_RANK } from './impact'
import { dayImpact } from './poster'
import { DEPARTMENTS } from './schemas'
import type { CalendarEvent, Department, Impact, Training } from './types'

/*
 * Training clashes, quiet-day suggestions and hours. Pure: callers pass live rows
 * (no soft-deleted ones) and every event, whatever the filters, so a filter never
 * hides a clash.
 */

/** The busy levels that make a training clash. */
export type ClashLevel = Extract<Impact, 'high' | 'peak'>

/** Planned and confirmed sessions still take staff off the floor; done and cancelled ones don't. */
export function isActiveTraining(training: Training): boolean {
  return training.status === 'planned' || training.status === 'confirmed'
}

/**
 * The day's busy level when it is High or Peak, else undefined. Our own events
 * count (a private party keeps staff busy too); placeholders don't, as in dayImpact.
 */
export function clashOnDay(events: readonly CalendarEvent[], iso: string): ClashLevel | undefined {
  const impact = dayImpact(events, iso)
  return impact === 'high' || impact === 'peak' ? impact : undefined
}

/** The clash for one session: undefined when it is done or cancelled, or its day is not High or Peak. */
export function trainingClash(events: readonly CalendarEvent[], training: Training): ClashLevel | undefined {
  return isActiveTraining(training) ? clashOnDay(events, training.date) : undefined
}

/** The clash of every clashing session, by id. Views look sessions up here. */
export function trainingClashes(events: readonly CalendarEvent[], trainings: readonly Training[]): Map<string, ClashLevel> {
  const clashes = new Map<string, ClashLevel>()
  for (const training of trainings) {
    const clash = trainingClash(events, training)
    if (clash) clashes.set(training.id, clash)
  }
  return clashes
}

/** Days either side of the chosen day that suggestQuietDays looks at. */
export const QUIET_DAY_WINDOW = 7

export interface QuietDay {
  date: string
  /** The day's busy level: undefined, low or medium. */
  impact: Impact | undefined
  /** Planned or confirmed sessions already on that day. */
  sessions: number
}

/**
 * Up to `count` days near `near` (within QUIET_DAY_WINDOW days, inside 2027, not
 * `near` itself) that are not High or Peak. Best first: quieter, then Monday to
 * Thursday before Friday to Sunday, then fewer sessions already booked, then
 * closer to `near`, then earlier.
 */
export function suggestQuietDays(
  events: readonly CalendarEvent[],
  trainings: readonly Training[],
  near: string,
  count = 3,
): QuietDay[] {
  const candidates: (QuietDay & { distance: number; weekend: number; rank: number })[] = []
  for (let offset = -QUIET_DAY_WINDOW; offset <= QUIET_DAY_WINDOW; offset++) {
    const date = addDaysIso(near, offset)
    if (offset === 0 || !isInYear(date) || clashOnDay(events, date)) continue
    const impact = dayImpact(events, date)
    candidates.push({
      date,
      impact,
      sessions: trainings.filter((training) => training.date === date && isActiveTraining(training)).length,
      distance: Math.abs(daysBetween(near, date)),
      weekend: getISODay(parseISO(date)) >= 5 ? 1 : 0,
      rank: impact ? IMPACT_RANK[impact] : 0,
    })
  }
  candidates.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.weekend - b.weekend ||
      a.sessions - b.sessions ||
      a.distance - b.distance ||
      a.date.localeCompare(b.date),
  )
  return candidates.slice(0, count).map(({ date, impact, sessions }) => ({ date, impact, sessions }))
}

/** Length of a session in hours, e.g. 1.5 for 10:00 to 11:30. */
export function trainingHours(training: Training): number {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
  return (minutes(training.end_time) - minutes(training.start_time)) / 60
}

export interface DepartmentHours {
  department: Department
  sessions: number
  hours: number
}

/** Sessions and hours per department, in DEPARTMENTS order, every department listed. Cancelled sessions don't count. */
export function departmentHours(trainings: readonly Training[]): DepartmentHours[] {
  return DEPARTMENTS.map((department) => {
    const counted = trainings.filter((training) => training.department === department && training.status !== 'cancelled')
    return {
      department,
      sessions: counted.length,
      hours: counted.reduce((sum, training) => sum + trainingHours(training), 0),
    }
  })
}

/** The sessions in `clashes` (from trainingClashes), by date then start time. */
export function clashingTrainings(trainings: readonly Training[], clashes: ReadonlyMap<string, ClashLevel>): Training[] {
  return trainings
    .filter((training) => clashes.has(training.id))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time))
}
