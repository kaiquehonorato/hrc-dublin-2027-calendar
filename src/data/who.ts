import { NAME_MAX } from '../domain/schemas'

/*
 * "Who's here?" (Phase 6). After the shared login, each person picks their name,
 * and every save is stamped with it. The name is remembered on this device
 * until someone logs out. Names are self-reported: an honesty log, not accounts.
 */

export { NAME_MAX }
const WHO_KEY = 'hrc-dublin-2027.who'

/** The name as it is saved: spaces trimmed and runs of spaces made single. Undefined when blank or too long. */
export function cleanName(raw: string): string | undefined {
  const name = raw.trim().replace(/\s+/g, ' ')
  return name.length >= 1 && name.length <= NAME_MAX ? name : undefined
}

/** The remembered name, if any. Storage can be blocked (private browsing), so failures read as none. */
export function rememberedName(): string | null {
  try {
    const name = window.localStorage.getItem(WHO_KEY)
    return name === null ? null : (cleanName(name) ?? null)
  } catch {
    return null
  }
}

/** Remembers the name, or forgets it with null (on log out). */
export function rememberName(name: string | null): void {
  try {
    if (name === null) window.localStorage.removeItem(WHO_KEY)
    else window.localStorage.setItem(WHO_KEY, name)
  } catch {
    // Not remembered: the picker simply asks again next time.
  }
}
