import { createClient } from '@supabase/supabase-js'

const SUPABASE_HOST_RE = /^[a-z0-9-]+\.supabase\.co$/i

/**
 * Validates that VITE_SUPABASE_URL is a clean root Supabase project URL
 * (https://<project-ref>.supabase.co) and VITE_SUPABASE_ANON_KEY is non-empty.
 * Never logs or returns raw secret values.
 */
export function validateSupabaseConfig(url, anonKey) {
  const trimmedUrl = typeof url === 'string' ? url.trim() : ''
  const trimmedKey = typeof anonKey === 'string' ? anonKey.trim() : ''

  if (!trimmedUrl || !trimmedKey) {
    return {
      valid: false,
      code: 'MISSING_CONFIG',
      reason: 'Cloud configuration is missing. Local Demo Mode remains available.',
    }
  }

  let parsed
  try {
    parsed = new URL(trimmedUrl)
  } catch {
    return {
      valid: false,
      code: 'INVALID_URL',
      reason: 'Cloud project URL is invalid. Expected format: https://<project-ref>.supabase.co',
    }
  }

  if (parsed.protocol !== 'https:' || !SUPABASE_HOST_RE.test(parsed.hostname)) {
    return {
      valid: false,
      code: 'INVALID_HOST',
      reason: 'Cloud project URL must use https://<project-ref>.supabase.co.',
    }
  }

  if ((parsed.pathname && parsed.pathname !== '/') || parsed.search || parsed.hash) {
    return {
      valid: false,
      code: 'INVALID_PATH',
      reason:
        'Cloud project URL must not include an API path such as /rest/v1/. Expected format: https://<project-ref>.supabase.co',
    }
  }

  return { valid: true, code: 'OK', reason: '' }
}

const rawUrl = import.meta.env?.VITE_SUPABASE_URL
const rawAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY
const validation = validateSupabaseConfig(rawUrl, rawAnonKey)

export const isSupabaseConfigured = validation.valid
export const supabaseConfigError = validation.valid ? '' : validation.reason
export const supabaseUrl = validation.valid ? rawUrl.trim().replace(/\/$/, '') : null
export const supabaseAnonKey = validation.valid ? rawAnonKey.trim() : null

let supabase = null

if (!validation.valid) {
  console.warn(`Supabase client not initialized (${validation.code}).`)
} else {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey)
  } catch {
    console.warn('Supabase client initialization failed.')
    supabase = null
  }
}

export { supabase }
export default supabase
