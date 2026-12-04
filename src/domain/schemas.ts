import { z } from 'zod'

/*
 * Zod schemas are the source of truth for the domain. Types are inferred
 * from them in types.ts. Every JSON file and every Supabase row goes through
 * these schemas; bad rows are reported, never thrown.
 */

export const IMPACTS = ['low', 'medium', 'high', 'peak'] as const
export const EVENT_STATUSES = ['confirmed', 'tbc', 'placeholder'] as const
export const EVENT_CATEGORIES = [
  'concert',
  'sport',
  'festival',
  'holiday',
  'conference',
  'cruise',
  'tourism_peak',
  'hrc_promo',
  'private_event',
] as const
/** Categories that may be confirmed without a source URL: our own promos and private bookings. */
export const CATEGORIES_WITHOUT_SOURCE = ['hrc_promo', 'private_event'] as const
export const DEPARTMENTS = ['FOH', 'BOH', 'Bar', 'Rock Shop', 'Management', 'All'] as const
export const TRAINING_STATUSES = ['planned', 'confirmed', 'done', 'cancelled'] as const

export const ImpactSchema = z.enum(IMPACTS)
export const EventStatusSchema = z.enum(EVENT_STATUSES)
export const EventCategorySchema = z.enum(EVENT_CATEGORIES)
export const DepartmentSchema = z.enum(DEPARTMENTS)
export const TrainingStatusSchema = z.enum(TRAINING_STATUSES)

const YEAR = 2027

function isRealCalendarDate(value: string): boolean {
  // Date.UTC rather than a T00:00:00Z string: same UTC check, no string-built Date.
  const [year = NaN, month = NaN, day = NaN] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** ISO calendar date (YYYY-MM-DD) inside 2027. */
export const IsoDateIn2027Schema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be a date in YYYY-MM-DD format')
  .refine(isRealCalendarDate, 'Not a real calendar date')
  .refine((value) => value.startsWith(`${YEAR}-`), `Must be within ${YEAR}`)

/** 24-hour time, HH:mm. */
export const TimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Must be a time in HH:mm format')

const IsoTimestampSchema = z.iso.datetime({ offset: true })

/*
 * An http(s) link. The URL parser also accepts "http:example.com", which the
 * database refuses (source_url must start with http:// or https://), so the
 * text is checked too (R6).
 */
const SourceUrlSchema = z
  .url({ protocol: /^https?$/, abort: true })
  .refine((value) => /^https?:\/\//i.test(value), 'Must start with http:// or https://')

/** The longest name a save is stamped with: "Who's here?" and the database's created_by and updated_by checks. */
export const NAME_MAX = 40

/** Who created a row. The database needs 1 to NAME_MAX characters (R6: a longer one used to fail a whole import). */
const CreatedBySchema = z.string().trim().min(1).max(NAME_MAX)

/** The largest whole number the database stores (a Postgres integer). */
export const INT_MAX = 2_147_483_647

/** Required free text: surrounding whitespace is trimmed, and blank is rejected. */
const RequiredTextSchema = z.string().trim().min(1, 'Required')

/**
 * Longest short_title. A one-day bar on the poster fits about 6 characters,
 * so short titles keep short events readable; the full title stays in the
 * tooltip and the screen-reader text.
 */
export const SHORT_TITLE_MAX = 12

export const EventSchema = z
  .object({
    id: z.uuid(),
    title: RequiredTextSchema.max(120),
    short_title: RequiredTextSchema.max(SHORT_TITLE_MAX).optional(),
    start_date: IsoDateIn2027Schema,
    end_date: IsoDateIn2027Schema,
    category: EventCategorySchema,
    venue: z.string().optional(),
    impact: ImpactSchema,
    status: EventStatusSchema,
    expected_attendance: z.int().min(0).max(INT_MAX).optional(),
    source_url: SourceUrlSchema.optional(),
    notes: z.string().optional(),
    created_by: CreatedBySchema.optional(),
    updated_by: z.string().optional(),
    updated_at: IsoTimestampSchema.optional(),
    deleted_at: IsoTimestampSchema.nullable().optional(),
  })
  .superRefine((event, ctx) => {
    if (event.end_date < event.start_date) {
      ctx.addIssue({
        code: 'custom',
        path: ['end_date'],
        message: 'end_date must be on or after start_date',
      })
    }
    const needsSource = !(CATEGORIES_WITHOUT_SOURCE as readonly string[]).includes(event.category)
    if (event.status === 'confirmed' && needsSource && !event.source_url) {
      ctx.addIssue({
        code: 'custom',
        path: ['source_url'],
        message: `Confirmed ${event.category} events need a source_url`,
      })
    }
  })

export const TrainingSchema = z
  .object({
    id: z.uuid(),
    title: RequiredTextSchema.max(120),
    department: DepartmentSchema,
    trainer: RequiredTextSchema,
    date: IsoDateIn2027Schema,
    start_time: TimeSchema,
    end_time: TimeSchema,
    location: z.string().optional(),
    capacity: z.int().positive().max(INT_MAX).optional(),
    attendees: z.array(z.string()).default([]),
    mandatory: z.boolean().default(false),
    status: TrainingStatusSchema,
    notes: z.string().optional(),
    created_by: CreatedBySchema.optional(),
    updated_by: z.string().optional(),
    updated_at: IsoTimestampSchema.optional(),
    deleted_at: IsoTimestampSchema.nullable().optional(),
  })
  .superRefine((training, ctx) => {
    // HH:mm strings of fixed width compare correctly as text.
    if (training.end_time <= training.start_time) {
      ctx.addIssue({
        code: 'custom',
        path: ['end_time'],
        message: 'end_time must be after start_time',
      })
    }
  })

export interface ParseError {
  /** Row index in the input array. -1 means the whole input was rejected. */
  index: number
  message: string
}

export interface ParseResult<T> {
  valid: T[]
  errors: ParseError[]
}

function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const field = issue.path.map(String).join('.')
      return field ? `${field}: ${issue.message}` : issue.message
    })
    .join('; ')
}

