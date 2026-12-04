import { format } from 'date-fns'

/*
 * The only place that reads the clock or makes ids. Domain code takes these
 * values as arguments, so it stays pure and testable.
 */

/** Now, as an ISO timestamp with offset (for deleted_at). */
export function nowIso(): string {
  return new Date().toISOString()
}

/** Today in local time, YYYY-MM-DD (the "Printed" date on prints). */
export function todayIso(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

/**
 * A new row id (a v4 UUID, as the schemas require). crypto.randomUUID exists only
 * on HTTPS and localhost, so a phone testing the dev server over the LAN (plain
 * HTTP) builds the same kind of id from crypto.getRandomValues (R5).
 */
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40 // version 4
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80 // RFC 4122 variant
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
