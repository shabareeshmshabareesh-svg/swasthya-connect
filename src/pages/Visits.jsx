import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ClipboardList,
  Users,
  Home,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Mic,
  FileEdit,
} from 'lucide-react'
import Modal from '../components/Modal.jsx'
import StatCard from '../components/StatCard.jsx'
import VisitForm from '../components/VisitForm.jsx'
import ConversationalVoiceEntry from '../components/ConversationalVoiceEntry.jsx'
import { listVisits, saveVisit, deleteVisit, seedSampleVisits, VISIT_STATUSES } from '../db/visits.js'
import { saveFollowUp, getTodayDate } from '../db/followups.js'
import { listPatients } from '../db/patients.js'
import { listHouseholds } from '../db/households.js'
import { useLocale } from '../context/LocaleContext.jsx'
import { getHouseholdVoiceText } from '../i18n/householdVoiceTranslations.js'
import { getEntityVoiceText } from '../i18n/entityVoiceTranslations.js'
import {
  parseVisitSpeech,
  parseVisitSingleField,
  getMissingVisitFields,
} from '../services/entityVoiceParsers.js'

const EMPTY_VISIT_DRAFT = () => ({
  patientId: '',
  householdId: '',
  visitDate: getTodayDate(),
  visitType: '',
  status: '',
  observations: '',
  actionTaken: '',
  followUpDate: '',
})

const STATUS_BADGE = {
  Completed: 'bg-brand-50 text-brand-700',
  Scheduled: 'bg-accent-50 text-accent-600',
  'Follow-up Required': 'bg-amber-50 text-amber-700',
  Missed: 'bg-red-50 text-red-700',
}

