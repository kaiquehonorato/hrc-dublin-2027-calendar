import { useDraggable } from '@dnd-kit/core'
import { IMPACT_LABEL } from '../domain/labels'
import { trainingDescription } from '../domain/poster'
import type { ClashLevel } from '../domain/training'
import type { Training } from '../domain/types'
import type { DragData } from './dragDrop'

interface TrainingChipProps {
  training: Training
  clash: ClashLevel | undefined
  /** Visible text, e.g. "10:00 Sample: Allergen refresher". */
  label: string
  onOpen: (id: string) => void
}

/**
 * One training session: a button that opens the training drawer and can be dragged
 * to another day (or, in the planner, another department). Clashing sessions are
 * orange with a "!". The full description is the button's name.
 */
export function TrainingChip({ training, clash, label, onOpen }: TrainingChipProps) {
  const data: DragData = { kind: 'training', trainingId: training.id }
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `training:${training.id}`, data })

  let description = trainingDescription(training)
  if (clash) description += `, clash: ${IMPACT_LABEL[clash]} day`
  if (training.status === 'done' || training.status === 'cancelled') description += `, ${training.status}`

  const cancelled = training.status === 'cancelled'
  const visible = clash ? `! ${label}` : label

  return (
    <button
      ref={setNodeRef}
      {...listeners}
      type="button"
      title={description}
      onClick={() => onOpen(training.id)}
      className={`block w-full min-w-0 cursor-grab truncate rounded-sm px-1 text-left text-xs print:whitespace-normal print:px-0.5 focus-visible:outline-2 focus-visible:outline-gold ${clash ? 'bg-alert text-on-accent' : 'bg-training text-ink'} ${cancelled ? 'line-through opacity-60' : ''} ${isDragging ? 'opacity-50' : ''}`}
    >
      <span aria-hidden="true">{visible}</span>
      <span className="sr-only">{description}</span>
    </button>
  )
}
