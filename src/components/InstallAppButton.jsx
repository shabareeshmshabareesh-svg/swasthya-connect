import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'

const DISMISSED_KEY = 'swasthya_install_dismissed'

function isStandaloneMode() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
}

export default function InstallAppButton() {
  const { t } = useLocale()
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [installed, setInstalled] = useState(isStandaloneMode)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferredPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed || dismissed || !deferredPrompt) return null

  const dismiss = () => {
    setDismissed(true)
    setDeferredPrompt(null)
    try {
      localStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      // Ignore storage errors.
    }
  }

  const handleInstall = async () => {
    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        setInstalled(true)
      } else {
        dismiss()
      }
    } catch {
      // Ignore prompt errors.
    } finally {
      setDeferredPrompt(null)
    }
  }

  return (
    <div className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 text-brand-800">
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-1.5 rounded-l-full px-3 py-1 text-xs font-semibold transition hover:bg-brand-100"
        aria-label="Install Swasthya Connect app"
      >
        <Download size={14} aria-hidden />
        <span className="hidden sm:inline">{t('common.installApp')}</span>
        <span className="sm:hidden">{t('common.install')}</span>
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install prompt"
        className="rounded-r-full px-1.5 py-1 text-brand-700 transition hover:bg-brand-100"
      >
        <X size={13} aria-hidden />
      </button>
    </div>
  )
}
