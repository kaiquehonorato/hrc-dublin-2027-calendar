import { useDraggable } from '@dnd-kit/core'
import { eventDescription } from '../domain/poster'
import type { CalendarEvent } from '../domain/types'
import type { DragData } from './dragDrop'
import { IMPACT_FILL } from './poster/impactStyles'

interface EventChipProps {
  event: CalendarEvent
  label: string
  /** The day cell the chip sits in: the grabbed day when it is dragged. */
  dayIso: string
  onOpen: (id: string) => void
}

/**
 * One event in a month cell: a button that opens the drawer and can be dragged to
 * another day. The visible label is hidden from screen readers; the full
 * description is the button's name.
 */
export function EventChip({ event, label, dayIso, onOpen }: EventChipProps) {
  const description = eventDescription(event)
  const data: DragData = { kind: 'event', eventId: event.id, fromIso: dayIso }
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `chip:${event.id}:${dayIso}`, data })
  const look =
    event.status === 'placeholder'
      ? 'border border-dotted border-gold italic text-gold-soft'
      : `${IMPACT_FILL[event.impact]} ${event.status === 'tbc' ? 'border border-dashed border-current' : ''}`

  return (
    <li className="min-w-0">
      <button
        ref={setNodeRef}
        {...listeners}
        type="button"
        title={description}
        onClick={() => onOpen(event.id)}
        className={`block w-full cursor-grab truncate rounded-sm px-1 text-left text-xs print:whitespace-normal focus-visible:outline-2 focus-visible:outline-gold ${look} ${isDragging ? 'opacity-50' : ''}`}
      >
        <span aria-hidden="true">{label}</span>
        <span className="sr-only">{description}</span>
      </button>
    </li>
  )
}
