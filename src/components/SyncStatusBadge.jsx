import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cloud, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useOnline } from './ConnectionStatus.jsx'
import { SYNC_UPDATED_EVENT } from '../db/syncOutbox.js'
import { getSyncSummary, syncNow } from '../services/syncService.js'

export default function SyncStatusBadge() {
  const { isDemo, isSupabaseConfigured } = useAuth()
  const online = useOnline()
  const [summary, setSummary] = useState({
    pendingCount: 0,
    errorCount: 0,
    conflictCount: 0,
    totalOutbox: 0,
  })
  const [syncing, setSyncing] = useState(false)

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
    window.addEventListener(SYNC_UPDATED_EVENT, refresh)
    return () => window.removeEventListener(SYNC_UPDATED_EVENT, refresh)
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

  let badgeClass = 'border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100'
  let label = 'Synced'
  let Icon = Cloud

  if (!online || !isSupabaseConfigured || isDemo) {
    badgeClass = 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
    Icon = CloudOff
    label = pending > 0 ? `${pending} local` : isDemo ? 'Demo' : 'Offline'
  } else if (issueCount > 0) {
    badgeClass = 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
    Icon = AlertTriangle
    label = `${issueCount} sync issue${issueCount === 1 ? '' : 's'}`
  } else if (pending > 0) {
    badgeClass = 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
    Icon = RefreshCw
    label = `${pending} pending`
  }

  return (
    <div className="flex items-center gap-1.5" role="status" aria-label="Sync status">
      <Link
        to="/sync"
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${badgeClass}`}
        title="Open Sync Queue"
      >
        <Icon size={13} className={syncing ? 'animate-spin' : ''} aria-hidden />
        <span>{label}</span>
      </Link>

      {online && isSupabaseConfigured && !isDemo && pending > 0 && (
        <button
          type="button"
          onClick={handleQuickSync}
          disabled={syncing}
          className="inline-flex items-center gap-1 rounded-full bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50"
          title="Sync pending records now"
        >
          <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} aria-hidden />
          <span className="hidden sm:inline">{syncing ? 'Syncing…' : 'Sync'}</span>
        </button>
      )}
    </div>
  )
}
