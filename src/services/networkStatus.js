import {
  supabase,
  isSupabaseConfigured,
  supabaseUrl,
  supabaseAnonKey,
} from '../lib/supabase.js'

export const CONNECTIVITY_EVENT = 'sc-connectivity-changed'

export const NETWORK_STATES = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  CLOUD_UNAVAILABLE: 'cloud_unavailable',
}

const PERIODIC_CHECK_MS = 30 * 1000
const INITIAL_BACKOFF_MS = 5 * 1000
const MAX_BACKOFF_MS = 60 * 1000

let lastCloudReachable =
  typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine
let activeProbe = null
let consecutiveFailures = 0

// Singleton listener management so multiple UI components share one set of browser listeners/timers.
const subscribers = new Set()
let monitorRefCount = 0
let monitorCleanup = null
let retryTimer = null
let periodicTimer = null

function getBrowserOnline() {
  return typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine
}

export function getNetworkStatus() {
  const browserOnline = getBrowserOnline()
  if (!browserOnline) return NETWORK_STATES.OFFLINE
  if (!lastCloudReachable) return NETWORK_STATES.CLOUD_UNAVAILABLE
  return NETWORK_STATES.ONLINE
}

export function getEffectiveOnline() {
  return getNetworkStatus() === NETWORK_STATES.ONLINE
}

export function computeConnectivityBackoffMs(failures) {
  if (failures <= 0) return PERIODIC_CHECK_MS
  return Math.min(MAX_BACKOFF_MS, INITIAL_BACKOFF_MS * 2 ** (failures - 1))
}

function emitNetworkChange() {
  const status = getNetworkStatus()
  const detail = {
    status,
    online: status === NETWORK_STATES.ONLINE,
    cloudReachable: lastCloudReachable,
    browserOnline: getBrowserOnline(),
  }
  subscribers.forEach((fn) => {
    try {
      fn(detail)
    } catch {
      // ignore subscriber errors
    }
  })
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(CONNECTIVITY_EVENT, { detail }))
  }
}

/**
 * Updates observed cloud reachability from actual Supabase/network responses
 * so navigator.onLine alone is never treated as proof of server connectivity.
 */
export function reportCloudReachability(reachable) {
  const next = Boolean(reachable)
  if (next) {
    consecutiveFailures = 0
  } else {
    consecutiveFailures = Math.max(1, consecutiveFailures + 1)
  }
  if (lastCloudReachable !== next) {
    lastCloudReachable = next
    emitNetworkChange()
  }
}

export function resetCloudReachability() {
  consecutiveFailures = 0
  lastCloudReachable = getBrowserOnline()
  emitNetworkChange()
}

export function isReachabilityFailure(err) {
  const status = err?.status || err?.code
  // 401/403/RLS responses prove the Supabase server responded over the network.
  if (status === 401 || status === 403 || status === 'PGRST301' || status === '42501') {
    return false
  }
  if (typeof status === 'number' && status >= 500) {
    return true
  }
  const msg = String(err?.message || '').toLowerCase()
  return (
    err?.name === 'AbortError' ||
    msg.includes('timed out') ||
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('fetch')
  )
}

async function probeViaHealthEndpoint(url, anonKey, fetchFn, timeoutMs) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = setTimeout(() => controller?.abort(), timeoutMs)
  try {
    const res = await fetchFn(`${url}/auth/v1/health`, {
      method: 'GET',
      headers: anonKey ? { apikey: anonKey } : undefined,
      signal: controller?.signal,
    })
    // Any non-5xx HTTP status (including 200, 401, 403) proves Supabase responded.
    if (res.status >= 500) {
      throw new Error(`Supabase health returned ${res.status}`)
    }
    return true
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Verifies real Supabase reachability with timeout and retry.
 * Uses /auth/v1/health when configured (never relying solely on clinical table queries),
 * and treats 401/403/RLS HTTP responses as server-reachable rather than network outages.
 */
export async function verifyCloudConnectivity({
  client = supabase,
  configured = isSupabaseConfigured,
  url = supabaseUrl,
  anonKey = supabaseAnonKey,
  fetchFn = typeof fetch === 'function' ? fetch : null,
  timeoutMs = 4500,
  retries = 1,
} = {}) {
  if (!getBrowserOnline()) {
    lastCloudReachable = false
    emitNetworkChange()
    return false
  }
  if (!configured) {
    reportCloudReachability(false)
    return false
  }
  if (activeProbe) return activeProbe

  activeProbe = (async () => {
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        if (url && fetchFn && client === supabase) {
          await probeViaHealthEndpoint(url, anonKey, fetchFn, timeoutMs)
        } else if (client) {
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
        } else {
          throw new Error('No Supabase probe target available')
        }
        reportCloudReachability(true)
        return true
      } catch (err) {
        if (attempt === retries || !isReachabilityFailure(err)) {
          if (!isReachabilityFailure(err)) {
            reportCloudReachability(true)
            return true
          }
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

function scheduleNextProbe() {
  if (typeof window === 'undefined') return
  if (retryTimer) {
    window.clearTimeout(retryTimer)
    retryTimer = null
  }
  if (!getBrowserOnline() || lastCloudReachable) return

  const delay = computeConnectivityBackoffMs(consecutiveFailures)
  retryTimer = window.setTimeout(async () => {
    retryTimer = null
    if (monitorRefCount <= 0) return
    const ok = await verifyCloudConnectivity()
    if (!ok && getBrowserOnline()) {
      scheduleNextProbe()
    }
  }, delay)
}

function startMonitor() {
  if (typeof window === 'undefined' || monitorCleanup) return

  const runProbe = async () => {
    if (!getBrowserOnline()) {
      lastCloudReachable = false
      emitNetworkChange()
      return
    }
    const ok = await verifyCloudConnectivity()
    if (!ok) scheduleNextProbe()
  }

  const onOffline = () => {
    if (retryTimer) {
      window.clearTimeout(retryTimer)
      retryTimer = null
    }
    lastCloudReachable = false
    emitNetworkChange()
  }

  const onVisibility = () => {
    if (!document.hidden) runProbe()
  }

  // Initial check at startup
  runProbe()

  window.addEventListener('online', runProbe)
  window.addEventListener('offline', onOffline)
  window.addEventListener('focus', runProbe)
  document.addEventListener('visibilitychange', onVisibility)

  periodicTimer = window.setInterval(() => {
    if (getBrowserOnline()) runProbe()
  }, PERIODIC_CHECK_MS)

  monitorCleanup = () => {
    if (retryTimer) {
      window.clearTimeout(retryTimer)
      retryTimer = null
    }
    if (periodicTimer) {
      window.clearInterval(periodicTimer)
      periodicTimer = null
    }
    window.removeEventListener('online', runProbe)
    window.removeEventListener('offline', onOffline)
    window.removeEventListener('focus', runProbe)
    document.removeEventListener('visibilitychange', onVisibility)
    monitorCleanup = null
  }
}

/**
 * Subscribe to singleton network status updates with automatic listener/timer cleanup.
 */
export function subscribeNetworkStatus(listener) {
  subscribers.add(listener)
  monitorRefCount += 1
  if (monitorRefCount === 1) {
    startMonitor()
  }
  return () => {
    subscribers.delete(listener)
    monitorRefCount = Math.max(0, monitorRefCount - 1)
    if (monitorRefCount === 0 && monitorCleanup) {
      monitorCleanup()
    }
  }
}
