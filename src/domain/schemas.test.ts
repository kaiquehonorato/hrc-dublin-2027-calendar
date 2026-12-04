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

/** Field paths of every issue, e.g. ['source_url']; empty when the parse succeeded. */
function issuePaths(result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) {
  return result.error?.issues.map((issue) => issue.path.map(String).join('.')) ?? []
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
    expect(issuePaths(result)).toEqual(['end_date'])
  })

  it('rejects a date outside 2027', () => {
    const result = EventSchema.safeParse(baseEvent({ start_date: '2026-12-31', end_date: '2027-01-01' }))
    expect(issuePaths(result)).toEqual(['start_date'])
  })

  it('rejects a date in 2028', () => {
    const result = EventSchema.safeParse(baseEvent({ start_date: '2027-12-31', end_date: '2028-01-01' }))
    expect(issuePaths(result)).toEqual(['end_date'])
  })

  it('accepts the first and last days of 2027', () => {
    const result = EventSchema.safeParse(baseEvent({ start_date: '2027-01-01', end_date: '2027-12-31' }))
    expect(result.success).toBe(true)
  })

  it('rejects a date that does not exist', () => {
    const result = EventSchema.safeParse(baseEvent({ start_date: '2027-02-30', end_date: '2027-03-01' }))
    expect(issuePaths(result)).toEqual(['start_date'])
  })

  it('rejects a confirmed concert without a source_url', () => {
    const result = EventSchema.safeParse(baseEvent({ source_url: undefined }))
    expect(issuePaths(result)).toEqual(['source_url'])
  })

  it('rejects a confirmed holiday without a source_url', () => {
    const result = EventSchema.safeParse(
      baseEvent({ category: 'holiday', title: 'St Patrick’s Day', source_url: undefined }),
    )
    expect(issuePaths(result)).toEqual(['source_url'])
  })

  it('accepts a confirmed HRC promo without a source_url', () => {
    const result = EventSchema.safeParse(
      baseEvent({ category: 'hrc_promo', title: 'Tribute night', source_url: undefined }),
    )
    expect(result.success).toBe(true)
  })

  it('accepts a confirmed private event without a source_url', () => {
    const result = EventSchema.safeParse(
      baseEvent({ category: 'private_event', title: 'Sample: Booking', source_url: undefined }),
    )
    expect(result.success).toBe(true)
  })

  it('says "Required" for a blank title', () => {
    expect(EventSchema.safeParse(baseEvent({ title: ' ' })).error?.issues[0]?.message).toBe('Required')
  })

  it('accepts a placeholder without a source', () => {
    const result = EventSchema.safeParse(baseEvent({ status: 'placeholder', source_url: undefined }))
    expect(result.success).toBe(true)
  })

  it('rejects a source_url that is not http or https', () => {
    const result = EventSchema.safeParse(baseEvent({ source_url: 'javascript:alert(1)' }))
    expect(issuePaths(result)).toEqual(['source_url'])
  })

  it('rejects a blank title and trims a padded one', () => {
    expect(issuePaths(EventSchema.safeParse(baseEvent({ title: '   ' })))).toEqual(['title'])
    const padded = EventSchema.safeParse(baseEvent({ title: '  Stadium concert  ' }))
    expect(padded.data?.title).toBe('Stadium concert')
  })

  it('accepts a short_title up to 12 characters and rejects longer or blank ones', () => {
    expect(EventSchema.safeParse(baseEvent({ short_title: 'IRE v FRA' })).data?.short_title).toBe('IRE v FRA')
    expect(EventSchema.safeParse(baseEvent({ short_title: '123456789012' })).success).toBe(true)
    expect(issuePaths(EventSchema.safeParse(baseEvent({ short_title: '1234567890123' })))).toEqual(['short_title'])
    expect(issuePaths(EventSchema.safeParse(baseEvent({ short_title: '  ' })))).toEqual(['short_title'])
  })

  it('keeps created_by', () => {
    const result = EventSchema.safeParse(baseEvent({ created_by: 'Aoife' }))
    expect(result.data?.created_by).toBe('Aoife')
  })

  it('accepts only what the database stores: created_by of 1 to 40 characters, a link with //, a 32-bit attendance (R6)', () => {
    expect(issuePaths(EventSchema.safeParse(baseEvent({ created_by: 'x'.repeat(41) })))).toEqual(['created_by'])
    expect(issuePaths(EventSchema.safeParse(baseEvent({ created_by: ' ' })))).toEqual(['created_by'])
    expect(EventSchema.safeParse(baseEvent({ created_by: 'x'.repeat(40) })).success).toBe(true)
    expect(issuePaths(EventSchema.safeParse(baseEvent({ source_url: 'http:example.com' })))).toEqual(['source_url'])
    expect(EventSchema.safeParse(baseEvent({ source_url: 'HTTPS://www.example.ie/' })).success).toBe(true)
    expect(issuePaths(EventSchema.safeParse(baseEvent({ expected_attendance: 2_147_483_648 })))).toEqual([
      'expected_attendance',
    ])
    expect(EventSchema.safeParse(baseEvent({ expected_attendance: 2_147_483_647 })).success).toBe(true)
  })

  it('accepts a TBC event without a source', () => {
    const result = EventSchema.safeParse(baseEvent({ status: 'tbc', source_url: undefined }))
    expect(result.success).toBe(true)
  })

  it('rejects an unknown impact value', () => {
    const result = EventSchema.safeParse(baseEvent({ impact: 'huge' }))
    expect(issuePaths(result)).toEqual(['impact'])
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
    expect(issuePaths(result)).toEqual(['end_time'])
  })

  it('rejects an end time equal to the start time', () => {
    const result = TrainingSchema.safeParse(baseTraining({ start_time: '10:00', end_time: '10:00' }))
    expect(issuePaths(result)).toEqual(['end_time'])
  })

  it('rejects a blank trainer', () => {
    const result = TrainingSchema.safeParse(baseTraining({ trainer: ' ' }))
    expect(issuePaths(result)).toEqual(['trainer'])
  })

  it('rejects a capacity or a created_by the database would refuse (R6)', () => {
    expect(issuePaths(TrainingSchema.safeParse(baseTraining({ capacity: 2_147_483_648 })))).toEqual(['capacity'])
    expect(issuePaths(TrainingSchema.safeParse(baseTraining({ created_by: 'x'.repeat(41) })))).toEqual(['created_by'])
  })

  it('rejects an unknown department', () => {
    const result = TrainingSchema.safeParse(baseTraining({ department: 'Kitchen' }))
    expect(issuePaths(result)).toEqual(['department'])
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

  it('treats null fields (database NULL) as missing', () => {
    const result = parseEvents([
      baseEvent({ venue: null, notes: null, expected_attendance: null, deleted_at: null }),
    ])
    expect(result.errors).toEqual([])
    expect(result.valid[0]?.venue).toBeUndefined()
  })

  it('reports a repeated id as an error and keeps the first row', () => {
    const result = parseEvents([baseEvent(), baseEvent({ title: 'Copy' }), baseEvent()])
    expect(result.valid).toHaveLength(1)
    expect(result.valid[0]?.title).toBe('Stadium concert')
    expect(result.errors).toEqual([
      { index: 1, message: 'id: duplicate of row 0' },
      { index: 2, message: 'id: duplicate of row 0' },
    ])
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
