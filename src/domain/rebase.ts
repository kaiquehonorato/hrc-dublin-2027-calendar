/*
 * A drawer whose row someone else saved while it was open (R6, Phase 8). The
 * save is still refused, but the drawer stays open on their version with the
 * person's own changes on top, so nothing typed is lost and nothing is saved
 * unseen. The person checks the form and saves again, or cancels.
 */

/** A refused save or delete, and the form the drawer shows next. */
export interface DrawerConflict<D> {
  message: string
  draft: D
}

export interface Rebased<D> {
  /** Their version with my changes on top. */
  draft: D
  /** Fields we both changed, to different values: the draft shows mine, so the message names them. */
  both: (keyof D)[]
}

/**
 * Their version with my changes on top, as form drafts (plain strings and
 * booleans, compared as typed, so trimming never counts as a change):
 * - a field I changed since `opened` keeps my value; every other field shows theirs;
 * - the fields of a group (a start and an end) count as one: if I changed
 *   either, the whole group is mine, so a range is always one person's;
 * - a field (or group) we both changed, to different values, is listed in
 *   `both`, so the person is told before saving over it.
 */
export function rebaseDraft<D extends object>(
  opened: D,
  mine: D,
  theirs: D,
  groups: readonly (readonly (keyof D)[])[] = [],
): Rebased<D> {
  const fields = Object.keys(opened) as (keyof D)[]
  const grouped = new Set(groups.flat())
  const units = [...groups, ...fields.filter((field) => !grouped.has(field)).map((field) => [field])]
  const draft = { ...theirs }
  const both: (keyof D)[] = []
  for (const unit of units) {
    if (!unit.some((field) => mine[field] !== opened[field])) continue
    for (const field of unit) draft[field] = mine[field]
    const theyChanged = unit.some((field) => theirs[field] !== opened[field])
    if (theyChanged && unit.some((field) => mine[field] !== theirs[field])) both.push(...unit)
  }
  return { draft, both: fields.filter((field) => both.includes(field)) }
}

/** "A", "A and B", "A, B and C". */
function listed(names: readonly string[]): string {
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/**
 * What the drawer says after a refused save or delete, above the rebased form.
 * `both` names the fields both people changed: the form shows this person's.
 */
export function conflictMessage(title: string, action: 'save' | 'delete', both: readonly string[] = []): string {
  if (action === 'delete') {
    return `Not deleted: someone else changed ${title} while it was open. The form now shows their version. Delete it again, or Cancel to keep it.`
  }
  const overlap = both.length > 0 ? ` You both changed ${listed(both)}: the form shows yours, and saving replaces theirs.` : ''
  return `Not saved: someone else changed ${title} while it was open. The form now shows their version, with your changes on top.${overlap} Check it, then Save again, or Cancel to keep their version.`
}
