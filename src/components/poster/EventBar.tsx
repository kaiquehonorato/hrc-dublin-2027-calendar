import { eventDescription, eventLabel, type Bar } from '../../domain/poster'
import { IMPACT_FILL } from './impactStyles'

interface EventBarProps {
  bar: Bar
}

/** One event bar as a list item, placed on the month grid. */
export function EventBar({ bar }: EventBarProps) {
  const { event, startColumn, endColumn, lane, continuesBefore, continuesAfter } = bar
  const description = eventDescription(event)

  // A bar that continues into another month has a square edge on that side.
  const edges = `${continuesBefore ? '' : 'rounded-l-sm'} ${continuesAfter ? '' : 'rounded-r-sm'}`
  const look =
    event.status === 'placeholder'
      ? 'border border-dotted border-gold italic text-gold-soft'
      : `${IMPACT_FILL[event.impact]} ${event.status === 'tbc' ? 'border border-dashed border-current' : ''}`

  return (
    <li
      className="pointer-events-auto min-w-0"
      style={{ gridColumn: `${startColumn + 1} / ${endColumn + 2}`, gridRow: lane + 2 }}
      title={description}
    >
      <div
        className={`flex h-full w-full min-w-0 items-center px-poster-gap text-poster-chip leading-none ${edges} ${look}`}
      >
        <span aria-hidden="true" className="truncate">
          {eventLabel(event)}
        </span>
        <span className="sr-only">{description}</span>
      </div>
    </li>
  )
}
