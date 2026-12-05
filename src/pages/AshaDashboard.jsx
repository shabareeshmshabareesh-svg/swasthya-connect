import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Home, Users, ClipboardList, CalendarClock, Clock } from 'lucide-react'
import StatCard from '../components/StatCard.jsx'
import ConnectionStatus from '../components/ConnectionStatus.jsx'
import SyncStatusBadge from '../components/SyncStatusBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'
import { countHouseholds, listHouseholds } from '../db/households.js'
import { countPatients, listPatients } from '../db/patients.js'
import { countVisits, getRecentVisits, listVisits } from '../db/visits.js'
import { listFollowUps, getTodayDate } from '../db/followups.js'
import { buildRecentActivities } from '../services/ashaWorkflowService.js'

const STATUS_BADGE = {
  Completed: 'bg-brand-50 text-brand-700',
  Scheduled: 'bg-accent-50 text-accent-600',
  'Follow-up Required': 'bg-amber-50 text-amber-700',
  Missed: 'bg-red-50 text-red-700',
}

const FOLLOWUP_BADGE = {
  Pending: 'bg-accent-50 text-accent-600',
  Overdue: 'bg-red-50 text-red-700',
  Completed: 'bg-brand-50 text-brand-700',
  Cancelled: 'bg-slate-100 text-slate-600',
}

export default function AshaDashboard() {
  const { user } = useAuth()
  const { t } = useLocale()
  const [households, setHouseholds] = useState(null)
  const [patients, setPatients] = useState(null)
  const [visits, setVisits] = useState(null)
  const [followUps, setFollowUps] = useState(null)
  const [recentVisits, setRecentVisits] = useState([])
  const [allVisits, setAllVisits] = useState([])
  const [patientRows, setPatientRows] = useState([])
  const [householdRows, setHouseholdRows] = useState([])

  useEffect(() => {
    countHouseholds().then(setHouseholds).catch(() => {})
    countPatients().then(setPatients).catch(() => {})
    countVisits().then(setVisits).catch(() => {})
    Promise.all([getRecentVisits(4), listVisits(), listPatients(), listHouseholds(), listFollowUps()])
      .then(([v, av, p, h, f]) => {
        setRecentVisits(v)
        setAllVisits(av)
        setPatientRows(p)
        setHouseholdRows(h)
        setFollowUps(f)
      })
      .catch(() => {})
  }, [])

  const recentActivityFeed = useMemo(
    () =>
      buildRecentActivities({
        households: householdRows,
        patients: patientRows,
        visits: allVisits,
        followUps: followUps || [],
        limit: 6,
      }),
    [householdRows, patientRows, allVisits, followUps]
  )

  const patientMap = useMemo(() => new Map(patientRows.map((p) => [p.id, p])), [patientRows])
  const householdMap = useMemo(() => new Map(householdRows.map((h) => [h.id, h])), [householdRows])

  const followUpSummary = useMemo(() => {
    if (!followUps) return { pendingCount: null, overdue: [], upcoming: [], highlight: [] }
    const today = getTodayDate()
    const overdue = followUps.filter((f) => f.status === 'Overdue')
    const upcoming = followUps.filter((f) => f.status === 'Pending' && f.scheduledDate >= today)
    const pendingCount = followUps.filter((f) => f.status === 'Pending').length
    const dueTodayCount = followUps.filter((f) => f.status === 'Pending' && f.scheduledDate === today).length
    const highlight = [...overdue, ...upcoming].slice(0, 4)
    return { pendingCount, dueTodayCount, overdue, upcoming, highlight }
  }, [followUps])

  return (
    <div className="space-y-6">
      <section className="card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-brand-800 to-brand-600 p-6 text-white">
        <div>
          <h1 className="text-2xl font-bold">{t('dashboard.welcome', { name: user.name })}</h1>
          <p className="mt-1 text-sm text-brand-100">
            {t('dashboard.visitsPlanned', { count: (followUpSummary.dueTodayCount || 0) + (followUpSummary.overdue?.length || 0) })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ConnectionStatus />
          <SyncStatusBadge />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Home} label={t('dashboard.totalHouseholds')} value={households ?? '–'} hint={t('common.savedOnDevice')} />
        <StatCard icon={Users} label={t('dashboard.registeredPatients')} value={patients ?? '–'} hint={t('common.savedOnDevice')} />
        <StatCard icon={ClipboardList} label={t('dashboard.totalVisits')} value={visits ?? '–'} hint={t('common.savedOnDevice')} />
        <StatCard icon={CalendarClock} label={t('dashboard.pendingFollowUps')} value={followUpSummary.pendingCount ?? '–'} hint={t('common.savedOnDevice')} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">{t('dashboard.recentVisits')}</h2>
            <Link to="/visits" className="text-xs font-semibold text-brand-700 hover:underline">
              {t('common.viewAll')}
            </Link>
          </div>
          {recentVisits.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">{t('dashboard.noVisitsYet')}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recentVisits.map((v) => {
                const patient = patientMap.get(v.patientId)
                const household = householdMap.get(v.householdId)
                return (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {patient ? patient.fullName : t('common.missingPatient')}
                        <span className="font-normal text-slate-400"> · {household ? household.headName : t('common.missingHousehold')}</span>
                      </p>
                      <p className="text-xs text-slate-500">{v.visitType} · {v.visitDate}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[v.status] || 'bg-slate-100 text-slate-700'}`}>
                      {v.status}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">{t('dashboard.followUpsOverview')}</h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                {t('dashboard.overdue', { count: followUpSummary.overdue.length })}
              </span>
              <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-600">
                {t('dashboard.upcoming', { count: followUpSummary.upcoming.length })}
              </span>
              <Link to="/follow-ups" className="text-xs font-semibold text-brand-700 hover:underline">
                {t('common.viewAll')}
              </Link>
            </div>
          </div>
          {followUpSummary.highlight.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">{t('dashboard.noFollowUpsYet')}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {followUpSummary.highlight.map((f) => {
                const patient = patientMap.get(f.patientId)
                const household = householdMap.get(f.householdId)
                return (
                  <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {patient ? patient.fullName : t('common.missingPatient')}
                        <span className="font-normal text-slate-400"> · {household ? household.headName : t('common.missingHousehold')}</span>
                      </p>
                      <p className="text-xs text-slate-500">{f.reason} · {f.scheduledDate}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${FOLLOWUP_BADGE[f.status] || 'bg-slate-100 text-slate-700'}`}>
                      {f.status}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Real IndexedDB-backed Recent Activities */}
      <section className="card p-6">
        <h2 className="font-semibold text-slate-900">{t('dashboard.recentActivities')}</h2>
        {recentActivityFeed.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No field activities recorded on this device yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {recentActivityFeed.map((act) => (
              <li key={act.id} className="flex items-start justify-between gap-3 py-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                    <Clock size={15} aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{act.title}</p>
                    {act.detail && <p className="text-xs text-slate-500">{act.detail}</p>}
                  </div>
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {new Date(act.timestamp).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
