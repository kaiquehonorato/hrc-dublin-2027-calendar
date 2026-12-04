import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SiteQr } from './SiteQr'

describe('SiteQr', () => {
  it('leaves the 4-module white quiet zone the QR standard asks for on every side (Phase 8 fix)', () => {
    render(<SiteQr url="https://hrc-dublin-2027.example.com/" />)
    const svg = screen.getByRole('img', { name: 'QR code for https://hrc-dublin-2027.example.com/' })
    const size = Number(svg.getAttribute('viewBox')?.split(' ')[2])
    const runs = [...(svg.querySelector('path')?.getAttribute('d') ?? '').matchAll(/M(\d+) (\d+)h(\d+)/g)].map(
      ([, x, y, width]) => [Number(x), Number(y), Number(width)] as const,
    )
    expect(runs.length).toBeGreaterThan(0)
    expect(Math.min(...runs.map(([x]) => x))).toBe(4)
    expect(Math.min(...runs.map(([, y]) => y))).toBe(4)
    expect(Math.max(...runs.map(([x, , width]) => x + width))).toBe(size - 4)
    expect(Math.max(...runs.map(([, y]) => y + 1))).toBe(size - 4)
  })
})
