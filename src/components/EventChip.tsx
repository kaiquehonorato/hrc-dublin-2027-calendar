import { eventDescription } from '../domain/poster'
import type { CalendarEvent } from '../domain/types'
import { IMPACT_FILL } from './poster/impactStyles'

interface EventChipProps {
  event: CalendarEvent
  label: string
}

/** One event in a month cell. The visible label is hidden from screen readers; the full description is read instead. */
export function EventChip({ event, label }: EventChipProps) {
  const description = eventDescription(event)
  const look =
    event.status === 'placeholder'
      ? 'border border-dotted border-gold italic text-gold-soft'
      : `${IMPACT_FILL[event.impact]} ${event.status === 'tbc' ? 'border border-dashed border-current' : ''}`

  return (
    <li className={`truncate rounded-sm px-1 text-xs ${look}`}>
      <span aria-hidden="true" title={description}>
        {label}
      </span>
      <span className="sr-only">{description}</span>
    </li>
  )
}
