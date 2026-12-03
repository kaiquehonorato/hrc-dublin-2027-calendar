import { describe, expect, it } from 'vitest'
import { IMPACT_RANK, compareImpactDesc, maxImpact } from './impact'

describe('IMPACT_RANK', () => {
  it('orders low < medium < high < peak', () => {
    expect(IMPACT_RANK.low).toBe(1)
    expect(IMPACT_RANK.medium).toBe(2)
    expect(IMPACT_RANK.high).toBe(3)
    expect(IMPACT_RANK.peak).toBe(4)
  })
})

describe('maxImpact', () => {
  it('returns undefined for an empty list', () => {
    expect(maxImpact([])).toBeUndefined()
  })

  it('returns the highest impact regardless of order', () => {
    expect(maxImpact(['low', 'peak', 'high'])).toBe('peak')
    expect(maxImpact(['medium', 'low'])).toBe('medium')
  })
})

describe('compareImpactDesc', () => {
  it('sorts the highest impact first', () => {
    const sorted = (['low', 'peak', 'medium', 'high'] as const).slice().sort(compareImpactDesc)
    expect(sorted).toEqual(['peak', 'high', 'medium', 'low'])
  })
})
