/*
 * The only place that reads the clock or makes ids. Domain code takes these
 * values as arguments, so it stays pure and testable.
 */

/** Now, as an ISO timestamp with offset (for deleted_at). */
export function nowIso(): string {
  return new Date().toISOString()
}

/** A new row id (a v4 UUID, as the schemas require). */
export function newId(): string {
  return crypto.randomUUID()
}
