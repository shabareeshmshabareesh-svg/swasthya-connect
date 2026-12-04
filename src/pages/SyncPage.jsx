import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  RefreshCw,
  Cloud,
  CloudOff,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useOnline } from '../components/ConnectionStatus.jsx'
import { SYNC_UPDATED_EVENT } from '../db/syncOutbox.js'
import { getSyncSummary, syncNow } from '../services/syncService.js'

const ENTITY_LABELS = {
  households: 'Household',
  patients: 'Patient',
  visits: 'Visit',
  followups: 'Follow-up',
}

export default function SyncPage() {
  const { user, isDemo, isSupabaseConfigured } = useAuth()
  const online = useOnline()
  const [summary, setSummary] = useState({
    totalLocal: 0,
    syncedCount: 0,
    pendingCount: 0,
    errorCount: 0,
    conflictCount: 0,
    totalOutbox: 0,
    lastSyncAt: null,
    items: [],
  })
  const [syncing, setSyncing] = useState(false)
  const [resultNotice, setResultNotice] = useState(null)

  const refresh = useCallback(async () => {
    const next = await getSyncSummary()
    setSummary(next)
  }, [])

  useEffect(() => {
    refresh()
    window.addEventListener(SYNC_UPDATED_EVENT, refresh)
    return () => window.removeEventListener(SYNC_UPDATED_EVENT, refresh)
  }, [refresh])

  const handleSyncAll = async () => {
    setSyncing(true)
    setResultNotice(null)
    try {
      const res = await syncNow()
      setResultNotice(res)
      await refresh()
    } finally {
      setSyncing(false)
    }
  }

  const handleForceRetryItem = async (outboxId) => {
    setSyncing(true)
    setResultNotice(null)
    try {
      const res = await syncNow({ force: true, onlyOutboxId: outboxId })
      setResultNotice(res)
      await refresh()
    } finally {
      setSyncing(false)
    }
  }

  const canCloudSync = online && isSupabaseConfigured && !isDemo && Boolean(user?.userId)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Offline-First Cloud Sync</h1>
          <p className="text-sm text-slate-500">
            All changes are saved immediately to IndexedDB on this device and synced to Supabase in dependency order.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncAll}
          disabled={syncing || !canCloudSync}
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} aria-hidden />
          <span>{syncing ? 'Syncing…' : 'Sync Now'}</span>
        </button>
      </div>

      {/* Account & connectivity status */}
      {!isSupabaseConfigured ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>Supabase not configured:</strong> Cloud sync is disabled in this environment. Records remain safely stored on this device.
          </p>
        </div>
      ) : isDemo || !user?.userId ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>Local Demo Mode active:</strong> Cloud sync requires a Supabase account session. Your records are queued locally. Sign out and sign in with Supabase credentials to upload them.
          </p>
        </div>
      ) : !online ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>Offline:</strong> You can keep registering households, patients, visits, and follow-ups. Sync will run automatically when internet returns.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs text-brand-900">
          <Cloud size={18} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
          <p>
            <strong>Connected as {user.email}:</strong> Ready to sync pending records to Supabase.
          </p>
        </div>
      )}

      {resultNotice && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
            resultNotice.status === 'ok'
              ? 'bg-brand-50 text-brand-800'
              : 'bg-amber-50 text-amber-900'
          }`}
        >
          {resultNotice.status === 'ok' ? (
            <CheckCircle2 size={16} aria-hidden />
          ) : (
            <AlertTriangle size={16} aria-hidden />
          )}
          <span>{resultNotice.message}</span>
        </div>
      )}

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Queued for Upload</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{summary.totalOutbox}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Synced Records</p>
          <p className="mt-1 text-2xl font-bold text-brand-700">{summary.syncedCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Errors / Conflicts</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {summary.errorCount + summary.conflictCount}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Last Successful Sync</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <Clock size={14} className="text-slate-400" aria-hidden />
            <span>
              {summary.lastSyncAt
                ? new Date(summary.lastSyncAt).toLocaleString()
                : 'Not synced yet'}
            </span>
          </p>
        </div>
      </div>

      {/* Outbox queue */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Sync Outbox Queue ({summary.items.length})
          </h2>
          <p className="text-xs text-slate-500">
            Processed in order: Households → Patients → Visits → Follow-ups.
          </p>
        </div>

        {summary.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            <CheckCircle2 size={28} className="mx-auto mb-2 text-brand-600" aria-hidden />
            <p className="font-medium text-slate-700">All local records are up to date.</p>
            <p className="mt-1 text-xs">
              Create or edit a{' '}
              <Link to="/households" className="font-semibold text-brand-700 hover:underline">
                household
              </Link>{' '}
              or{' '}
              <Link to="/visits" className="font-semibold text-brand-700 hover:underline">
                visit
              </Link>{' '}
              to see offline queuing in action.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {summary.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {ENTITY_LABELS[item.entityType] || item.entityType}
                    </span>
                    <span className="text-xs uppercase tracking-wide text-slate-500">
                      {item.operation}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        item.status === 'conflict' || item.status === 'error'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-brand-50 text-brand-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-500">{item.localId}</p>
                  {item.lastError && (
                    <p className="mt-1 text-xs text-amber-800">{item.lastError}</p>
                  )}
                </div>

                {(item.status === 'conflict' || item.status === 'error') && canCloudSync && (
                  <button
                    type="button"
                    onClick={() => handleForceRetryItem(item.id)}
                    disabled={syncing}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                  >
                    {item.status === 'conflict' ? 'Keep Local & Overwrite' : 'Retry Now'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
