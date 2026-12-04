import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  Mic,
  MicOff,
  WifiOff,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Home,
  FileEdit,
  Loader2,
  CalendarPlus,
  ClipboardList,
  HeartHandshake,
} from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import { LANGUAGES } from '../i18n/regions.js'
import { useOnline } from '../components/ConnectionStatus.jsx'
import FormField from '../components/FormField.jsx'
import GovernmentBenefitsChat from '../components/GovernmentBenefitsChat.jsx'
import { useSpeechInput } from '../hooks/useSpeechInput.js'
import { extractVisitFromNote } from '../services/visitAiService.js'
import { listPatients } from '../db/patients.js'
import { listHouseholds } from '../db/households.js'
import { saveVisit, VISIT_TYPES, VISIT_STATUSES } from '../db/visits.js'
import { saveFollowUp } from '../db/followups.js'

const TODAY = () => new Date().toISOString().slice(0, 10)

const EMPTY_DRAFT = () => ({
  patientId: '',
  householdId: '',
  visitDate: TODAY(),
  visitType: 'Home Visit',
  status: 'Completed',
  observations: '',
  healthEducation: '',
  referralInfo: '',
  additionalNotes: '',
  createFollowUp: false,
  followUpDate: '',
  followUpReason: '',
})

export default function SwasthyaAi() {
  const { locale, updateLocale, t } = useLocale()
  const online = useOnline()
  const [mode, setMode] = useState('field') // 'field' = AI Field Assistant, 'sahayak' = Swasthya Sahayak

  const [patients, setPatients] = useState([])
  const [households, setHouseholds] = useState([])
  const [note, setNote] = useState('')
  const [processing, setProcessing] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiMeta, setAiMeta] = useState(null) // { patientName, householdHint, uncertainFields }
  const [draft, setDraft] = useState(null) // null until AI extraction or Manual entry is opened
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [pRows, hRows] = await Promise.all([listPatients(), listHouseholds()])
      setPatients(pRows)
      setHouseholds(hRows)
    } catch {
      setAiError('Could not read local patients or households from IndexedDB.')
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const appendTranscript = useCallback((transcript) => {
    setNote((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript))
  }, [])

  const speech = useSpeechInput({
    language: locale.language,
    onTranscript: appendTranscript,
  })

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients])
  const householdMap = useMemo(() => new Map(households.map((h) => [h.id, h])), [households])

  const selectedPatient = draft ? patientMap.get(draft.patientId) : null
  const resolvedHouseholdId = selectedPatient ? selectedPatient.householdId : draft?.householdId
  const selectedHousehold = resolvedHouseholdId ? householdMap.get(resolvedHouseholdId) : null

  const openManualDraft = () => {
    setAiError('')
    setAiMeta(null)
    setFormErrors({})
    setSavedNotice('')
    setDraft({
      ...EMPTY_DRAFT(),
      observations: note.trim(),
    })
  }

  const handleProcessAi = async () => {
    setAiError('')
    setSavedNotice('')
    setProcessing(true)
    try {
      const extracted = await extractVisitFromNote({
        note,
        language: locale.language,
        referenceDate: TODAY(),
      })

      setAiMeta({
        patientName: extracted.patientName,
        householdHint: extracted.householdHint,
        uncertainFields: extracted.uncertainFields,
      })

      setDraft({
        patientId: '', // Never auto-assume patient identity; worker must select explicitly
        householdId: '',
        visitDate: extracted.visitDate || TODAY(),
        visitType: extracted.visitPurpose || 'Home Visit',
        status: extracted.followUpRequired ? 'Follow-up Required' : 'Completed',
        observations: extracted.observations || note.trim(),
        healthEducation: extracted.healthEducation,
        referralInfo: extracted.referralInfo,
        additionalNotes: extracted.additionalNotes,
        createFollowUp: extracted.followUpRequired,
        followUpDate: extracted.suggestedFollowUpDate,
        followUpReason: extracted.followUpRequired
          ? extracted.visitPurpose || 'Follow-up check'
          : '',
      })
      setFormErrors({})
    } catch (err) {
      setAiError(err?.message || 'Could not process note with AI. Your original text is preserved.')
    } finally {
      setProcessing(false)
    }
  }

  const updateDraft = (k) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setDraft((prev) => ({ ...prev, [k]: val }))
  }

  const handlePatientSelect = (e) => {
    const patientId = e.target.value
    const p = patientMap.get(patientId)
    setDraft((prev) => ({
      ...prev,
      patientId,
      householdId: p?.householdId || '',
    }))
  }

  const validateDraft = () => {
    const e = {}
    if (!draft.patientId || !selectedPatient) {
      e.patientId = 'Please select an existing patient to link this visit.'
    } else if (!selectedHousehold) {
      e.patientId = 'Selected patient has no valid household.'
    }
    if (!draft.visitDate) e.visitDate = 'Enter the visit date.'
    if (!VISIT_TYPES.includes(draft.visitType)) e.visitType = 'Select a visit type.'
    if (!VISIT_STATUSES.includes(draft.status)) e.status = 'Select a status.'
    if (!draft.observations.trim()) e.observations = 'Observations are required.'

    const actionParts = [
      draft.healthEducation.trim() ? `Health education: ${draft.healthEducation.trim()}` : '',
      draft.referralInfo.trim() ? `Referral: ${draft.referralInfo.trim()}` : '',
      draft.additionalNotes.trim() ? `Notes: ${draft.additionalNotes.trim()}` : '',
    ].filter(Boolean)
    if (actionParts.length === 0) {
      e.healthEducation = 'Enter health education, referral, or action notes before saving.'
    }

    if (draft.createFollowUp) {
      if (!draft.followUpDate) {
        e.followUpDate = 'Confirm a follow-up date before creating a follow-up.'
      } else if (draft.visitDate && draft.followUpDate < draft.visitDate) {
        e.followUpDate = 'Follow-up date cannot be earlier than the visit date.'
      }
      if (!draft.followUpReason.trim()) {
        e.followUpReason = 'Enter a reason for the follow-up.'
      }
    }

    setFormErrors(e)
    return Object.keys(e).length === 0
  }

  const handleConfirmSave = async (ev) => {
    ev.preventDefault()
    if (!validateDraft()) return
    setSaving(true)
    try {
      const actionTaken = [
        draft.healthEducation.trim() ? `Health education: ${draft.healthEducation.trim()}` : '',
        draft.referralInfo.trim() ? `Referral: ${draft.referralInfo.trim()}` : '',
        draft.additionalNotes.trim() ? `Notes: ${draft.additionalNotes.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ')

      const savedVisit = await saveVisit({
        patientId: selectedPatient.id,
        householdId: selectedHousehold.id,
        visitDate: draft.visitDate,
        visitType: draft.visitType,
        status: draft.status,
        observations: draft.observations.trim(),
        actionTaken,
        followUpDate: draft.createFollowUp ? draft.followUpDate : '',
      })

      if (draft.createFollowUp) {
        await saveFollowUp({
          patientId: selectedPatient.id,
          householdId: selectedHousehold.id,
          visitId: savedVisit.id,
          scheduledDate: draft.followUpDate,
          reason: draft.followUpReason.trim(),
          notes: draft.additionalNotes.trim(),
          status: 'Pending',
        })
      }

      setSavedNotice(
        draft.createFollowUp
          ? 'Visit and follow-up confirmed and saved to IndexedDB.'
          : 'Visit confirmed and saved to IndexedDB.'
      )
      setDraft(null)
      setAiMeta(null)
      setNote('')
    } catch (err) {
      setFormErrors({ submit: err?.message || 'Could not save record to IndexedDB.' })
    } finally {
      setSaving(false)
    }
  }

  const isUncertain = (field) => Boolean(aiMeta?.uncertainFields?.includes(field))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Sparkles size={22} className="text-accent-600" aria-hidden />
            <span>{t('nav.swasthyaAi')}</span>
          </h1>
          <p className="text-sm text-slate-500">
            {mode === 'field'
              ? 'AI-assisted field visit documentation with worker review before saving'
              : 'Swasthya Sahayak — Your Personal Government Benefits Assistant'}
          </p>
        </div>

        {mode === 'field' && (
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <span>Language:</span>
            <select
              className="input w-auto py-1.5"
              value={locale.language}
              onChange={(e) => updateLocale({ language: e.target.value })}
              aria-label="Assistant language"
            >
              {Object.values(LANGUAGES).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm" role="tablist" aria-label="Swasthya AI modes">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'field'}
          onClick={() => setMode('field')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            mode === 'field'
              ? 'bg-brand-700 text-white'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ClipboardList size={16} aria-hidden />
          <span>AI Field Assistant</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'sahayak'}
          onClick={() => setMode('sahayak')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            mode === 'sahayak'
              ? 'bg-brand-700 text-white'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <HeartHandshake size={16} aria-hidden />
          <span>Swasthya Sahayak (Benefits)</span>
        </button>
      </div>

      {mode === 'sahayak' ? (
        <GovernmentBenefitsChat />
      ) : (
        <>

      {/* Safety & privacy reminder */}
      <div className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs text-brand-900">
        <ShieldAlert size={18} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
        <p>
          <strong>Worker verification required:</strong> Swasthya AI helps structure field notes only—it does not provide medical diagnoses or prescriptions, and raw voice audio is not stored. Always review and confirm patient identity and all fields before saving.
        </p>
      </div>

      {!online && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <WifiOff size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>Offline mode:</strong> Cloud AI processing is unavailable without internet. Your entered text is preserved—use <strong>Enter manually</strong> below to structure and save the visit directly to IndexedDB.
          </p>
        </div>
      )}

      {savedNotice && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
          <CheckCircle2 size={16} aria-hidden />
          <span>{savedNotice}</span>
        </div>
      )}

      {patients.length === 0 && (
        <div className="card p-6 text-sm text-slate-600">
          No patients are registered on this device yet.{' '}
          <Link to="/patients" className="font-semibold text-brand-700 hover:underline">
            Register a patient first
          </Link>{' '}
          so you can link and save visits.
        </div>
      )}

      {/* Step 1: Field visit note input */}
      <section className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">1. Describe the field visit</h2>
          {speech.supported ? (
            <button
              type="button"
              onClick={speech.toggle}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                speech.listening
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {speech.listening ? <MicOff size={15} aria-hidden /> : <Mic size={15} aria-hidden />}
              <span>{speech.listening ? 'Stop dictation' : 'Voice input'}</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              {locale.language === 'tcy'
                ? 'Voice input is unavailable for Tulu; please type or switch language.'
                : 'Browser voice input unavailable; text entry is ready.'}
            </span>
          )}
        </div>

        <textarea
          rows={4}
          className="input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Example (synthetic): Visited Anitha Devi today for antenatal check-up. BP was normal, advised iron tablets and balanced diet. Follow-up needed on 2026-12-18."
          aria-label="Field visit description"
        />

        {speech.speechError && (
          <p className="text-xs text-amber-700">{speech.speechError}</p>
        )}

        {aiError && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden />
            <span>{aiError}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleProcessAi}
            disabled={processing || !online || !note.trim()}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden />
                <span>Processing with Swasthya AI…</span>
              </>
            ) : (
              <>
                <Sparkles size={16} aria-hidden />
                <span>Process with Swasthya AI</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={openManualDraft}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FileEdit size={16} aria-hidden />
            <span>Enter manually</span>
          </button>
        </div>
      </section>

      {/* Step 2: Review & Confirm before saving */}
      {draft && (
        <section className="card p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-slate-900">2. Review & confirm before saving</h2>
              <p className="text-xs text-slate-500">
                Verify every field. Nothing is saved to IndexedDB until you click Confirm & Save.
              </p>
            </div>
            {aiMeta && (
              <span className="rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-600">
                AI draft — review required
              </span>
            )}
          </div>

          {formErrors.submit && (
            <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{formErrors.submit}</p>
          )}

          <form onSubmit={handleConfirmSave} className="space-y-4" noValidate>
            <FormField label="Select existing patient (required)" error={formErrors.patientId}>
              {aiMeta?.patientName && (
                <p className="mb-1.5 text-xs text-amber-700">
                  Mentioned in note: <strong>{aiMeta.patientName}</strong>
                  {aiMeta.householdHint ? ` (${aiMeta.householdHint})` : ''} — confirm exact patient below.
                </p>
              )}
              <select
                className={`input ${!draft.patientId ? 'border-amber-400' : ''}`}
                value={selectedPatient ? draft.patientId : ''}
                onChange={handlePatientSelect}
              >
                <option value="">Select a registered patient…</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.age} yrs, {p.gender})
                  </option>
                ))}
              </select>
            </FormField>

            {selectedPatient && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-500">Linked household: </span>
                {selectedHousehold ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-brand-800">
                    <Home size={13} aria-hidden />
                    {selectedHousehold.headName} — {selectedHousehold.village}
                  </span>
                ) : (
                  <span className="font-semibold text-amber-700">Missing household reference</span>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Visit date" error={formErrors.visitDate}>
                <input
                  type="date"
                  className={`input ${isUncertain('visitDate') ? 'border-amber-400' : ''}`}
                  value={draft.visitDate}
                  onChange={updateDraft('visitDate')}
                />
              </FormField>

              <FormField label="Visit purpose / type" error={formErrors.visitType}>
                <select
                  className={`input ${isUncertain('visitPurpose') ? 'border-amber-400' : ''}`}
                  value={draft.visitType}
                  onChange={updateDraft('visitType')}
                >
                  {VISIT_TYPES.map((vt) => (
                    <option key={vt} value={vt}>{vt}</option>
                  ))}
                </select>
              </FormField>

              <FormField label="Visit status" error={formErrors.status}>
                <select className="input" value={draft.status} onChange={updateDraft('status')}>
                  {VISIT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Observations reported" error={formErrors.observations}>
              <textarea
                rows={2}
                className="input"
                value={draft.observations}
                onChange={updateDraft('observations')}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Health education provided" error={formErrors.healthEducation}>
                <textarea
                  rows={2}
                  className="input"
                  value={draft.healthEducation}
                  onChange={updateDraft('healthEducation')}
                  placeholder="Counseling, nutrition, or hygiene advice"
                />
              </FormField>

              <FormField label="Referral information (if mentioned)" error={formErrors.referralInfo}>
                <textarea
                  rows={2}
                  className="input"
                  value={draft.referralInfo}
                  onChange={updateDraft('referralInfo')}
                  placeholder="PHC / CHC referral if needed"
                />
              </FormField>
            </div>

            <FormField label="Additional notes (optional)" error={formErrors.additionalNotes}>
              <input
                className="input"
                value={draft.additionalNotes}
                onChange={updateDraft('additionalNotes')}
              />
            </FormField>

            {/* Follow-up confirmation */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={draft.createFollowUp}
                  onChange={updateDraft('createFollowUp')}
                  className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-accent-500"
                />
                <CalendarPlus size={16} className="text-accent-600" aria-hidden />
                <span>Confirm & create follow-up record</span>
              </label>

              {draft.createFollowUp && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Confirmed follow-up date" error={formErrors.followUpDate}>
                    <input
                      type="date"
                      className={`input ${!draft.followUpDate ? 'border-amber-400' : ''}`}
                      value={draft.followUpDate}
                      onChange={updateDraft('followUpDate')}
                    />
                  </FormField>
                  <FormField label="Follow-up reason" error={formErrors.followUpReason}>
                    <input
                      className="input"
                      value={draft.followUpReason}
                      onChange={updateDraft('followUpReason')}
                      placeholder="e.g. BP re-check, antenatal visit"
                    />
                  </FormField>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setDraft(null); setAiMeta(null) }}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving || patients.length === 0}
                className="btn-primary disabled:opacity-50"
              >
                {draft.createFollowUp ? 'Confirm & Save Visit + Follow-up' : 'Confirm & Save Visit'}
              </button>
            </div>
          </form>
        </section>
      )}
        </>
      )}
    </div>
  )
}
