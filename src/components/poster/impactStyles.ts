import type { Impact } from '../../domain/types'

/*
 * Impact colours, as full class names so Tailwind generates them.
 * Text colours are the measured contrast pairs: don't swap them.
 */

/** Solid event bar: fill plus the text colour that reads on it. */
export const IMPACT_FILL: Record<Impact, string> = {
  low: 'bg-impact-low text-bone',
  medium: 'bg-impact-medium text-bone',
  high: 'bg-impact-high text-ink',
  peak: 'bg-impact-peak text-ink',
}

/** Heat strip along the top of a day cell, and the legend swatches. */
export const IMPACT_HEAT: Record<Impact, string> = {
  low: 'bg-impact-low',
  medium: 'bg-impact-medium',
  high: 'bg-impact-high',
  peak: 'bg-impact-peak',
}

/** Outline colour for a left-edge accent (the week view's event cards). */
export const IMPACT_BORDER: Record<Impact, string> = {
  low: 'border-impact-low',
  medium: 'border-impact-medium',
  high: 'border-impact-high',
  peak: 'border-impact-peak',
}
