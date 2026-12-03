import type { z } from 'zod'
import type {
  DepartmentSchema,
  EventCategorySchema,
  EventSchema,
  EventStatusSchema,
  ImpactSchema,
  TrainingSchema,
  TrainingStatusSchema,
} from './schemas'

export type Impact = z.infer<typeof ImpactSchema>
export type EventStatus = z.infer<typeof EventStatusSchema>
export type EventCategory = z.infer<typeof EventCategorySchema>
export type Department = z.infer<typeof DepartmentSchema>
export type TrainingStatus = z.infer<typeof TrainingStatusSchema>
/** Named CalendarEvent so it never shadows the DOM `Event` type. */
export type CalendarEvent = z.infer<typeof EventSchema>
export type Training = z.infer<typeof TrainingSchema>
