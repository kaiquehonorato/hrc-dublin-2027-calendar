import { eventDescription, eventLabel, laneRow, type Bar } from '../../domain/poster'
import { IMPACT_FILL } from './impactStyles'

interface EventBarProps {
  bar: Bar
}

/**
 * One event bar as a list item, placed on the month grid. An event split into
 * several bars is described to screen readers once, on its first bar; the
 * other bars are hidden from them.
 */
export function EventBar({ bar }: EventBarProps) {
  const { event, startColumn, endColumn, lane, continuesBefore, continuesAfter, isFirstSegment } = bar
  const description = eventDescription(event)

  // A bar that continues into another month or another piece has a square edge on that side.
  const edges = `${continuesBefore ? '' : 'rounded-l-sm'} ${continuesAfter ? '' : 'rounded-r-sm'}`
  const look =
    event.status === 'placeholder'
      ? 'border border-dotted border-gold italic text-gold-soft'
      : `${IMPACT_FILL[event.impact]} ${event.status === 'tbc' ? 'border border-dashed border-current' : ''}`

  return (
    <li
      aria-hidden={isFirstSegment ? undefined : true}
      className="pointer-events-auto min-w-0"
      style={{ gridColumn: `${startColumn + 1} / ${endColumn + 2}`, gridRow: laneRow(lane) }}
    >
      <div
        className={`flex h-full w-full min-w-0 items-center px-poster-gap text-poster-chip leading-none ${edges} ${look}`}
      >
        {/* The tooltip sits on the hidden visual label, so screen readers don't hear it twice. */}
        <span aria-hidden="true" title={description} className="min-w-0 flex-1 truncate">
          {eventLabel(event)}
        </span>
        {isFirstSegment && <span className="sr-only">{description}</span>}
      </div>
    </li>
  )
}
