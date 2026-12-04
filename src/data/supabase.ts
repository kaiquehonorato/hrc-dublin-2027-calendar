import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/*
 * The shared database (Phase 6). Its settings come from .env.local (gitignored;
 * .env.example lists the names). The key is Supabase's public anon key: it is
 * in the page anyway, and row-level security, not the key, keeps the data
 * behind the team password. Never put the service_role key here.
 */

export interface SupabaseSettings {
  url: string
  /** The anon (or publishable) key. Public by design. */
  key: string
  /** The shared team login's email. The login screen asks only for the password. */
  teamEmail: string
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/** The settings, or null when any is blank: then the app offers only the sample data. */
export function supabaseSettings(env: Record<string, unknown>): SupabaseSettings | null {
  const url = text(env.VITE_SUPABASE_URL)
  const key = text(env.VITE_SUPABASE_ANON_KEY)
  const teamEmail = text(env.VITE_TEAM_EMAIL)
  return url && key && teamEmail ? { url, key, teamEmail } : null
}

export function createSupabase(settings: SupabaseSettings): SupabaseClient {
  return createClient(settings.url, settings.key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'hrc-dublin-2027-auth' },
  })
}
