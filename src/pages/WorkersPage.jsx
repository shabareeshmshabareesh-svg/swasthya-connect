import { useCallback, useEffect, useMemo, useState } from 'react'
import { Users, RefreshCw, CloudOff } from 'lucide-react'
import Modal from '../components/Modal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'
import { useOnline } from '../components/ConnectionStatus.jsx'
import { fetchSupervisorDataset, computeWorkerMetrics } from '../services/supervisorService.js'

export default function WorkersPage() {
  const { user, isDemo } = useAuth()
  const { t } = useLocale()
  const online = useOnline()
  const [dataset, setDataset] = useState({ status: 'loading', villages: [], profiles: [], households: [], patients: [], visits: [], followups: [] })
  const [selectedVillageId, setSelectedVillageId] = useState('all')
  const [selectedWorker, setSelectedWorker] = useState(null)

  const load = useCallback(async () => {
    setDataset((prev) => ({ ...prev, status: 'loading' }))
    const res = await fetchSupervisorDataset({ online, isDemo, user })
    setDataset(res)
  }, [online, isDemo, user])

  useEffect(() => {
    load()
  }, [load])

  const workers = useMemo(
    () => computeWorkerMetrics(dataset, selectedVillageId),
    [dataset, selectedVillageId]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('workers.title')}</h1>
          <p className="text-sm text-slate-500">{t('workers.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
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
          <button
            type="button"
            onClick={load}
            disabled={dataset.status === 'loading'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14} className={dataset.status === 'loading' ? 'animate-spin' : ''} aria-hidden />
            <span>{t('supervisor.refresh')}</span>
          </button>
        </div>
      </div>

      {dataset.status !== 'ok' && dataset.status !== 'loading' && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p>{dataset.message}</p>
        </div>
      )}

      {workers.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-500">
          <Users size={28} className="mx-auto mb-2 text-brand-700" aria-hidden />
          <p>{t('workers.empty')}</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">{t('workers.colWorker')}</th>
                  <th className="px-4 py-3">{t('workers.colRoleStatus')}</th>
                  <th className="px-4 py-3">{t('workers.colVillage')}</th>
                  <th className="px-4 py-3">{t('workers.colHouseholds')}</th>
                  <th className="px-4 py-3">{t('workers.colPatients')}</th>
                  <th className="px-4 py-3">{t('workers.colVisitsDone')}</th>
                  <th className="px-4 py-3">{t('workers.colWorkload')}</th>
                  <th className="px-5 py-3 text-right">{t('workers.colDetails')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workers.map((w) => (
                  <tr key={w.workerId} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-semibold text-slate-900">{w.fullName}</td>
                    <td className="px-4 py-3">
                      <span className="uppercase text-xs font-semibold text-slate-700">{w.role}</span>{' '}
                      <span
                        className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          w.isActive ? 'bg-brand-50 text-brand-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {w.isActive ? t('workers.active') : t('workers.inactive')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{w.villageName}</td>
                    <td className="px-4 py-3 text-slate-700">{w.householdsRegistered}</td>
                    <td className="px-4 py-3 text-slate-700">{w.patientsRegistered}</td>
                    <td className="px-4 py-3 text-slate-700">{w.visitsCompleted}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-semibold text-amber-800">
                        {w.pendingFollowUps} {t('supervisor.statusPending')}
                      </span>
                      {w.overdueFollowUps > 0 && (
                        <span className="ml-2 text-xs font-semibold text-red-700">
                          {w.overdueFollowUps} {t('supervisor.statusOverdue')}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedWorker(w)}
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        {t('workers.workloadBtn')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedWorker && (
        <Modal
          title={t('supervisor.workerModalTitle', { name: selectedWorker.fullName })}
          onClose={() => setSelectedWorker(null)}
        >
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="text-slate-500">{t('workers.assignedVillage')}</span>
              <p className="mt-1 font-semibold text-slate-900">{selectedWorker.villageName}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="text-slate-500">{t('workers.followUpsCompleted')}</span>
              <p className="mt-1 text-lg font-bold text-brand-700">{selectedWorker.followUpsCompleted}</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <span className="text-amber-800">{t('workers.pendingLabel')}</span>
              <p className="mt-1 text-lg font-bold text-amber-900">{selectedWorker.pendingFollowUps}</p>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <span className="text-red-800">{t('workers.overdueLabel')}</span>
              <p className="mt-1 text-lg font-bold text-red-900">{selectedWorker.overdueFollowUps}</p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
