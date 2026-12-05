import { useEffect, useState } from 'react'
import { Wifi, WifiOff, CloudOff } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import {
  CONNECTIVITY_EVENT,
  NETWORK_STATES,
  getEffectiveOnline,
  getNetworkStatus,
  reportCloudReachability,
  subscribeNetworkStatus,
} from '../services/networkStatus.js'

export { CONNECTIVITY_EVENT, NETWORK_STATES, getEffectiveOnline, reportCloudReachability }

export function useNetworkStatus() {
  const [status, setStatus] = useState(getNetworkStatus)

  useEffect(() => {
    setStatus(getNetworkStatus())
    return subscribeNetworkStatus((detail) => {
      setStatus(detail.status)
    })
  }, [])

  return status
}

export function useOnline() {
  return useNetworkStatus() === NETWORK_STATES.ONLINE
}

export default function ConnectionStatus() {
  const status = useNetworkStatus()
  const { t } = useLocale()

  if (status === NETWORK_STATES.ONLINE) {
    return (
      <span
        role="status"
        title={t('sync.online')}
        className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800"
      >
        <Wifi size={14} aria-hidden />
        <span>{t('sync.online')}</span>
      </span>
    )
  }

  if (status === NETWORK_STATES.CLOUD_UNAVAILABLE) {
    return (
      <span
        role="status"
        title={t('sync.cloudUnavailable')}
        className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"
      >
        <CloudOff size={14} aria-hidden />
        <span>{t('sync.cloudUnavailable')}</span>
      </span>
    )
  }

  return (
    <span
      role="status"
      title={t('sync.offlineWorking')}
      className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700"
    >
      <WifiOff size={14} aria-hidden />
      <span>{t('sync.offlineWorking')}</span>
    </span>
  )
}
