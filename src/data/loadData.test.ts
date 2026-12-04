import { describe, expect, it } from 'vitest'
import liveEventRows from '../../data/events-2027.json'
import liveTrainingRows from '../../data/trainings-2027.json'
import { buildLoadedData, dataSourceFromSearch, loadSampleData } from './loadData'

const EVENT = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Stadium match',
  start_date: '2027-03-20',
  end_date: '2027-03-20',
  category: 'sport',
  impact: 'high',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}

const TRAINING = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  title: 'Sample: Fire safety',
  department: 'BOH',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '14:00',
  end_time: '15:30',
  status: 'planned',
}

describe('loadData: sample', () => {
  const data = loadSampleData()

  it('loads the sample files with zero errors', () => {
    expect(data.errors).toEqual([])
    expect(data.source).toBe('sample')
    expect(data.events.length).toBeGreaterThan(0)
    expect(data.trainings.length).toBeGreaterThan(0)
  })

  it('gives every sample event a title starting with "Sample: "', () => {
    for (const event of data.events) {
      expect(event.title.startsWith('Sample: ')).toBe(true)
    }
  })
})

describe('the research files (imported into Supabase, Phase 6)', () => {
  const data = buildLoadedData(liveEventRows, liveTrainingRows, 'live')

  it('load with zero errors and are marked as not sample', () => {
    expect(data.errors).toEqual([])
    expect(data.source).toBe('live')
  })

  it('contains no sample rows', () => {
    for (const event of data.events) {
      expect(event.title.startsWith('Sample: ')).toBe(false)
      expect(event.source_url ?? '').not.toContain('example.com')
    }
    for (const training of data.trainings) {
      expect(training.title.startsWith('Sample: ')).toBe(false)
    }
  })
})

describe('dataSourceFromSearch', () => {
  it('selects sample data only when ?sample is in the URL', () => {
    expect(dataSourceFromSearch('')).toBe('live')
    expect(dataSourceFromSearch('?foo=1')).toBe('live')
    expect(dataSourceFromSearch('?sample')).toBe('sample')
    expect(dataSourceFromSearch('?sample=1&foo=2')).toBe('sample')
  })

  it('selects a backup file with ?backup (Phase 7)', () => {
    expect(dataSourceFromSearch('?backup')).toBe('backup')
    expect(dataSourceFromSearch('?backup&view=year')).toBe('backup')
  })
})

describe('buildLoadedData', () => {
  it('drops a soft-deleted row without reporting an error', () => {
    const data = buildLoadedData(
      [EVENT, { ...EVENT, id: '3f2504e0-4f89-41d3-9a0c-0305e82c3302', deleted_at: '2027-02-01T10:00:00Z' }],
      [TRAINING],
      'live',
    )
    expect(data.events.map((event) => event.id)).toEqual([EVENT.id])
    expect(data.errors).toEqual([])
    expect(data.source).toBe('live')
  })

  it('drops a soft-deleted training', () => {
    const data = buildLoadedData(
      [],
      [{ ...TRAINING, deleted_at: '2027-02-01T10:00:00Z' }],
      'live',
    )
    expect(data.trainings).toEqual([])
    expect(data.errors).toEqual([])
  })

  it('reports a bad row with its source and index, and keeps the good rows', () => {
    const data = buildLoadedData([EVENT, { ...EVENT, id: 'not-a-uuid' }], [], 'live')
    expect(data.events).toHaveLength(1)
    expect(data.errors).toHaveLength(1)
    expect(data.errors[0]).toMatchObject({ source: 'events', index: 1 })
  })
})
