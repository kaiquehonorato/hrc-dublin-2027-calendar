import type { EventCategory, EventStatus, Impact, TrainingStatus } from './types'

/* Display names for the filter bar, the month chips and the week cards. */

export const CATEGORY_LABEL: Record<EventCategory, string> = {
  concert: 'Concert',
  sport: 'Sport',
  festival: 'Festival',
  holiday: 'Holiday',
  conference: 'Conference',
  cruise: 'Cruise',
  tourism_peak: 'Tourism peak',
  hrc_promo: 'HRC promo',
  private_event: 'Private event',
}

export const IMPACT_LABEL: Record<Impact, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  peak: 'Peak',
}

export const STATUS_LABEL: Record<EventStatus, string> = {
  confirmed: 'Confirmed',
  tbc: 'TBC',
  placeholder: 'Placeholder',
}

export const TRAINING_STATUS_LABEL: Record<TrainingStatus, string> = {
  planned: 'Planned',
  confirmed: 'Confirmed',
  done: 'Done',
  cancelled: 'Cancelled',
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/** Monday first, as the week views run. */
export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
