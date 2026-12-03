import type { EventCategory, EventStatus, Impact } from './types'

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
