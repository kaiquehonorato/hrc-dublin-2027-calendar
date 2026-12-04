import type { Announcements } from '@dnd-kit/core'

/*
 * Shared drag-and-drop types and helpers. Every draggable puts a DragData in
 * useDraggable's `data`; every drop target puts a DropData in useDroppable's `data`.
 */

/** What is being dragged. `fromIso` is the day the chip stands for (Month and Week views); poster bars leave it out. */
export type DragData = { kind: 'event'; eventId: string; fromIso?: string } | { kind: 'future' }

/** A day you can drop on. */
export interface DropData {
  iso: string
}

/** Drop target id of a day. Only one view is on screen, so it is unique. */
export function dayDropId(iso: string): string {
  return `day:${iso}`
}

/** The pointer position of a mouse or touch event. */
export function pointOf(event: Event | null): { x: number; y: number } | undefined {
  if (event === null) return undefined
  if ('touches' in event) {
    const touch = (event as TouchEvent).touches[0] ?? (event as TouchEvent).changedTouches[0]
    return touch ? { x: touch.clientX, y: touch.clientY } : undefined
  }
  if ('clientX' in event) {
    const mouse = event as MouseEvent
    return { x: mouse.clientX, y: mouse.clientY }
  }
  return undefined
}

/**
 * The date under a point: the `data-day` of the first element there that has one
 * (poster day cells, Month view cells, Week view columns). On the poster the bar
 * sits on top of the day cell, and elementsFromPoint returns both.
 */
export function dayAtPoint(point: { x: number; y: number }): string | undefined {
  for (const element of document.elementsFromPoint(point.x, point.y)) {
    if (element instanceof HTMLElement && element.dataset.day) return element.dataset.day
  }
  return undefined
}

/** dnd-kit's own announcements read out internal ids; the edit bar's status line says what happened instead. */
export const SILENT_ANNOUNCEMENTS: Announcements = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
}
