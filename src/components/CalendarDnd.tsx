import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useRef, useState, type ReactNode } from 'react'
import { eventLabel } from '../domain/poster'
import type { CalendarEvent } from '../domain/types'
import { SILENT_ANNOUNCEMENTS, dayAtPoint, pointOf, type DragData, type DropData } from './dragDrop'
import { IMPACT_FILL } from './poster/impactStyles'

interface CalendarDndProps {
  /** Live events, to find the dragged one. */
  events: CalendarEvent[]
  /** `fromIso` is the day the user grabbed (undefined if unknown); `toIso` the day it was dropped on. */
  onMoveEvent: (event: CalendarEvent, fromIso: string | undefined, toIso: string) => void
  /** The "Future event" chip was dropped on a day. */
  onDropFuture: (iso: string) => void
  children: ReactNode
}

/**
 * Drag and drop for every view. Mouse drags start after 6 px, so a click still
 * opens the drawer; touch drags start after a 250 ms press, so a swipe still
 * scrolls. There is no keyboard drag: keyboard users change dates in the drawer.
 */
export function CalendarDnd({ events, onMoveEvent, onDropFuture, children }: CalendarDndProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  )
  const [active, setActive] = useState<DragData | null>(null)
  // The day under the pointer when the drag started (poster bars span several days).
  const grabbedIso = useRef<string | undefined>(undefined)

  const handleDragStart = ({ active: item, activatorEvent }: DragStartEvent) => {
    setActive((item.data.current as DragData | undefined) ?? null)
    const point = pointOf(activatorEvent)
    grabbedIso.current = point ? dayAtPoint(point) : undefined
  }

  const handleDragEnd = ({ active: item, over }: DragEndEvent) => {
    setActive(null)
    const data = item.data.current as DragData | undefined
    const drop = over?.data.current as DropData | undefined
    if (!data || !drop) return
    if (data.kind === 'future') {
      onDropFuture(drop.iso)
      return
    }
    const event = events.find((candidate) => candidate.id === data.eventId)
    if (event) onMoveEvent(event, data.fromIso ?? grabbedIso.current, drop.iso)
  }

  const dragged = active?.kind === 'event' ? events.find((event) => event.id === active.eventId) : undefined

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      accessibility={{ announcements: SILENT_ANNOUNCEMENTS }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActive(null)}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {dragged && (
          <div className={`w-max max-w-64 truncate rounded-sm px-1 text-xs ${IMPACT_FILL[dragged.impact]}`}>
            {eventLabel(dragged)}
          </div>
        )}
        {active?.kind === 'future' && (
          <div className="w-max rounded-sm border border-dotted border-gold bg-ink px-1 text-xs italic text-gold-soft">
            Future event
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