export default function Visits() {
  const { locale, t } = useLocale()
  const lang = locale.language || 'en'
  const [visits, setVisits] = useState([])
  const [patients, setPatients] = useState([])
  const [households, setHouseholds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [editing, setEditing] = useState(null)
  const [modalMode, setModalMode] = useState('voice')
  const [voiceDraft, setVoiceDraft] = useState(EMPTY_VISIT_DRAFT)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = useCallback(async () => {
    try {
      const [visitRows, patientRows, householdRows] = await Promise.all([
        listVisits(),
        listPatients(),
        listHouseholds(),
      ])
      setVisits(visitRows)
      setPatients(patientRows)
      setHouseholds(householdRows)
      setError('')
    } catch {
      setError('Could not read saved visits on this device. Check that browser storage is allowed.')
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

  const recentVisits = useMemo(() => visits.slice(0, 3), [visits])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return visits.filter((v) => {
      if (statusFilter !== 'All' && v.status !== statusFilter) return false
      if (!q) return true
      const patientName = patientMap.get(v.patientId)?.fullName || ''
      const householdName = householdMap.get(v.householdId)?.headName || ''
      return patientName.toLowerCase().includes(q) || householdName.toLowerCase().includes(q)
    })
  }, [visits, query, statusFilter, patientMap, householdMap])

  const openNew = (mode = 'voice') => {
    setVoiceDraft(EMPTY_VISIT_DRAFT())
    setModalMode(mode)
    setEditing({})
  }

  const handleSave = async (data) => {
    try {
      const isEdit = Boolean(data.id)
      const saved = await saveVisit(data)
      if (!isEdit && data.createFollowUpFromVoice && data.followUpDate) {
        await saveFollowUp({
          patientId: saved.patientId,
          householdId: saved.householdId,
          visitId: saved.id,
          scheduledDate: data.followUpDate,
          reason: data.visitType || 'Follow-up check',
          notes: data.actionTaken || '',
          status: 'Pending',
        })
      }
      setEditing(null)
      await load()
      showNotice(isEdit ? t('visits.noticeUpdated') : t('visits.noticeRecorded'))
    } catch (err) {
      setError(err.message || 'Could not save visit.')
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteVisit(id)
      setConfirmDelete(null)
      await load()
      showNotice(t('visits.noticeDeleted'))
    } catch {
      setError('Could not delete visit.')
    }
  }

  const handleSeed = async () => {
    try {
      await seedSampleVisits(patients)
      await load()
      showNotice(t('visits.noticeSeeded'))
    } catch {
      setError('Could not load sample visits.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('visits.title')}</h1>
          <p className="text-sm text-slate-500">{t('common.savedCount', { count: visits.length })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => openNew('voice')}
            disabled={patients.length === 0}
          >
            <Mic size={18} aria-hidden /> {getHouseholdVoiceText(lang, 'voiceMode')}
          </button>
          <button
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => openNew('manual')}
            disabled={patients.length === 0}
            title={patients.length === 0 ? 'Register a patient first before recording a visit' : undefined}
          >
            <Plus size={18} aria-hidden /> {t('visits.record')}
          </button>
        </div>
      </div>

      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
          <CheckCircle2 size={16} aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* Summary & Recent visits */}
      <section className="grid gap-4 lg:grid-cols-3">
        <StatCard icon={ClipboardList} label={t('visits.total')} value={visits.length} hint={t('common.savedOnDevice')} />
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Clock size={17} className="text-accent-600" aria-hidden />
            <span>{t('visits.recent')}</span>
          </div>
          {recentVisits.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">No visits recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {recentVisits.map((v) => {
                const patient = patientMap.get(v.patientId)
                const household = householdMap.get(v.householdId)
                return (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900">{patient ? patient.fullName : 'Missing patient'}</span>
                      <span className="text-slate-400"> · {household ? household.headName : 'Missing household'}</span>
                      <p className="text-slate-500">{v.visitType} · {v.visitDate}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 font-semibold ${STATUS_BADGE[v.status] || 'bg-slate-100 text-slate-700'}`}>
                      {v.status}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Search & Filter */}
      {visits.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1 sm:max-w-md">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" aria-hidden />
            <input
              className="input pl-9"
              placeholder={t('visits.searchPlaceholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search visits"
            />
          </div>
          <select
            className="input w-full sm:w-52"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by visit status"
          >
            <option value="All">{t('common.allStatuses')}</option>
            {VISIT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">{t('visits.loading')}</p>
      ) : patients.length === 0 && visits.length === 0 && !error ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Users size={24} aria-hidden />
          </span>
          <h2 className="mt-4 font-semibold text-slate-900">{t('visits.needPatientTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('visits.needPatientDesc')}
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/patients" className="btn-primary">
              {t('visits.goToPatients')}
            </Link>
          </div>
        </div>
      ) : visits.length === 0 && !error ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <ClipboardList size={24} aria-hidden />
          </span>
          <h2 className="mt-4 font-semibold text-slate-900">{t('visits.emptyTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('visits.emptyDesc')}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button className="btn-primary" onClick={() => setEditing({})}>
              <Plus size={18} aria-hidden /> {t('visits.record')}
            </button>
            <button
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white"
              onClick={handleSeed}
            >
              {t('visits.loadSample')}
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="text-sm text-slate-500">No visits match the current search or status filter.</p>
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
                  <th className="px-4 py-3.5">Visit Date</th>
                  <th className="px-4 py-3.5">Visit Type</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Follow-up</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((v) => {
                  const patient = patientMap.get(v.patientId)
                  const household = householdMap.get(v.householdId)
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        {patient ? (
                          <p className="font-semibold text-slate-900">{patient.fullName}</p>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                            <AlertTriangle size={12} aria-hidden /> Missing patient
                          </span>
                        )}
                        {v.observations && (
                          <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-400">{v.observations}</p>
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
                          {v.visitDate}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-700">{v.visitType}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[v.status] || 'bg-slate-100 text-slate-700'}`}>
                          {v.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {v.followUpDate || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => setEditing(v)}
                            aria-label={`Edit visit for ${patient ? patient.fullName : 'patient'}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(v)}
                            aria-label={`Delete visit for ${patient ? patient.fullName : 'patient'}`}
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
        <Modal title={editing.id ? t('visits.edit') : t('visits.record')} onClose={() => setEditing(null)}>
          {!editing.id && (
            <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Registration mode">
              <button
                type="button"
                role="tab"
                aria-selected={modalMode === 'voice'}
                onClick={() => setModalMode('voice')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  modalMode === 'voice' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Mic size={14} aria-hidden />
                <span>{getHouseholdVoiceText(lang, 'voiceMode')}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modalMode === 'manual'}
                onClick={() => setModalMode('manual')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  modalMode === 'manual' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileEdit size={14} aria-hidden />
                <span>{getHouseholdVoiceText(lang, 'manualMode')}</span>
              </button>
            </div>
          )}

          {!editing.id && modalMode === 'voice' ? (
            <ConversationalVoiceEntry
              form={voiceDraft}
              setForm={setVoiceDraft}
              requiredFields={[
                { key: 'patientId', label: t('visits.form.patient') },
                { key: 'visitDate', label: t('visits.form.visitDate') },
                { key: 'visitType', label: t('visits.form.visitType') },
                { key: 'observations', label: t('visits.form.observations') },
                { key: 'actionTaken', label: t('visits.form.actionTaken') },
                { key: 'status', label: t('visits.form.status') },
              ]}
              getMissingFields={getMissingVisitFields}
              getQuestion={(field, hasCaptured) =>
                getEntityVoiceText(lang, hasCaptured || field !== 'patientId' ? `visit_ask_${field}` : 'visit_initialPrompt')
              }
              getReadback={(f) =>
                getEntityVoiceText(lang, 'visit_readback', {
                  patientName: patientMap.get(f.patientId)?.fullName || '',
                  visitDate: f.visitDate,
                  visitType: f.visitType,
                  status: f.status,
                  observations: f.observations,
                  actionTaken: f.actionTaken,
                })
              }
              parseTranscript={(raw, currentField) => {
                const multi = parseVisitSpeech(raw, patients)
                let updates = { ...multi }
                if (currentField && !updates[currentField]) {
                  updates = { ...updates, ...parseVisitSingleField(currentField, raw, patients) }
                }
                return { updates }
              }}
              renderFieldHelper={(field, f, setF) =>
                field === 'patientId' ? (
                  <select
                    className="input"
                    value={f.patientId}
                    onChange={(e) => {
                      const p = patientMap.get(e.target.value)
                      setF({ ...f, patientId: e.target.value, householdId: p?.householdId || '' })
                    }}
                    aria-label={t('visits.form.patient')}
                  >
                    <option value="">Select a patient…</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.age} yrs, {p.gender})
                      </option>
                    ))}
                  </select>
                ) : null
              }
              renderSummary={(f) => (
                <dl className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-slate-500">{t('visits.form.patient')}</dt>
                    <dd className="font-semibold text-slate-900">{patientMap.get(f.patientId)?.fullName || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('visits.form.visitDate')}</dt>
                    <dd className="font-semibold text-slate-900">{f.visitDate}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('visits.form.visitType')}</dt>
                    <dd className="font-semibold text-slate-900">{f.visitType}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('visits.form.status')}</dt>
                    <dd className="font-semibold text-slate-900">{f.status}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">{t('visits.form.observations')}</dt>
                    <dd className="text-slate-800">{f.observations}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">{t('visits.form.actionTaken')}</dt>
                    <dd className="text-slate-800">{f.actionTaken}</dd>
                  </div>
                  {f.followUpDate && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-slate-500">{t('visits.form.followUpDate')}</dt>
                      <dd className="font-semibold text-brand-700">{f.followUpDate} (will also schedule follow-up)</dd>
                    </div>
                  )}
                </dl>
              )}
              onConfirmSave={(f) =>
                handleSave({
                  ...f,
                  observations: f.observations.trim(),
                  actionTaken: f.actionTaken.trim(),
                  createFollowUpFromVoice: Boolean(f.followUpDate),
                })
              }
              onEditManually={() => setModalMode('manual')}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <VisitForm
              initial={
                editing.id
                  ? editing
                  : {
                      ...voiceDraft,
                      visitType: voiceDraft.visitType || 'Home Visit',
                      status: voiceDraft.status || 'Completed',
                    }
              }
              patients={patients}
              households={households}
              onSave={handleSave}
              onCancel={() => setEditing(null)}
            />
          )}
        </Modal>
      )}

      {confirmDelete && (
        <Modal title={t('visits.deleteTitle')} onClose={() => setConfirmDelete(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Are you sure you want to delete the visit for{' '}
              <span className="font-semibold text-slate-900">
                {patientMap.get(confirmDelete.patientId)?.fullName || 'this patient'}
              </span>{' '}
              on <span className="font-semibold text-slate-900">{confirmDelete.visitDate}</span>? This action cannot be undone.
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
                {t('visits.deleteTitle')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
