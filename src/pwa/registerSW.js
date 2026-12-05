let registrationStarted = false

/**
 * Registers the PWA Service Worker safely in production and on localhost
 * without creating duplicate registrations or crashing unsupported browsers.
 */
export async function registerServiceWorker() {
  if (registrationStarted) return null
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null

  const isLocalhost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  const isProd = Boolean(import.meta.env?.PROD)
  if (!isProd && !isLocalhost) return null

  registrationStarted = true

  const doRegister = async () => {
    try {
      const existing = await navigator.serviceWorker.getRegistration('/')
      if (existing) return existing
      return await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    } catch (err) {
      console.warn('Service Worker registration failed:', err)
      return null
    }
  }

  if (document.readyState === 'complete') {
    return doRegister()
  }

  return new Promise((resolve) => {
    window.addEventListener(
      'load',
      () => {
        doRegister().then(resolve)
      },
      { once: true }
    )
  })
}
