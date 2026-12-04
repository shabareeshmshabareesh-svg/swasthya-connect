import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

export const CONNECTIVITY_EVENT = 'sc-connectivity-changed'

let lastCloudReachable =
  typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine
let activeProbe = null

/**
 * Updates observed cloud reachability from actual Supabase/network responses
 * so navigator.onLine alone is never treated as proof of server connectivity.
 */
export function reportCloudReachability(reachable) {
  const next = Boolean(reachable)
  if (lastCloudReachable !== next) {
    lastCloudReachable = next
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(CONNECTIVITY_EVENT, { detail: { reachable: next } }))
    }
  }
}

export function resetCloudReachability() {
  lastCloudReachable =
    typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine
}

export function getEffectiveOnline() {
  const browserOnline =
    typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine
  return browserOnline && lastCloudReachable
}

function isReachabilityFailure(err) {
  const msg = String(err?.message || '').toLowerCase()
  return (
    err?.name === 'AbortError' ||
    msg.includes('timed out') ||
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('fetch')
  )
}

/**
 * Verifies real Supabase reachability with timeout and retry.
 * Never treats navigator.onLine alone as proof of cloud connectivity.
 */
export async function verifyCloudConnectivity({
  client = supabase,
  configured = isSupabaseConfigured,
  timeoutMs = 4500,
  retries = 1,
} = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    reportCloudReachability(false)
    return false
  }
  if (!configured || !client) {
    reportCloudReachability(false)
    return false
  }
  if (activeProbe) return activeProbe

  activeProbe = (async () => {
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        const probePromise = client.from('profiles').select('id', { head: true, count: 'exact' })
        const result = await Promise.race([
          probePromise,
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Connectivity probe timed out')), timeoutMs)
          ),
        ])
        if (result?.error && isReachabilityFailure(result.error)) {
          throw result.error
        }
        reportCloudReachability(true)
        return true
      } catch {
        if (attempt === retries) {
          reportCloudReachability(false)
          return false
        }
      }
    }
    reportCloudReachability(false)
    return false
  })()

  try {
    return await activeProbe
  } finally {
    activeProbe = null
  }
}
