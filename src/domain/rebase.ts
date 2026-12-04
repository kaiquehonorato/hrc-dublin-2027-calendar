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

/**
 * Their version with my changes on top: a field I changed since the drawer
 * opened keeps my value; every other field shows theirs. Plain values only
 * (the drawers' form drafts: strings and booleans).
 */
export function rebaseDraft<D extends object>(opened: D, mine: D, theirs: D): D {
  const result = { ...theirs }
  for (const field of Object.keys(mine) as (keyof D)[]) {
    if (mine[field] !== opened[field]) result[field] = mine[field]
  }
  return result
}

/** What the drawer says after a refused save or delete, above the rebased form. */
export function conflictMessage(title: string, action: 'save' | 'delete'): string {
  return action === 'save'
    ? `Not saved: someone else changed ${title} while it was open. The form now shows their version, with your changes on top. Check it, then Save again, or Cancel to keep their version.`
    : `Not deleted: someone else changed ${title} while it was open. The form now shows their version. Delete it again, or Cancel to keep it.`
}
