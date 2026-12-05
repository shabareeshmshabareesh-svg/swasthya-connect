import { useCallback, useEffect, useState } from 'react'
import { Download, FileText, CloudOff, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'
import { useOnline } from '../components/ConnectionStatus.jsx'
import { fetchSupervisorDataset, buildSupervisorCsvReport } from '../services/supervisorService.js'

const REPORT_TYPES = [
  { id: 'village_stats', titleKey: 'reports.villageStatsTitle', descKey: 'reports.villageStatsDesc' },
  { id: 'worker_activity', titleKey: 'reports.workerActivityTitle', descKey: 'reports.workerActivityDesc' },
  { id: 'pending_followups', titleKey: 'reports.pendingFollowUpsTitle', descKey: 'reports.pendingFollowUpsDesc' },
  { id: 'overdue_followups', titleKey: 'reports.overdueFollowUpsTitle', descKey: 'reports.overdueFollowUpsDesc' },
  { id: 'priority_cases', titleKey: 'reports.priorityCasesTitle', descKey: 'reports.priorityCasesDesc' },
]

export default function ReportsPage() {
  const { user, isDemo } = useAuth()
  const { t } = useLocale()
  const online = useOnline()
  const [dataset, setDataset] = useState({ status: 'loading', villages: [], profiles: [], households: [], patients: [], visits: [], followups: [] })
  const [selectedVillageId, setSelectedVillageId] = useState('all')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    const res = await fetchSupervisorDataset({ online, isDemo, user })
    setDataset(res)
  }, [online, isDemo, user])

  useEffect(() => {
    load()
  }, [load])

  const handleDownload = (reportType) => {
    setNotice('')
    const { filename, csv, rowCount } = buildSupervisorCsvReport({
      reportType,
      dataset,
      selectedVillageId,
    })

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setNotice(t('reports.exportedNotice', { filename, count: rowCount }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('reports.title')}</h1>
          <p className="text-sm text-slate-500">{t('reports.subtitle')}</p>
        </div>

        <select
          className="input w-auto py-2 text-sm"
          value={selectedVillageId}
          onChange={(e) => setSelectedVillageId(e.target.value)}
          aria-label={t('supervisor.allVillages')}
        >
          <option value="all">{t('supervisor.allVillages')}</option>
          {(dataset.villages || []).map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {dataset.status !== 'ok' && dataset.status !== 'loading' && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p>{dataset.message}</p>
        </div>
      )}

      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
          <CheckCircle2 size={16} aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {REPORT_TYPES.map((r) => (
          <div key={r.id} className="card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2 text-brand-800">
                <FileText size={18} aria-hidden />
                <h2 className="font-semibold text-slate-900">{t(r.titleKey)}</h2>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">{t(r.descKey)}</p>
            </div>
            <div className="mt-4">
              <button
                type="button"
                disabled={dataset.status !== 'ok'}
                onClick={() => handleDownload(r.id)}
                className="btn-primary py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={14} aria-hidden />
                <span>{t('reports.downloadCsv')}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
