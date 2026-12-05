import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Home,
  ClipboardCheck,
  CalendarClock,
  AlertTriangle,
  FileText,
  RefreshCw,
  ShieldAlert,
  CloudOff,
  CheckCircle2,
} from 'lucide-react'
import StatCard from '../components/StatCard.jsx'
import Modal from '../components/Modal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'
import { useOnline } from '../components/ConnectionStatus.jsx'
import {
  fetchSupervisorDataset,
  computeVillageStats,
  computeWorkerMetrics,
  computePriorityCases,
  normalizeFollowUpRecord,
  getTodayIsoDate,
} from '../services/supervisorService.js'

export default function SupervisorDashboard() {
  const { user, isDemo } = useAuth()
  const { t } = useLocale()
  const online = useOnline()
  const followUpSectionRef = useRef(null)

  const [dataset, setDataset] = useState({ status: 'loading', source: 'none', villages: [], profiles: [], households: [], patients: [], visits: [], followups: [] })
  const [selectedVillageId, setSelectedVillageId] = useState('all')
  const [workerFilter, setWorkerFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dueDateFilter, setDueDateFilter] = useState('')
  const [selectedWorker, setSelectedWorker] = useState(null)
  const [selectedRecord, setSelectedRecord] = useState(null)

  const load = useCallback(async () => {
    setDataset((prev) => ({ ...prev, status: 'loading' }))
    const res = await fetchSupervisorDataset({ online, isDemo, user })
    setDataset(res)
  }, [online, isDemo, user])

  useEffect(() => {
    load()
  }, [load])

  const todayStr = getTodayIsoDate()
  const stats = useMemo(
    () => computeVillageStats(dataset, selectedVillageId, todayStr),
    [dataset, selectedVillageId, todayStr]
  )
  const workers = useMemo(
    () => computeWorkerMetrics(dataset, selectedVillageId, todayStr),
    [dataset, selectedVillageId, todayStr]
  )
  const priorityCases = useMemo(
    () => computePriorityCases(dataset, selectedVillageId, todayStr),
    [dataset, selectedVillageId, todayStr]
  )

  const filteredFollowUps = useMemo(() => {
    const villageMap = new Map((dataset.villages || []).map((v) => [v.id, v.name]))
    const profileMap = new Map((dataset.profiles || []).map((p) => [p.id, p.full_name]))
    const householdMap = new Map((dataset.households || []).map((h) => [h.id, h]))
    const patientMap = new Map((dataset.patients || []).map((p) => [p.id, p]))

    return (dataset.followups || [])
      .map((f) => normalizeFollowUpRecord(f, todayStr))
      .filter((f) => {
        const hh = householdMap.get(f.household_id)
        if (selectedVillageId !== 'all' && hh?.village_id !== selectedVillageId) return false
        if (workerFilter !== 'all' && f.created_by !== workerFilter) return false
        if (statusFilter !== 'all' && f.effectiveStatus !== statusFilter) return false
        if (dueDateFilter && f.due_date !== dueDateFilter) return false
        return true
      })
      .map((f) => {
        const hh = householdMap.get(f.household_id)
        const pat = patientMap.get(f.patient_id)
        return {
          ...f,
          patientName: pat?.full_name || t('supervisor.labelPatient'),
          healthCategory: pat?.health_category || 'General',
          householdHead: hh?.head_name || t('supervisor.labelHousehold'),
          villageName: villageMap.get(hh?.village_id) || hh?.village_name || '—',
          workerName: profileMap.get(f.created_by) || t('supervisor.labelWorker'),
        }
      })
      .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
  }, [dataset, selectedVillageId, workerFilter, statusFilter, dueDateFilter, todayStr, t])

  const jumpToOverdue = () => {
    setStatusFilter('Overdue')
    followUpSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const villageDisplayName =
    selectedVillageId === 'all' ? t('supervisor.allVillages') : stats.villageName

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('supervisor.title')}</h1>
          <p className="text-sm text-slate-500">{t('supervisor.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={dataset.status === 'loading' ? 'animate-spin' : ''} aria-hidden />
            <span>{t('supervisor.refresh')}</span>
          </button>

          <Link to="/reports" className="btn-primary py-2 text-xs">
            <FileText size={14} aria-hidden />
            <span>{t('supervisor.exportReports')}</span>
          </Link>
        </div>
      </div>

      {dataset.source === 'demo_local' && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>{t('supervisor.demoBannerTitle')}</strong> {t('supervisor.demoBannerDesc')}
          </p>
        </div>
      )}

      {dataset.source === 'supabase' && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs text-brand-900">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
          <p>
            <strong>{t('supervisor.liveBannerTitle')}</strong> {t('supervisor.liveBannerDesc')}
          </p>
        </div>
      )}

      {dataset.status !== 'ok' && dataset.status !== 'loading' && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <CloudOff size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p>{dataset.message}</p>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard icon={Home} label={t('supervisor.statHouseholds')} value={stats.totalHouseholds} hint={villageDisplayName} />
        <StatCard icon={Users} label={t('supervisor.statPatients')} value={stats.totalPatients} hint={villageDisplayName} />
        <StatCard icon={ClipboardCheck} label={t('supervisor.statVisits')} value={stats.totalVisits} hint={villageDisplayName} />
        <StatCard icon={CheckCircle2} label={t('supervisor.statCompletedFollowUps')} value={stats.completedFollowUps} hint={t('supervisor.statFollowUpsHint')} />
        <StatCard icon={CalendarClock} label={t('supervisor.statPendingFollowUps')} value={stats.pendingFollowUps} hint={t('supervisor.statUpcomingHint')} />
        <button type="button" onClick={jumpToOverdue} className="text-left transition hover:scale-[1.01]">
          <StatCard
            icon={AlertTriangle}
            label={t('supervisor.statOverdueFollowUps')}
            value={stats.overdueFollowUps}
            hint={t('supervisor.statOverdueHint')}
          />
        </button>
      </section>

      <section className="card p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          {t('supervisor.categorySummary')} — {villageDisplayName}
        </h2>
        {stats.categoryCounts.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">{t('supervisor.noPatientsInSelection')}</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {stats.categoryCounts.map(({ category, count }) => (
              <span
                key={category}
                className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800"
              >
                <span>{category}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-brand-700 shadow-sm">{count}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                {t('supervisor.priorityCasesTitle', { count: priorityCases.length })}
              </h2>
              <p className="text-xs text-slate-500">{t('supervisor.priorityCasesSubtitle')}</p>
            </div>
          </div>
          {priorityCases.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t('supervisor.noPriorityCases')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {priorityCases.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedRecord(c)}
                    className="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            c.priority === 'High'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {c.priority}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">{c.patientName}</span>
                        <span className="text-xs text-slate-500">· {c.villageName}</span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-amber-900">{c.reason}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {t('supervisor.labelWorker')}: {c.workerName}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-brand-700">{t('supervisor.open')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                {t('supervisor.workerActivityTitle', { count: workers.length })}
              </h2>
              <p className="text-xs text-slate-500">{t('supervisor.workerActivitySubtitle')}</p>
            </div>
            <Link to="/workers" className="text-xs font-semibold text-brand-700 hover:underline">
              {t('supervisor.allWorkersLink')}
            </Link>
          </div>
          {workers.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t('supervisor.noWorkers')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {workers.map((w) => (
                <li key={w.workerId}>
                  <button
                    type="button"
                    onClick={() => setSelectedWorker(w)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {w.fullName}{' '}
                        <span className="text-xs font-normal text-slate-500">· {w.villageName}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {w.householdsRegistered} {t('supervisor.statHouseholds')} · {w.patientsRegistered} {t('supervisor.statPatients')} · {w.visitsCompleted} {t('workers.colVisitsDone')}
                      </p>
                    </div>
                    <div className="flex gap-1.5 text-[11px] font-semibold">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-brand-800">
                        {w.pendingFollowUps} {t('supervisor.statusPending')}
                      </span>
                      {w.overdueFollowUps > 0 && (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-red-800">
                          {w.overdueFollowUps} {t('supervisor.statusOverdue')}
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section ref={followUpSectionRef} className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            {t('supervisor.followUpManagementTitle', { count: filteredFollowUps.length })}
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              className="input w-auto py-1.5 text-xs"
              value={workerFilter}
              onChange={(e) => setWorkerFilter(e.target.value)}
              aria-label={t('supervisor.allWorkersFilter')}
            >
              <option value="all">{t('supervisor.allWorkersFilter')}</option>
              {workers.map((w) => (
                <option key={w.workerId} value={w.workerId}>
                  {w.fullName}
                </option>
              ))}
            </select>

            <select
              className="input w-auto py-1.5 text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label={t('supervisor.colStatus')}
            >
              <option value="all">{t('common.allStatuses')}</option>
              <option value="Overdue">{t('supervisor.statusOverdue')}</option>
              <option value="Pending">{t('supervisor.statusPending')}</option>
              <option value="Completed">{t('supervisor.statusCompleted')}</option>
            </select>

            <input
              type="date"
              className="input w-auto py-1.5 text-xs"
              value={dueDateFilter}
              onChange={(e) => setDueDateFilter(e.target.value)}
              aria-label={t('supervisor.colDueDate')}
            />
          </div>
        </div>

        {filteredFollowUps.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">{t('supervisor.noFollowUpsMatch')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">{t('supervisor.colPatientHousehold')}</th>
                  <th className="px-4 py-3">{t('supervisor.colVillage')}</th>
                  <th className="px-4 py-3">{t('supervisor.colWorker')}</th>
                  <th className="px-4 py-3">{t('supervisor.colDueDate')}</th>
                  <th className="px-4 py-3">{t('supervisor.colStatus')}</th>
                  <th className="px-5 py-3 text-right">{t('supervisor.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFollowUps.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{f.patientName}</p>
                      <p className="text-xs text-slate-500">{f.householdHead}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{f.villageName}</td>
                    <td className="px-4 py-3 text-slate-600">{f.workerName}</td>
                    <td className="px-4 py-3 text-slate-600">{f.due_date || '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          f.effectiveStatus === 'Overdue'
                            ? 'bg-red-100 text-red-800'
                            : f.effectiveStatus === 'Completed'
                              ? 'bg-brand-50 text-brand-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {f.effectiveStatus}
                        {f.overdueDays > 0 ? ` (${f.overdueDays}d)` : ''}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedRecord({
                            recordType: 'followup',
                            patientName: f.patientName,
                            healthCategory: f.healthCategory,
                            householdHead: f.householdHead,
                            villageName: f.villageName,
                            workerName: f.workerName,
                            dueDate: f.due_date,
                            status: f.effectiveStatus,
                            reason: f.overdueDays > 0 ? `${t('supervisor.statusOverdue')} (${f.overdueDays}d)` : f.reason,
                            notes: f.notes,
                          })
                        }
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        {t('supervisor.view')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedWorker && (
        <Modal
          title={t('supervisor.workerModalTitle', { name: selectedWorker.fullName })}
          onClose={() => setSelectedWorker(null)}
        >
          <div className="space-y-3 text-sm">
            <p className="text-xs text-slate-500">
              {t('workers.assignedVillage')}: <strong>{selectedWorker.villageName}</strong> ·{' '}
              <strong className="uppercase">{selectedWorker.role}</strong> ·{' '}
              <strong>{selectedWorker.isActive ? t('workers.active') : t('workers.inactive')}</strong>
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-500">{t('workers.householdsRegistered')}</span>
                <p className="mt-1 text-lg font-bold text-slate-900">{selectedWorker.householdsRegistered}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-500">{t('workers.patientsRegistered')}</span>
                <p className="mt-1 text-lg font-bold text-slate-900">{selectedWorker.patientsRegistered}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-500">{t('workers.visitsCompleted')}</span>
                <p className="mt-1 text-lg font-bold text-brand-700">{selectedWorker.visitsCompleted}</p>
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
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setWorkerFilter(selectedWorker.workerId)
                  setSelectedWorker(null)
                  followUpSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="btn-primary py-2 text-xs"
              >
                {t('supervisor.filterByWorkerBtn')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {selectedRecord && (
        <Modal title={t('supervisor.recordModalTitle')} onClose={() => setSelectedRecord(null)}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">{t('supervisor.labelPatient')}</dt>
              <dd className="font-semibold text-slate-900">{selectedRecord.patientName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t('supervisor.labelCategory')}</dt>
              <dd className="font-semibold text-slate-900">{selectedRecord.healthCategory}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t('supervisor.labelHousehold')}</dt>
              <dd className="font-semibold text-slate-900">{selectedRecord.householdHead}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t('supervisor.labelVillage')}</dt>
              <dd className="font-semibold text-slate-900">{selectedRecord.villageName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t('supervisor.labelWorker')}</dt>
              <dd className="font-semibold text-slate-900">{selectedRecord.workerName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t('supervisor.labelDate')}</dt>
              <dd className="font-semibold text-slate-900">{selectedRecord.dueDate || '—'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">{t('supervisor.labelReason')}</dt>
              <dd className="font-semibold text-amber-900">{selectedRecord.reason || '—'}</dd>
            </div>
            {selectedRecord.notes && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">{t('supervisor.labelNotes')}</dt>
                <dd className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">{selectedRecord.notes}</dd>
              </div>
            )}
          </dl>
        </Modal>
      )}
    </div>
  )
}
