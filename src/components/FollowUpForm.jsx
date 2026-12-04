import { useMemo, useState } from 'react'
import { Home, AlertTriangle } from 'lucide-react'
import { FOLLOWUP_STATUSES, getTodayDate } from '../db/followups.js'
import FormField from './FormField.jsx'
import { useLocale } from '../context/LocaleContext.jsx'

export default function FollowUpForm({
  initial,
  patients,
  households,
  visits,
  existingFollowUps = [],
  onSave,
  onCancel,
}) {
  const { t } = useLocale()
  const [form, setForm] = useState({
    patientId: '',
    householdId: '',
    visitId: '',
    scheduledDate: getTodayDate(),
    reason: '',
    notes: '',
    status: 'Pending',
    completedDate: '',
    ...initial,
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients])
  const householdMap = useMemo(() => new Map(households.map((h) => [h.id, h])), [households])

  const selectedPatient = patientMap.get(form.patientId)
  const resolvedHouseholdId = selectedPatient ? selectedPatient.householdId : form.householdId
  const selectedHousehold = householdMap.get(resolvedHouseholdId)

  const patientVisits = useMemo(
    () => (selectedPatient ? visits.filter((v) => v.patientId === selectedPatient.id) : []),
    [visits, selectedPatient]
  )

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handlePatientChange = (e) => {
    const patientId = e.target.value
    const patient = patientMap.get(patientId)
    setForm({
      ...form,
      patientId,
      householdId: patient?.householdId || '',
      visitId: '',
    })
  }

  const validate = () => {
    const e = {}
    if (!form.patientId || !selectedPatient) {
      e.patientId = 'Select an existing patient.'
    } else if (!resolvedHouseholdId || !selectedHousehold) {
      e.patientId = 'Selected patient has no valid household. Update the patient’s household first.'
    }

    if (form.visitId) {
      const validVisit = patientVisits.some((v) => v.id === form.visitId)
      if (!validVisit) {
        e.visitId = 'Select a valid visit for this patient.'
      } else {
        const duplicate = existingFollowUps.some(
          (f) =>
            f.id !== form.id &&
            f.visitId === form.visitId &&
            (f.status === 'Pending' || f.status === 'Overdue')
        )
        if (duplicate) {
          e.visitId = 'An active follow-up is already linked to this visit.'
        }
      }
    }

    if (!form.scheduledDate) e.scheduledDate = 'Choose a scheduled date.'
    if (!form.reason.trim()) e.reason = 'Enter the reason for follow-up.'
    if (!FOLLOWUP_STATUSES.includes(form.status)) e.status = 'Select a status.'

    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      await onSave({
        ...form,
        patientId: selectedPatient.id,
        householdId: selectedHousehold.id,
        visitId: form.visitId || '',
        reason: form.reason.trim(),
        notes: form.notes.trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label={t('followups.form.patient')} error={errors.patientId}>
        <select
          className="input"
          value={selectedPatient ? form.patientId : ''}
          onChange={handlePatientChange}
        >
          <option value="">Select a patient…</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.fullName} ({p.age} yrs, {p.gender})
            </option>
          ))}
        </select>
        {initial?.patientId && !selectedPatient && (
          <p className="mt-1 text-xs text-amber-700">
            The previously linked patient was removed. Please select an existing patient.
          </p>
        )}
      </FormField>

      {selectedPatient && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
          <span className="font-medium text-slate-500">Associated household: </span>
          {selectedHousehold ? (
            <span className="inline-flex items-center gap-1 font-semibold text-brand-800">
              <Home size={13} aria-hidden />
              {selectedHousehold.headName} — {selectedHousehold.village}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
              <AlertTriangle size={13} aria-hidden />
              Missing household reference
            </span>
          )}
        </div>
      )}

      <FormField label={t('followups.form.linkedVisit')} error={errors.visitId}>
        <select
          className="input"
          value={patientVisits.some((v) => v.id === form.visitId) ? form.visitId : ''}
          onChange={set('visitId')}
          disabled={!selectedPatient}
        >
          <option value="">
            {selectedPatient
              ? patientVisits.length > 0
                ? 'None — standalone follow-up'
                : 'No prior visits for this patient'
              : 'Select a patient first…'}
          </option>
          {patientVisits.map((v) => (
            <option key={v.id} value={v.id}>
              {v.visitDate} · {v.visitType} ({v.status})
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('followups.form.scheduledDate')} error={errors.scheduledDate}>
          <input type="date" className="input" value={form.scheduledDate} onChange={set('scheduledDate')} />
        </FormField>
        <FormField label={t('followups.form.status')} error={errors.status}>
          <select className="input" value={form.status} onChange={set('status')}>
            {FOLLOWUP_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField label={t('followups.form.reason')} error={errors.reason}>
        <input
          className="input"
          value={form.reason}
          onChange={set('reason')}
          placeholder="e.g. Antenatal BP re-check, immunization reminder"
        />
      </FormField>

      <FormField label={t('followups.form.notes')} error={errors.notes}>
        <textarea
          rows={2}
          className="input"
          value={form.notes}
          onChange={set('notes')}
          placeholder="Additional instructions or observations"
        />
      </FormField>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
        >
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
          {initial?.id ? t('common.saveChanges') : t('followups.schedule')}
        </button>
      </div>
    </form>
  )
}
