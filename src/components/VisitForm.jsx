import { useMemo, useState } from 'react'
import { Home, AlertTriangle } from 'lucide-react'
import { VISIT_TYPES, VISIT_STATUSES } from '../db/visits.js'
import FormField from './FormField.jsx'
import { useLocale } from '../context/LocaleContext.jsx'

const TODAY = () => new Date().toISOString().slice(0, 10)

export default function VisitForm({ initial, patients, households, onSave, onCancel }) {
  const { t } = useLocale()
  const [form, setForm] = useState({
    patientId: '',
    householdId: '',
    visitDate: TODAY(),
    visitType: 'Home Visit',
    observations: '',
    actionTaken: '',
    followUpDate: '',
    status: 'Completed',
    ...initial,
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients])
  const householdMap = useMemo(() => new Map(households.map((h) => [h.id, h])), [households])

  const selectedPatient = patientMap.get(form.patientId)
  const resolvedHouseholdId = selectedPatient ? selectedPatient.householdId : form.householdId
  const selectedHousehold = householdMap.get(resolvedHouseholdId)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handlePatientChange = (e) => {
    const patientId = e.target.value
    const patient = patientMap.get(patientId)
    setForm({
      ...form,
      patientId,
      householdId: patient?.householdId || '',
    })
  }

  const validate = () => {
    const e = {}
    if (!form.patientId || !selectedPatient) {
      e.patientId = 'Select an existing patient.'
    } else if (!resolvedHouseholdId || !selectedHousehold) {
      e.patientId = 'Selected patient has no valid household. Update the patient’s household first.'
    }
    if (!form.visitDate) e.visitDate = 'Enter the visit date.'
    if (!VISIT_TYPES.includes(form.visitType)) e.visitType = 'Select a visit type.'
    if (!VISIT_STATUSES.includes(form.status)) e.status = 'Select a visit status.'
    if (!form.observations.trim()) e.observations = 'Record visit observations.'
    if (!form.actionTaken.trim()) e.actionTaken = 'Record action taken.'
    if (form.followUpDate && form.visitDate && form.followUpDate < form.visitDate) {
      e.followUpDate = 'Follow-up date cannot be earlier than the visit date.'
    }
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
        observations: form.observations.trim(),
        actionTaken: form.actionTaken.trim(),
        followUpDate: form.followUpDate || '',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label={t('visits.form.patient')} error={errors.patientId}>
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('visits.form.visitDate')} error={errors.visitDate}>
          <input type="date" className="input" value={form.visitDate} onChange={set('visitDate')} />
        </FormField>
        <FormField label={t('visits.form.visitType')} error={errors.visitType}>
          <select className="input" value={form.visitType} onChange={set('visitType')}>
            {VISIT_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('visits.form.status')} error={errors.status}>
          <select className="input" value={form.status} onChange={set('status')}>
            {VISIT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label={t('visits.form.followUpDate')} error={errors.followUpDate}>
          <input type="date" className="input" value={form.followUpDate} onChange={set('followUpDate')} />
        </FormField>
      </div>

      <FormField label={t('visits.form.observations')} error={errors.observations}>
        <textarea
          rows={2}
          className="input"
          value={form.observations}
          onChange={set('observations')}
          placeholder="Symptoms, vitals, or health observations"
        />
      </FormField>

      <FormField label={t('visits.form.actionTaken')} error={errors.actionTaken}>
        <textarea
          rows={2}
          className="input"
          value={form.actionTaken}
          onChange={set('actionTaken')}
          placeholder="Counseling, medication, referral, or advice given"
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
          {initial?.id ? t('common.saveChanges') : t('visits.record')}
        </button>
      </div>
    </form>
  )
}
