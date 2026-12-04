const CACHE_VERSION = 'v1'
const CACHE_PREFIX = 'swasthya-connect-shell-'
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon.svg',
]

const STATIC_DESTINATIONS = new Set(['script', 'style', 'image', 'font', 'manifest'])

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME)
        let extraAssets = []
        try {
          const res = await fetch('/precache-manifest.json', { cache: 'no-store' })
          if (res.ok) {
            const parsed = await res.json()
            if (Array.isArray(parsed)) extraAssets = parsed
          }
        } catch {
          // precache-manifest.json is only generated for production builds; ignore in dev.
        }
        const targets = Array.from(new Set([...CORE_ASSETS, ...extraAssets]))
        await Promise.allSettled(targets.map((url) => cache.add(url)))
      } catch {
        // Never crash SW install on cache quota or network errors.
      } finally {
        await self.skipWaiting()
      }
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys()
        await Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      } catch {
        // Ignore cache cleanup errors.
      } finally {
        await self.clients.claim()
      }
    })()
  )
})

function isStaticAssetRequest(request, url) {
  if (STATIC_DESTINATIONS.has(request.destination)) return true
  return url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  // Navigation requests: network-first, fall back to cached app shell.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkRes = await fetch(request)
          if (networkRes && networkRes.ok) {
            try {
              const cache = await caches.open(CACHE_NAME)
              await cache.put('/index.html', networkRes.clone())
            } catch {
              // Ignore cache write failures.
            }
          }
          return networkRes
        } catch {
          const cached =
            (await caches.match('/index.html')) || (await caches.match('/'))
          if (cached) return cached
          return new Response(
            '<!doctype html><html><body style="font-family:sans-serif;padding:2rem;color:#0b3326"><h1>Swasthya Connect is offline</h1><p>Please connect to the internet once to cache the application shell.</p></body></html>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          )
        }
      })()
    )
    return
  }

  // Static app shell assets only (never cache patient/household API data in Cache Storage).
  if (isStaticAssetRequest(request, url)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        try {
          const networkRes = await fetch(request)
          if (networkRes && networkRes.ok) {
            try {
              const cache = await caches.open(CACHE_NAME)
              await cache.put(request, networkRes.clone())
            } catch {
              // Ignore cache write failures.
            }
          }
          return networkRes
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' })
        }
      })()
    )
  }
})
