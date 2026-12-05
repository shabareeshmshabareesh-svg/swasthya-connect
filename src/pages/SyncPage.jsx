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
import { useLocale } from '../context/LocaleContext.jsx'
import { useOnline, useNetworkStatus, NETWORK_STATES } from '../components/ConnectionStatus.jsx'
import { SYNC_UPDATED_EVENT } from '../db/syncOutbox.js'
import {
  getSyncSummary,
  syncNow,
  resolveSyncConflict,
  SYNC_PROGRESS_EVENT,
  isSyncInProgress,
} from '../services/syncService.js'

const ENTITY_LABELS = {
  households: 'Household',
  patients: 'Patient',
  visits: 'Visit',
  followups: 'Follow-up',
}

function ConflictCard({ item, canCloudSync, syncing, onResolve }) {
  const fields = item.conflictData?.conflictingFields || []
  const [choices, setChoices] = useState(() => {
    const initial = {}
    fields.forEach((f) => {
      initial[f.field] = 'local'
    })
    return initial
  })
  const [confirmed, setConfirmed] = useState(false)

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
      <p className="font-semibold text-amber-900">
        Conflict Review Required ({fields.length} field{fields.length === 1 ? '' : 's'} differ)
      </p>

      {fields.length > 0 && (
        <div className="space-y-2">
          {fields.map((f) => (
            <div
              key={f.field}
              className="grid gap-2 rounded-lg border border-amber-200/80 bg-white p-2.5 sm:grid-cols-2"
            >
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="radio"
                  name={`${item.id}:${f.field}`}
                  checked={(choices[f.field] || 'local') === 'local'}
                  onChange={() => setChoices((prev) => ({ ...prev, [f.field]: 'local' }))}
                  className="mt-0.5"
                />
                <div>
                  <span className="block font-semibold text-slate-800">{f.field} (Local)</span>
                  <span className="text-slate-600">{String(f.localValue || '—')}</span>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="radio"
                  name={`${item.id}:${f.field}`}
                  checked={choices[f.field] === 'server'}
                  onChange={() => setChoices((prev) => ({ ...prev, [f.field]: 'server' }))}
                  className="mt-0.5"
                />
                <div>
                  <span className="block font-semibold text-brand-800">{f.field} (Server)</span>
                  <span className="text-slate-600">{String(f.remoteValue || '—')}</span>
                </div>
              </label>
            </div>
          ))}
        </div>
      )}

      <label className="flex items-center gap-2 text-xs font-medium text-amber-950">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        <span>I have reviewed these conflicting values and confirm this resolution.</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={syncing || !confirmed || !canCloudSync}
          onClick={() => onResolve(item.id, { strategy: 'merge', resolvedFields: choices })}
          className="rounded-xl bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save Resolved Fields
        </button>
        <button
          type="button"
          disabled={syncing || !confirmed || !canCloudSync}
          onClick={() => onResolve(item.id, { strategy: 'keep_local' })}
          className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Keep Local
        </button>
        <button
          type="button"
          disabled={syncing || !confirmed}
          onClick={() => onResolve(item.id, { strategy: 'keep_server' })}
          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Keep Server
        </button>
      </div>
    </div>
  )
}

export default function SyncPage() {
  const { user, isDemo, isOfflineCached, isSupabaseConfigured } = useAuth()
  const { t } = useLocale()
  const online = useOnline()
  const networkStatus = useNetworkStatus()
  const [summary, setSummary] = useState({
    totalLocal: 0,
    syncedCount: 0,
    pendingCount: 0,
    errorCount: 0,
    conflictCount: 0,
    authRequiredCount: 0,
    totalOutbox: 0,
    lastSyncAt: null,
    items: [],
  })
  const [syncing, setSyncing] = useState(isSyncInProgress)
  const [resultNotice, setResultNotice] = useState(null)

  const refresh = useCallback(async () => {
    const next = await getSyncSummary()
    setSummary(next)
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

  const handleResolveConflict = async (outboxId, opts) => {
    setSyncing(true)
    setResultNotice(null)
    try {
      const res = await resolveSyncConflict(outboxId, opts)
      setResultNotice(res)
      await refresh()
    } finally {
      setSyncing(false)
    }
  }

  const canCloudSync = online && isSupabaseConfigured && !isDemo && Boolean(user?.userId)
  const failedCount = summary.errorCount + summary.authRequiredCount

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('sync.pageTitle')}</h1>
          <p className="text-sm text-slate-500">{t('sync.pageSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleSyncAll}
          disabled={syncing || !canCloudSync}
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} aria-hidden />
          <span>{syncing ? t('sync.syncing') : t('sync.syncNow')}</span>
        </button>
      </div>

      {/* Account & connectivity status */}
      {!isSupabaseConfigured ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>{t('login.configInvalid')}</p>
        </div>
      ) : isDemo ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>{t('sync.demoMode')}:</strong> {t('login.demoHint')}
          </p>
        </div>
      ) : user?.isActive === false ? (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>{t('sync.accountInactive')}:</strong> Your local records remain safely stored on this device. Cloud synchronization is blocked until your account is activated.
          </p>
        </div>
      ) : summary.authRequiredCount > 0 || !user?.userId ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>{t('sync.signInRequired')}:</strong> Your local records remain safely stored on this device. Please sign in again to resume cloud synchronization.
          </p>
        </div>
      ) : networkStatus === NETWORK_STATES.CLOUD_UNAVAILABLE ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>{t('sync.cloudUnavailable')}:</strong> Internet is available, but the Supabase server could not be reached right now. Local records remain safe and connectivity checks will retry automatically.
          </p>
        </div>
      ) : !online ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>{t('sync.offlineWorking')}:</strong>{' '}
            {isOfflineCached
              ? 'Working with your cached authenticated profile. Pending changes will sync automatically when internet returns.'
              : 'Records are safely saved on this device and will sync automatically when internet returns.'}
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs text-brand-900">
          <Cloud size={18} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
          <p>
            <strong>{t('sync.online')}:</strong> {user.email}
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Queued</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{summary.totalOutbox}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">{t('sync.synced')}</p>
          <p className="mt-1 text-2xl font-bold text-brand-700">{summary.syncedCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Failed</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{failedCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Conflicts</p>
          <p className="mt-1 text-2xl font-bold text-red-700">{summary.conflictCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">{t('sync.lastSynced')}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <Clock size={14} className="text-slate-400" aria-hidden />
            <span>
              {summary.lastSyncAt
                ? new Date(summary.lastSyncAt).toLocaleString()
                : t('sync.neverSynced')}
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
            <p className="font-medium text-slate-700">{t('sync.synced')}</p>
            <p className="mt-1 text-xs">
              <Link to="/households" className="font-semibold text-brand-700 hover:underline">
                {t('nav.households')}
              </Link>{' '}
              ·{' '}
              <Link to="/visits" className="font-semibold text-brand-700 hover:underline">
                {t('nav.visits')}
              </Link>
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {summary.items.map((item) => (
              <li key={item.id} className="px-5 py-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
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
                          item.status === 'conflict' || item.status === 'error' || item.status === 'auth_required'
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

                  {item.status === 'error' && canCloudSync && (
                    <button
                      type="button"
                      onClick={() => handleForceRetryItem(item.id)}
                      disabled={syncing}
                      className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      Retry Now
                    </button>
                  )}
                </div>

                {item.status === 'conflict' && (
                  <ConflictCard
                    item={item}
                    canCloudSync={canCloudSync}
                    syncing={syncing}
                    onResolve={handleResolveConflict}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
