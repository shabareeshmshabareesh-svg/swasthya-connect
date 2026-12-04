import { useState } from 'react'
import { HEALTH_CATEGORIES, GENDERS } from '../db/patients.js'
import FormField from './FormField.jsx'
import { useLocale } from '../context/LocaleContext.jsx'

const EMPTY = {
  fullName: '',
  age: '',
  gender: 'Female',
  phoneNumber: '',
  dateOfBirth: '',
  healthCategory: 'General',
  householdId: '',
  address: '',
  notes: '',
}

export default function PatientForm({ initial, households, onSave, onCancel }) {
  const { t } = useLocale()
  const [form, setForm] = useState({ ...EMPTY, ...initial, age: initial?.age ?? '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const hasValidHousehold = households.some((h) => h.id === form.householdId)
  const missingExistingHousehold = Boolean(initial?.householdId) && !households.some((h) => h.id === initial.householdId)

  const validate = () => {
    const e = {}
    if (!form.fullName.trim()) e.fullName = 'Enter the patient’s full name.'
    const ageNum = Number(form.age)
    if (form.age === '' || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
      e.age = 'Enter a valid age between 0 and 120.'
    }
    if (!GENDERS.includes(form.gender)) e.gender = 'Select a gender.'
    if (!HEALTH_CATEGORIES.includes(form.healthCategory)) e.healthCategory = 'Select a health category.'
    if (!form.householdId || !hasValidHousehold) e.householdId = 'Select an existing household.'
    if (form.phoneNumber && !/^\d{10}$/.test(form.phoneNumber.trim())) {
      e.phoneNumber = 'Enter a 10-digit phone number.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    setSaving(true)
    await onSave({
      ...form,
      fullName: form.fullName.trim(),
      age: Number(form.age),
      phoneNumber: form.phoneNumber.trim(),
      address: form.address.trim(),
      notes: form.notes.trim(),
    })
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label={t('patients.form.fullName')} error={errors.fullName}>
        <input className="input" value={form.fullName} onChange={set('fullName')} placeholder="e.g. Anitha Devi" />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('patients.form.age')} error={errors.age}>
          <input type="number" min="0" max="120" className="input" value={form.age} onChange={set('age')} />
        </FormField>
        <FormField label={t('patients.form.gender')} error={errors.gender}>
          <select className="input" value={form.gender} onChange={set('gender')}>
            {GENDERS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('patients.form.healthCategory')} error={errors.healthCategory}>
          <select className="input" value={form.healthCategory} onChange={set('healthCategory')}>
            {HEALTH_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </FormField>
        <FormField label={t('patients.form.dob')} error={errors.dateOfBirth}>
          <input type="date" className="input" value={form.dateOfBirth} onChange={set('dateOfBirth')} />
        </FormField>
      </div>

      <FormField label={t('patients.form.household')} error={errors.householdId}>
        <select className="input" value={hasValidHousehold ? form.householdId : ''} onChange={set('householdId')}>
          <option value="">Select a household…</option>
          {households.map((h) => (
            <option key={h.id} value={h.id}>
              {h.headName} — {h.village}
            </option>
          ))}
        </select>
        {missingExistingHousehold && !hasValidHousehold && (
          <p className="mt-1 text-xs text-amber-700">
            The previously linked household was removed. Please select an existing household.
          </p>
        )}
      </FormField>

      <FormField label={t('patients.form.phone')} error={errors.phoneNumber}>
        <input inputMode="numeric" className="input" value={form.phoneNumber} onChange={set('phoneNumber')} placeholder="10-digit mobile number" />
      </FormField>

      <FormField label={t('patients.form.address')} error={errors.address}>
        <input className="input" value={form.address} onChange={set('address')} placeholder="House / street / landmark" />
      </FormField>

      <FormField label={t('patients.form.notes')} error={errors.notes}>
        <textarea rows={2} className="input" value={form.notes} onChange={set('notes')} placeholder="Health notes or observations" />
      </FormField>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
          {initial?.id ? t('common.saveChanges') : t('patients.add')}
        </button>
      </div>
    </form>
  )
}
