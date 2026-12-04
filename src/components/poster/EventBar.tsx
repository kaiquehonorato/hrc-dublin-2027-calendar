import { useDraggable } from '@dnd-kit/core'
import { eventDescription, eventLabel, laneRow, type Bar } from '../../domain/poster'
import type { DragData } from '../dragDrop'
import { IMPACT_FILL } from './impactStyles'

interface EventBarProps {
  bar: Bar
  /** 0-based month of the row, to keep the drag id unique. */
  month: number
  onOpenEvent: (id: string) => void
}

/**
 * One event bar as a list item, placed on the month grid. An event split into
 * several bars is described to screen readers once, on its first bar; the
 * other bars are hidden from them.
 *
 * The label may run on past the event's own days (labelEndColumn). The gold fill
 * still covers only those days; the label copy under it runs on into free cells.
 */
export function EventBar({ bar, month, onOpenEvent }: EventBarProps) {
  const { event, startColumn, endColumn, labelEndColumn, lane, continuesBefore, continuesAfter, isFirstSegment } = bar
  // No fromIso: the grabbed day comes from the pointer (CalendarDnd), since a bar spans several days.
  const data: DragData = { kind: 'event', eventId: event.id }
  const { setNodeRef, listeners } = useDraggable({ id: `bar:${event.id}:${month}:${startColumn}`, data })
  const description = eventDescription(event)
  const label = eventLabel(event)
  const isPlaceholder = event.status === 'placeholder'
  const runsOn = labelEndColumn > endColumn
  const fillWidth = ((endColumn - startColumn + 1) / (labelEndColumn - startColumn + 1)) * 100

  // A bar that continues into another month or another piece has a square edge on that side.
  const edges = `${continuesBefore ? '' : 'rounded-l-sm'} ${continuesAfter ? '' : 'rounded-r-sm'}`
  const look = isPlaceholder
    ? 'border border-dotted border-gold'
    : `${IMPACT_FILL[event.impact]} border ${event.status === 'tbc' ? 'border-dashed border-current' : 'border-transparent'}`
  const text = 'font-display text-poster-chip leading-none whitespace-nowrap'

  return (
    <li
      aria-hidden={isFirstSegment ? undefined : true}
      className="pointer-events-auto relative min-w-0"
      style={{ gridColumn: `${startColumn + 1} / ${labelEndColumn + 2}`, gridRow: laneRow(lane) }}
    >
      {/* 1. Run-on copy, under the fill (real events only). Bone text reads on the dark cells. */}
      {runsOn && !isPlaceholder && (
        <span
          aria-hidden="true"
          data-label={label}
          className={`poster-runon absolute inset-0 flex items-center border border-transparent px-poster-gap text-bone ${text}`}
        />
      )}
      {/* 2. The fill: own days only. Its label is clipped at the fill edge when it runs on, truncated otherwise. */}
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 flex items-center overflow-hidden px-poster-gap ${edges} ${look}`}
        style={{ width: `${fillWidth}%` }}
      >
        {!isPlaceholder && <span className={`${text} ${runsOn ? '' : 'min-w-0 flex-1 truncate'}`}>{label}</span>}
      </div>
      {/* 3. Placeholder label: one copy over the whole range, on top of the dotted box. */}
      {isPlaceholder && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex items-center px-poster-gap italic text-gold-soft ${text}`}
        >
          {/* text-overflow needs a block box, so the ellipsis sits on an inner span. */}
          <span className="min-w-0 flex-1 truncate">{label}</span>
        </span>
      )}
      {/* 4. On top: the button that opens the drawer and starts a drag. It carries the tooltip and the screen-reader text. */}
      <button
        ref={setNodeRef}
        {...listeners}
        type="button"
        tabIndex={isFirstSegment ? undefined : -1}
        title={description}
        onClick={() => onOpenEvent(event.id)}
        className="absolute inset-0 cursor-grab rounded-sm focus-visible:outline-2 focus-visible:outline-gold"
      >
        {isFirstSegment && <span className="sr-only">{description}</span>}
      </button>
    </li>
  )
}
