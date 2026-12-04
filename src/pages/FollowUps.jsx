import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  Home,
  Calendar,
  AlertTriangle,
} from 'lucide-react'
import Modal from '../components/Modal.jsx'
import StatCard from '../components/StatCard.jsx'
import FollowUpForm from '../components/FollowUpForm.jsx'
import {
  listFollowUps,
  saveFollowUp,
  deleteFollowUp,
  seedSampleFollowUps,
  FOLLOWUP_STATUSES,
  getTodayDate,
} from '../db/followups.js'
import { listPatients } from '../db/patients.js'
import { listHouseholds } from '../db/households.js'
import { listVisits } from '../db/visits.js'
import { useLocale } from '../context/LocaleContext.jsx'

const STATUS_BADGE = {
  Pending: 'bg-accent-50 text-accent-600',
  Completed: 'bg-brand-50 text-brand-700',
  Overdue: 'bg-red-50 text-red-700',
  Cancelled: 'bg-slate-100 text-slate-600',
}

export default function FollowUps() {
  const { t } = useLocale()
  const [followUps, setFollowUps] = useState([])
  const [patients, setPatients] = useState([])
  const [households, setHouseholds] = useState([])
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = useCallback(async () => {
    try {
      const [followUpRows, patientRows, householdRows, visitRows] = await Promise.all([
        listFollowUps(),
        listPatients(),
        listHouseholds(),
        listVisits(),
      ])
      setFollowUps(followUpRows)
      setPatients(patientRows)
      setHouseholds(householdRows)
      setVisits(visitRows)
      setError('')
    } catch {
      setError('Could not read saved follow-ups on this device. Check that browser storage is allowed.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const showNotice = (msg) => {
    setNotice(msg)
    setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 3500)
  }

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients])
  const householdMap = useMemo(() => new Map(households.map((h) => [h.id, h])), [households])
  const visitMap = useMemo(() => new Map(visits.map((v) => [v.id, v])), [visits])

  const today = getTodayDate()

  const summary = useMemo(() => {
    let pending = 0
    let completed = 0
    let overdue = 0
    const upcomingList = []
    followUps.forEach((f) => {
      if (f.status === 'Pending') {
        pending += 1
        if (f.scheduledDate >= today) upcomingList.push(f)
      } else if (f.status === 'Completed') {
        completed += 1
      } else if (f.status === 'Overdue') {
        overdue += 1
      }
    })
    return {
      total: followUps.length,
      pending,
      completed,
      overdue,
      upcomingList,
    }
  }, [followUps, today])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return followUps.filter((f) => {
      if (statusFilter !== 'All' && f.status !== statusFilter) return false
      if (!q) return true
      const patientName = patientMap.get(f.patientId)?.fullName || ''
      const householdName = householdMap.get(f.householdId)?.headName || ''
      return patientName.toLowerCase().includes(q) || householdName.toLowerCase().includes(q)
    })
  }, [followUps, query, statusFilter, patientMap, householdMap])

  const handleSave = async (data) => {
    try {
      const isEdit = Boolean(data.id)
      await saveFollowUp(data)
      setEditing(null)
      await load()
      showNotice(isEdit ? t('followups.noticeUpdated') : t('followups.noticeScheduled'))
    } catch (err) {
      setError(err.message || 'Could not save follow-up.')
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteFollowUp(id)
      setConfirmDelete(null)
      await load()
      showNotice(t('followups.noticeDeleted'))
    } catch {
      setError('Could not delete follow-up.')
    }
  }

  const handleSeed = async () => {
    try {
      await seedSampleFollowUps(patients, visits)
      await load()
      showNotice(t('followups.noticeSeeded'))
    } catch {
      setError('Could not load sample follow-ups.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('followups.title')}</h1>
          <p className="text-sm text-slate-500">{t('common.savedCount', { count: followUps.length })}</p>
        </div>
        <button
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => setEditing({})}
          disabled={patients.length === 0}
          title={patients.length === 0 ? 'Register a patient first before scheduling a follow-up' : undefined}
        >
          <Plus size={18} aria-hidden /> {t('followups.schedule')}
        </button>
      </div>

      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
          <CheckCircle2 size={16} aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* Summary stats */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarCheck} label={t('followups.total')} value={summary.total} hint={t('common.savedOnDevice')} />
        <StatCard icon={Clock} label={t('followups.pending')} value={summary.pending} hint="Scheduled & active" />
        <StatCard icon={AlertCircle} label={t('followups.overdue')} value={summary.overdue} hint="Past scheduled date" />
        <StatCard icon={CheckCircle2} label={t('followups.completed')} value={summary.completed} hint="Finished visits" />
      </section>

      {/* Upcoming follow-ups */}
      {summary.upcomingList.length > 0 && (
        <section className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Calendar size={17} className="text-accent-600" aria-hidden />
              <span>{t('followups.upcoming', { count: summary.upcomingList.length })}</span>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-slate-100">
            {summary.upcomingList.slice(0, 4).map((f) => {
              const patient = patientMap.get(f.patientId)
              const household = householdMap.get(f.householdId)
              return (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-900">{patient ? patient.fullName : 'Missing patient'}</span>
                    <span className="text-slate-400"> · {household ? household.headName : 'Missing household'}</span>
                    <p className="text-slate-500">{f.reason}</p>
                  </div>
                  <span className="rounded-full bg-accent-50 px-2.5 py-0.5 font-semibold text-accent-600">
                    {f.scheduledDate}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Search & Filter */}
      {followUps.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1 sm:max-w-md">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" aria-hidden />
            <input
              className="input pl-9"
              placeholder={t('followups.searchPlaceholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search follow-ups"
            />
          </div>
          <select
            className="input w-full sm:w-52"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by follow-up status"
          >
            <option value="All">{t('common.allStatuses')}</option>
            {FOLLOWUP_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">{t('followups.loading')}</p>
      ) : patients.length === 0 && followUps.length === 0 && !error ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Users size={24} aria-hidden />
          </span>
          <h2 className="mt-4 font-semibold text-slate-900">{t('followups.needPatientTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('followups.needPatientDesc')}
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/patients" className="btn-primary">
              {t('visits.goToPatients')}
            </Link>
          </div>
        </div>
      ) : followUps.length === 0 && !error ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <CalendarCheck size={24} aria-hidden />
          </span>
          <h2 className="mt-4 font-semibold text-slate-900">{t('followups.emptyTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('followups.emptyDesc')}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button className="btn-primary" onClick={() => setEditing({})}>
              <Plus size={18} aria-hidden /> {t('followups.schedule')}
            </button>
            <button
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white"
              onClick={handleSeed}
            >
              {t('followups.loadSample')}
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="text-sm text-slate-500">No follow-ups match the current search or status filter.</p>
          <button
            type="button"
            onClick={() => { setQuery(''); setStatusFilter('All') }}
            className="mt-3 text-sm font-semibold text-brand-700 hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Household</th>
                  <th className="px-4 py-3.5">Scheduled Date</th>
                  <th className="px-4 py-3.5">Reason</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((f) => {
                  const patient = patientMap.get(f.patientId)
                  const household = householdMap.get(f.householdId)
                  const linkedVisit = f.visitId ? visitMap.get(f.visitId) : null
                  return (
                    <tr key={f.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        {patient ? (
                          <p className="font-semibold text-slate-900">{patient.fullName}</p>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                            <AlertTriangle size={12} aria-hidden /> Missing patient
                          </span>
                        )}
                        {linkedVisit && (
                          <p className="mt-0.5 text-xs text-slate-400">
                            Visit: {linkedVisit.visitDate} ({linkedVisit.visitType})
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {household ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-700">
                            <Home size={14} className="text-brand-600" aria-hidden />
                            <span>{household.headName}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                            <AlertTriangle size={12} aria-hidden /> Missing household
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={13} className="text-slate-400" aria-hidden />
                          {f.scheduledDate}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">{f.reason}</p>
                        {f.notes && <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-400">{f.notes}</p>}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[f.status] || 'bg-slate-100 text-slate-700'}`}>
                          {f.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => setEditing(f)}
                            aria-label={`Edit follow-up for ${patient ? patient.fullName : 'patient'}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(f)}
                            aria-label={`Delete follow-up for ${patient ? patient.fullName : 'patient'}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? t('followups.edit') : t('followups.schedule')} onClose={() => setEditing(null)}>
          <FollowUpForm
            initial={editing}
            patients={patients}
            households={households}
            visits={visits}
            existingFollowUps={followUps}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {confirmDelete && (
        <Modal title={t('followups.deleteTitle')} onClose={() => setConfirmDelete(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Are you sure you want to delete the follow-up for{' '}
              <span className="font-semibold text-slate-900">
                {patientMap.get(confirmDelete.patientId)?.fullName || 'this patient'}
              </span>{' '}
              scheduled on <span className="font-semibold text-slate-900">{confirmDelete.scheduledDate}</span>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDelete.id)}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                {t('followups.deleteTitle')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
