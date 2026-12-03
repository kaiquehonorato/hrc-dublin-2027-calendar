import type { Impact } from './types'

/** Higher rank means more impact on sales. */
export const IMPACT_RANK: Record<Impact, number> = {
  low: 1,
  medium: 2,
  high: 3,
  peak: 4,
}

/** The highest impact in the list, or undefined for an empty list. */
export function maxImpact(impacts: readonly Impact[]): Impact | undefined {
  let best: Impact | undefined
  for (const impact of impacts) {
    if (best === undefined || IMPACT_RANK[impact] > IMPACT_RANK[best]) {
      best = impact
    }
  }
  return best
}

/** Sort comparator: the highest impact comes first. */
export function compareImpactDesc(a: Impact, b: Impact): number {
  return IMPACT_RANK[b] - IMPACT_RANK[a]
}
