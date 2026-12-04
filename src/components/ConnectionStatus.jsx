import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'

// Uses the browser's real online/offline state.
export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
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
      title={online ? 'Browser reports internet connectivity' : 'Browser reports no network connection (working offline with local IndexedDB)'}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${online ? 'bg-accent-50 text-accent-600' : 'bg-amber-50 text-amber-700'}`}
    >
      <Icon size={14} aria-hidden /> {online ? t('common.online') : t('common.offline')}
    </span>
  )
}
