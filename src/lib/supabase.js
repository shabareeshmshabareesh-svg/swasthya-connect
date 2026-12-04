import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

let supabase = null

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase client not initialized: missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment.'
  )
} else {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey)
  } catch (err) {
    console.warn('Supabase client initialization failed:', err?.message || 'Unknown error')
    supabase = null
  }
}

export { supabase }
export default supabase
