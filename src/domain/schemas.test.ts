import { describe, expect, it } from 'vitest'
import { EventSchema, TrainingSchema, parseEvents, parseTrainings } from './schemas'

const EVENT_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const TRAINING_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
const SOURCE = 'https://www.example-venue.ie/gigs/2027'

function baseEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: EVENT_ID,
    title: 'Stadium concert',
    start_date: '2027-06-12',
    end_date: '2027-06-12',
    category: 'concert',
    venue: '3Arena',
    impact: 'high',
    status: 'confirmed',
    source_url: SOURCE,
    ...overrides,
  }
}

function baseTraining(overrides: Record<string, unknown> = {}) {
  return {
    id: TRAINING_ID,
    title: 'Allergen refresher',
    department: 'FOH',
    trainer: 'Aoife Byrne',
    date: '2027-03-08',
    start_time: '10:00',
    end_time: '11:30',
    status: 'planned',
    ...overrides,
  }
}

describe('EventSchema', () => {
  it('accepts a valid confirmed event', () => {
    const result = EventSchema.safeParse(baseEvent())
    expect(result.success).toBe(true)
  })

  it('rejects an end date before the start date', () => {
    const result = EventSchema.safeParse(baseEvent({ start_date: '2027-06-14', end_date: '2027-06-12' }))
    expect(result.success).toBe(false)
  })

  it('rejects a date outside 2027', () => {
    const result = EventSchema.safeParse(baseEvent({ start_date: '2026-12-31', end_date: '2026-12-31' }))
    expect(result.success).toBe(false)
  })

  it('rejects a date that does not exist', () => {
    const result = EventSchema.safeParse(baseEvent({ start_date: '2027-02-30', end_date: '2027-02-30' }))
    expect(result.success).toBe(false)
  })

  it('rejects a confirmed concert without a source_url', () => {
    const result = EventSchema.safeParse(baseEvent({ source_url: undefined }))
    expect(result.success).toBe(false)
  })

  it('accepts a confirmed holiday without a source_url', () => {
    const result = EventSchema.safeParse(
      baseEvent({ category: 'holiday', title: 'St Patrick’s Day', source_url: undefined }),
    )
    expect(result.success).toBe(true)
  })

  it('accepts a TBC event without a source', () => {
    const result = EventSchema.safeParse(baseEvent({ status: 'tbc', source_url: undefined }))
    expect(result.success).toBe(true)
  })

  it('rejects an unknown impact value', () => {
    const result = EventSchema.safeParse(baseEvent({ impact: 'huge' }))
    expect(result.success).toBe(false)
  })
})

describe('TrainingSchema', () => {
  it('accepts a valid training and applies defaults', () => {
    const result = TrainingSchema.safeParse(baseTraining())
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.attendees).toEqual([])
      expect(result.data.mandatory).toBe(false)
    }
  })

  it('rejects an end time before the start time', () => {
    const result = TrainingSchema.safeParse(baseTraining({ start_time: '14:00', end_time: '13:00' }))
    expect(result.success).toBe(false)
  })

  it('rejects an unknown department', () => {
    const result = TrainingSchema.safeParse(baseTraining({ department: 'Kitchen' }))
    expect(result.success).toBe(false)
  })
})

describe('parseEvents', () => {
  it('returns valid rows and errors for mixed input without throwing', () => {
    const input = [baseEvent(), baseEvent({ impact: 'huge' }), { nonsense: true }]
    const result = parseEvents(input)
    expect(result.valid).toHaveLength(1)
    expect(result.errors).toHaveLength(2)
    expect(result.errors.map((error) => error.index)).toEqual([1, 2])
    expect(result.errors[0]?.message).toContain('impact')
  })

  it('rejects non-array input with an error and does not throw', () => {
    expect(() => parseEvents({ not: 'an array' })).not.toThrow()
    const result = parseEvents({ not: 'an array' })
    expect(result.valid).toEqual([])
    expect(result.errors).toEqual([{ index: -1, message: 'Expected an array of rows' }])
  })
})

describe('parseTrainings', () => {
  it('reports an error for non-array input and does not throw', () => {
    expect(() => parseTrainings('not a list')).not.toThrow()
    const result = parseTrainings('not a list')
    expect(result.valid).toEqual([])
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]?.index).toBe(-1)
  })

  it('keeps valid trainings and reports bad ones', () => {
    const result = parseTrainings([baseTraining(), baseTraining({ start_time: '25:00' })])
    expect(result.valid).toHaveLength(1)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]?.message).toContain('start_time')
  })
})
