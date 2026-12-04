import { encode } from 'uqr'
import { describe, expect, it } from 'vitest'
import { qrPath } from './qrPath'

describe('qrPath', () => {
  it('draws one rectangle per run of dark modules', () => {
    expect(
      qrPath([
        [true, true, false, true],
        [false, false, false, false],
        [false, true, true, true],
      ]),
    ).toBe('M0 0h2v1h-2zM3 0h1v1h-1zM1 2h3v1h-3z')
  })

  it('covers exactly the dark modules of a real code', () => {
    const { data } = encode('https://hrc-dublin.netlify.app/', { ecc: 'M', border: 2 })
    const dark = data.flat().filter(Boolean).length
    const covered = [...qrPath(data).matchAll(/h(\d+)v1/g)].reduce((sum, match) => sum + Number(match[1]), 0)
    expect(covered).toBe(dark)
  })
})