/**
 * Database rows use null for an empty column; the domain uses a missing key.
 * Dropping null fields lets Supabase rows and JSON rows share one schema.
 */
function dropNullFields(row: unknown): unknown {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) {
    return row
  }
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null))
}

function parseRows<T extends { id: string }>(input: unknown, schema: z.ZodType<T>): ParseResult<T> {
  if (!Array.isArray(input)) {
    return { valid: [], errors: [{ index: -1, message: 'Expected an array of rows' }] }
  }
  const valid: T[] = []
  const errors: ParseError[] = []
  const firstIndexById = new Map<string, number>()
  input.forEach((row: unknown, index: number) => {
    try {
      const result = schema.safeParse(dropNullFields(row))
      if (result.success) {
        const firstIndex = firstIndexById.get(result.data.id)
        if (firstIndex !== undefined) {
          errors.push({ index, message: `id: duplicate of row ${firstIndex}` })
          return
        }
        firstIndexById.set(result.data.id, index)
        valid.push(result.data)
      } else {
        errors.push({ index, message: describeIssues(result.error) })
      }
    } catch (caught) {
      errors.push({
        index,
        message: caught instanceof Error ? caught.message : 'Unknown parse failure',
      })
    }
  })
  return { valid, errors }
}

/** Validates an unknown value as a list of events. Never throws. */
export function parseEvents(input: unknown): ParseResult<z.infer<typeof EventSchema>> {
  return parseRows(input, EventSchema)
}

/** Validates an unknown value as a list of trainings. Never throws. */
export function parseTrainings(input: unknown): ParseResult<z.infer<typeof TrainingSchema>> {
  return parseRows(input, TrainingSchema)
}
