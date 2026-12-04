import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import {
  CONNECTIVITY_EVENT,
  getEffectiveOnline,
  reportCloudReachability,
  verifyCloudConnectivity,
} from '../services/networkStatus.js'

export { CONNECTIVITY_EVENT, getEffectiveOnline, reportCloudReachability }

export function useOnline() {
  const [online, setOnline] = useState(getEffectiveOnline)

  useEffect(() => {
    const probeAndSync = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        reportCloudReachability(false)
        setOnline(false)
        return
      }
      verifyCloudConnectivity().then(() => {
        setOnline(getEffectiveOnline())
      })
    }
    const onOffline = () => {
      reportCloudReachability(false)
      setOnline(false)
    }
    const onReachability = () => setOnline(getEffectiveOnline())
    const onVisibility = () => {
      if (!document.hidden) probeAndSync()
    }

    probeAndSync()
    window.addEventListener('online', probeAndSync)
    window.addEventListener('offline', onOffline)
    window.addEventListener('focus', probeAndSync)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener(CONNECTIVITY_EVENT, onReachability)

    return () => {
      window.removeEventListener('online', probeAndSync)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('focus', probeAndSync)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener(CONNECTIVITY_EVENT, onReachability)
    }
  }, [])

  return online
}

export default function ConnectionStatus() {
  const online = useOnline()
  const { t } = useLocale()
  const Icon = online ? Wifi : WifiOff
  return (
    <span
      role="status"
      title={online ? t('sync.online') : t('sync.offlineWorking')}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        online ? 'bg-brand-50 text-brand-800' : 'bg-amber-50 text-amber-800'
      }`}
    >
      <Icon size={14} aria-hidden />
      <span>{online ? t('sync.online') : t('sync.offlineWorking')}</span>
    </span>
  )
}
