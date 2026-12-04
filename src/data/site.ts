import { z } from 'zod'

/*
 * The live site's address (Phase 7), for the QR code on the poster. It comes
 * from .env.local like the Supabase settings, but it is not a secret: it is
 * printed on the poster. Blank until the site is published (Phase 9); the
 * poster then has no QR code.
 */

const SiteUrlSchema = z.url({ protocol: /^https?$/, abort: true }).refine((value) => /^https?:\/\//i.test(value))

/** The site's address, or null when VITE_SITE_URL is blank or not an http(s) address. */
export function siteUrlFrom(env: Record<string, unknown>): string | null {
  const value = typeof env.VITE_SITE_URL === 'string' ? env.VITE_SITE_URL.trim() : ''
  const parsed = SiteUrlSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/** "hrc-dublin.netlify.app" from "https://hrc-dublin.netlify.app/": the words under the QR code. */
export function siteHost(url: string): string {
  return new URL(url).host
}
