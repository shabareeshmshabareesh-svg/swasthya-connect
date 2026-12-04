import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Users, Home, Phone, HeartPulse, AlertTriangle, Mic, FileEdit } from 'lucide-react'
import Modal from '../components/Modal.jsx'
import StatCard from '../components/StatCard.jsx'
import PatientForm from '../components/PatientForm.jsx'
import ConversationalVoiceEntry from '../components/ConversationalVoiceEntry.jsx'
import { listPatients, savePatient, deletePatient, seedSamplePatients, HEALTH_CATEGORIES } from '../db/patients.js'
import { listHouseholds } from '../db/households.js'
import { useLocale } from '../context/LocaleContext.jsx'
import { getHouseholdVoiceText } from '../i18n/householdVoiceTranslations.js'
import { getEntityVoiceText } from '../i18n/entityVoiceTranslations.js'
import {
  parsePatientSpeech,
  parsePatientSingleField,
  getMissingPatientFields,
} from '../services/entityVoiceParsers.js'

const EMPTY_PATIENT_DRAFT = {
  fullName: '',
  age: '',
  gender: '',
  healthCategory: '',
  householdId: '',
  phoneNumber: '',
  dateOfBirth: '',
  address: '',
  notes: '',
}

export default function Patients() {
  const { locale, t } = useLocale()
  const lang = locale.language || 'en'
  const [patients, setPatients] = useState([])
  const [households, setHouseholds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // null = closed, {} = new, record = edit
  const [modalMode, setModalMode] = useState('voice')
  const [voiceDraft, setVoiceDraft] = useState(EMPTY_PATIENT_DRAFT)
  const [confirmDelete, setConfirmDelete] = useState(null) // null = closed, patient record = confirm

  const load = useCallback(async () => {
    try {
      const [patientRows, householdRows] = await Promise.all([listPatients(), listHouseholds()])
      setPatients(patientRows)
      setHouseholds(householdRows)
      setError('')
    } catch {
      setError('Could not read saved patients on this device. Check that browser storage is allowed.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const householdMap = useMemo(() => {
    const map = new Map()
    households.forEach((h) => map.set(h.id, h))
    return map
  }, [households])

  const categoryCounts = useMemo(() => {
    const counts = new Map()
    HEALTH_CATEGORIES.forEach((cat) => counts.set(cat, 0))
    patients.forEach((p) => {
      const cat = p.healthCategory || 'General'
      counts.set(cat, (counts.get(cat) || 0) + 1)
    })
    return Array.from(counts.entries()).filter(([, count]) => count > 0)
  }, [patients])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return patients
    return patients.filter((p) => {
      const householdName = householdMap.get(p.householdId)?.headName || ''
      return p.fullName?.toLowerCase().includes(q) || householdName.toLowerCase().includes(q)
    })
  }, [patients, query, householdMap])

  const openNew = (mode = 'voice') => {
    setVoiceDraft(EMPTY_PATIENT_DRAFT)
    setModalMode(mode)
    setEditing({})
  }

  const handleSave = async (data) => {
    await savePatient(data)
    setEditing(null)
    load()
  }

  const handleDelete = async (id) => {
    await deletePatient(id)
    setConfirmDelete(null)
    load()
  }

  const handleSeed = async () => {
    await seedSamplePatients(households)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('patients.title')}</h1>
          <p className="text-sm text-slate-500">{t('common.savedCount', { count: patients.length })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => openNew('voice')}
            disabled={households.length === 0}
          >
            <Mic size={18} aria-hidden /> {getHouseholdVoiceText(lang, 'voiceMode')}
          </button>
          <button
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => openNew('manual')}
            disabled={households.length === 0}
            title={households.length === 0 ? 'Add a household first before registering a patient' : undefined}
          >
            <Plus size={18} aria-hidden /> {t('patients.add')}
          </button>
        </div>
      </div>

      {/* A. Patient overview */}
      <section className="grid gap-4 lg:grid-cols-3">
        <StatCard icon={Users} label={t('patients.total')} value={patients.length} hint={t('common.savedOnDevice')} />
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <HeartPulse size={18} className="text-accent-600" aria-hidden />
            <span>{t('patients.byCategory')}</span>
          </div>
          {categoryCounts.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">No patients registered yet.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {categoryCounts.map(([category, count]) => (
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
        </div>
      </section>

      {/* C. Search */}
      {patients.length > 0 && (
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" aria-hidden />
          <input
            className="input pl-9"
            placeholder={t('patients.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search patients"
          />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">{t('patients.loading')}</p>
      ) : households.length === 0 && patients.length === 0 && !error ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Home size={24} aria-hidden />
          </span>
          <h2 className="mt-4 font-semibold text-slate-900">{t('patients.needHouseholdTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('patients.needHouseholdDesc')}
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/households" className="btn-primary">
              {t('patients.goToHouseholds')}
            </Link>
          </div>
        </div>
      ) : patients.length === 0 && !error ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Users size={24} aria-hidden />
          </span>
          <h2 className="mt-4 font-semibold text-slate-900">{t('patients.emptyTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('patients.emptyDesc')}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button className="btn-primary" onClick={() => setEditing({})}>
              <Plus size={18} aria-hidden /> {t('patients.add')}
            </button>
            <button
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white"
              onClick={handleSeed}
            >
              {t('patients.loadSample')}
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-500">No patients match “{query}”.</p>
      ) : (
        /* B. Patient listing */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Age / Gender</th>
                  <th className="px-4 py-3.5">Health Category</th>
                  <th className="px-4 py-3.5">Household</th>
                  <th className="px-4 py-3.5">Phone</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const household = householdMap.get(p.householdId)
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{p.fullName}</p>
                        {p.address && <p className="mt-0.5 text-xs text-slate-400">{p.address}</p>}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {p.age} yrs · {p.gender}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-600">
                          {p.healthCategory}
                        </span>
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
                        {p.phoneNumber ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone size={13} className="text-slate-400" aria-hidden />
                            {p.phoneNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => setEditing(p)}
                            aria-label={`Edit ${p.fullName}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(p)}
                            aria-label={`Delete ${p.fullName}`}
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
        <Modal title={editing.id ? t('patients.edit') : t('patients.add')} onClose={() => setEditing(null)}>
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
                { key: 'fullName', label: t('patients.form.fullName') },
                { key: 'age', label: t('patients.form.age') },
                { key: 'gender', label: t('patients.form.gender') },
                { key: 'healthCategory', label: t('patients.form.healthCategory') },
                { key: 'householdId', label: t('patients.form.household') },
              ]}
              getMissingFields={getMissingPatientFields}
              getQuestion={(field, hasCaptured) =>
                getEntityVoiceText(lang, hasCaptured || field !== 'fullName' ? `patient_ask_${field}` : 'patient_initialPrompt')
              }
              getReadback={(f) =>
                getEntityVoiceText(lang, 'patient_readback', {
                  fullName: f.fullName,
                  age: f.age,
                  gender: f.gender,
                  healthCategory: f.healthCategory,
                  householdName: householdMap.get(f.householdId)?.headName || '',
                })
              }
              parseTranscript={(raw, currentField) => {
                const multi = parsePatientSpeech(raw, households)
                let updates = { ...multi }
                if (currentField && (updates[currentField] === undefined || updates[currentField] === '')) {
                  updates = { ...updates, ...parsePatientSingleField(currentField, raw, households) }
                }
                return { updates }
              }}
              renderFieldHelper={(field, f, setF) =>
                field === 'householdId' ? (
                  <select
                    className="input"
                    value={f.householdId}
                    onChange={(e) => setF({ ...f, householdId: e.target.value })}
                    aria-label={t('patients.form.household')}
                  >
                    <option value="">Select a household…</option>
                    {households.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.headName} — {h.village}
                      </option>
                    ))}
                  </select>
                ) : null
              }
              renderSummary={(f) => (
                <dl className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-slate-500">{t('patients.form.fullName')}</dt>
                    <dd className="font-semibold text-slate-900">{f.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('patients.form.age')}</dt>
                    <dd className="font-semibold text-slate-900">{f.age}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('patients.form.gender')}</dt>
                    <dd className="font-semibold text-slate-900">{f.gender}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('patients.form.healthCategory')}</dt>
                    <dd className="font-semibold text-slate-900">{f.healthCategory}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">{t('patients.form.household')}</dt>
                    <dd className="font-semibold text-slate-900">
                      {householdMap.get(f.householdId)?.headName || '—'}
                    </dd>
                  </div>
                </dl>
              )}
              onConfirmSave={(f) =>
                handleSave({
                  ...f,
                  fullName: f.fullName.trim(),
                  age: Number(f.age),
                  phoneNumber: (f.phoneNumber || '').trim(),
                  address: (f.address || '').trim(),
                  notes: (f.notes || '').trim(),
                })
              }
              onEditManually={() => setModalMode('manual')}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <PatientForm
              initial={
                editing.id
                  ? editing
                  : {
                      ...voiceDraft,
                      gender: voiceDraft.gender || 'Female',
                      healthCategory: voiceDraft.healthCategory || 'General',
                    }
              }
              households={households}
              onSave={handleSave}
              onCancel={() => setEditing(null)}
            />
          )}
        </Modal>
      )}

      {confirmDelete && (
        <Modal title={t('patients.deleteTitle')} onClose={() => setConfirmDelete(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <span className="font-semibold text-slate-900">{confirmDelete.fullName}</span>? This action cannot be undone.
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
                {t('patients.deleteTitle')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
