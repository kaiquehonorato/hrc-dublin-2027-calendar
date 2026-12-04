import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { newId, nowIso, todayIso } from './clock'

const realCrypto = globalThis.crypto

describe('clock', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('gives an ISO timestamp', () => {
    expect(z.iso.datetime({ offset: true }).safeParse(nowIso()).success).toBe(true)
  })

  it("gives today's date as YYYY-MM-DD", () => {
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('makes v4 UUIDs', () => {
    expect(z.uuidv4().safeParse(newId()).success).toBe(true)
  })

  it('still makes v4 UUIDs on plain HTTP, where the browser has no UUID function (R5)', () => {
    vi.stubGlobal('crypto', { getRandomValues: <T extends ArrayBufferView>(array: T) => realCrypto.getRandomValues(array) })
    const ids = new Set(Array.from({ length: 20 }, () => newId()))
    expect(ids.size).toBe(20)
    for (const id of ids) expect(z.uuidv4().safeParse(id).success).toBe(true)
  })
})
