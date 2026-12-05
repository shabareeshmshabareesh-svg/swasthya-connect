import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cloud, CloudOff, RefreshCw, AlertTriangle, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'
import { useOnline, useNetworkStatus, NETWORK_STATES } from './ConnectionStatus.jsx'
import { SYNC_UPDATED_EVENT } from '../db/syncOutbox.js'
import { getSyncSummary, syncNow, SYNC_PROGRESS_EVENT, isSyncInProgress } from '../services/syncService.js'

export default function SyncStatusBadge() {
  const { user, isDemo, isSupabaseConfigured } = useAuth()
  const { t } = useLocale()
  const online = useOnline()
  const networkStatus = useNetworkStatus()
  const [summary, setSummary] = useState({
    pendingCount: 0,
    errorCount: 0,
    conflictCount: 0,
    authRequiredCount: 0,
    totalOutbox: 0,
  })
  const [syncing, setSyncing] = useState(isSyncInProgress)

  const refresh = useCallback(async () => {
    try {
      const next = await getSyncSummary()
      setSummary(next)
    } catch {
      // ignore IndexedDB read errors in header
    }
  }, [])

  useEffect(() => {
    refresh()
    const onProgress = (e) => setSyncing(Boolean(e?.detail?.syncing))
    window.addEventListener(SYNC_UPDATED_EVENT, refresh)
    window.addEventListener(SYNC_PROGRESS_EVENT, onProgress)
    return () => {
      window.removeEventListener(SYNC_UPDATED_EVENT, refresh)
      window.removeEventListener(SYNC_PROGRESS_EVENT, onProgress)
    }
  }, [refresh])

  const handleQuickSync = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    setSyncing(true)
    try {
      await syncNow()
      await refresh()
    } finally {
      setSyncing(false)
    }
  }

  const issueCount = summary.errorCount + summary.conflictCount
  const pending = summary.totalOutbox
  const accountInactive = Boolean(user && user.isActive === false)
  const authNeeded = summary.authRequiredCount > 0 || (isSupabaseConfigured && !isDemo && !user?.userId)

  let badgeClass = 'border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100'
  let label = t('sync.synced')
  let Icon = Cloud

  if (syncing) {
    badgeClass = 'border-brand-200 bg-brand-50 text-brand-800'
    Icon = RefreshCw
    label = t('sync.syncing')
  } else if (isDemo) {
    badgeClass = 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
    Icon = CloudOff
    label = t('sync.demoMode')
  } else if (accountInactive) {
    badgeClass = 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
    Icon = Lock
    label = t('sync.accountInactive')
  } else if (networkStatus === NETWORK_STATES.OFFLINE) {
    badgeClass = 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
    Icon = CloudOff
    label = pending > 0 ? t('sync.pendingCount', { count: pending }) : t('common.offline')
  } else if (networkStatus === NETWORK_STATES.CLOUD_UNAVAILABLE || !isSupabaseConfigured) {
    badgeClass = 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
    Icon = CloudOff
    label = pending > 0 ? t('sync.pendingCount', { count: pending }) : t('sync.cloudUnavailable')
  } else if (authNeeded) {
    badgeClass = 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
    Icon = Lock
    label = t('sync.signInRequired')
  } else if (issueCount > 0) {
    badgeClass = 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
    Icon = AlertTriangle
    label = `${t('sync.issue')} (${issueCount})`
  } else if (pending > 0) {
    badgeClass = 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
    Icon = RefreshCw
    label = t('sync.pendingCount', { count: pending })
  }

  return (
    <div className="flex items-center gap-1.5" role="status" aria-label={label}>
      <Link
        to="/sync"
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${badgeClass}`}
        title={t('sync.pageTitle')}
      >
        <Icon size={13} className={syncing ? 'animate-spin' : ''} aria-hidden />
        <span>{label}</span>
      </Link>

      {online && isSupabaseConfigured && !isDemo && Boolean(user?.userId) && pending > 0 && (
        <button
          type="button"
          onClick={handleQuickSync}
          disabled={syncing}
          className="inline-flex items-center gap-1 rounded-full bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50"
          title={t('sync.syncNow')}
        >
          <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} aria-hidden />
          <span className="hidden sm:inline">{syncing ? t('sync.syncing') : t('sync.syncNow')}</span>
        </button>
      )}
    </div>
  )
}
