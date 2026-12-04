import { useState } from 'react'
import FormField from './FormField.jsx'
import { useLocale } from '../context/LocaleContext.jsx'

const EMPTY = { headName: '', village: '', address: '', members: 1, phone: '', notes: '' }

export default function HouseholdForm({ initial, onSave, onCancel }) {
  const { t } = useLocale()
  const [form, setForm] = useState({ ...EMPTY, ...initial })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const validate = () => {
    const e = {}
    if (!form.headName.trim()) e.headName = 'Enter the name of the head of household.'
    if (!form.village.trim()) e.village = 'Enter the village or area.'
    if (!(Number(form.members) >= 1)) e.members = 'Enter at least 1 member.'
    if (form.phone && !/^\d{10}$/.test(form.phone)) e.phone = 'Enter a 10-digit phone number.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    setSaving(true)
    await onSave({ ...form, headName: form.headName.trim(), village: form.village.trim(), members: Number(form.members) })
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label={t('households.form.headName')} error={errors.headName}><input className="input" value={form.headName} onChange={set('headName')} /></FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('households.form.village')} error={errors.village}><input className="input" value={form.village} onChange={set('village')} /></FormField>
        <FormField label={t('households.form.members')} error={errors.members}><input type="number" min="1" className="input" value={form.members} onChange={set('members')} /></FormField>
      </div>
      <FormField label={t('households.form.address')} error={errors.address}><input className="input" value={form.address} onChange={set('address')} /></FormField>
      <FormField label={t('households.form.phone')} error={errors.phone}><input inputMode="numeric" className="input" value={form.phone} onChange={set('phone')} /></FormField>
      <FormField label={t('households.form.notes')} error={errors.notes}><textarea rows={2} className="input" value={form.notes} onChange={set('notes')} /></FormField>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">{t('common.cancel')}</button>
        <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">{initial?.id ? t('common.saveChanges') : t('households.add')}</button>
      </div>
    </form>
  )
}
