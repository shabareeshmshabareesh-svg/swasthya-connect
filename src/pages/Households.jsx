import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, Pencil, Trash2, Home, Phone, MapPin, Users } from 'lucide-react'
import Modal from '../components/Modal.jsx'
import HouseholdForm from '../components/HouseholdForm.jsx'
import { listHouseholds, saveHousehold, deleteHousehold, seedSampleHouseholds } from '../db/households.js'
import { useLocale } from '../context/LocaleContext.jsx'

export default function Households() {
  const { t } = useLocale()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // null = closed, {} = new, record = edit
  const [confirmId, setConfirmId] = useState(null)

  const load = useCallback(async () => {
    try { setItems(await listHouseholds()); setError('') }
    catch { setError('Could not read saved households on this device. Check that browser storage is allowed.') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? items.filter((h) => [h.headName, h.village, h.phone].some((v) => v?.toLowerCase().includes(q))) : items
  }, [items, query])

  const save = async (data) => { await saveHousehold(data); setEditing(null); load() }
  const remove = async (id) => { await deleteHousehold(id); setConfirmId(null); load() }
  const seed = async () => { await seedSampleHouseholds(); load() }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('households.title')}</h1>
          <p className="text-sm text-slate-500">{t('common.savedCount', { count: items.length })}</p>
        </div>
        <button className="btn-primary" onClick={() => setEditing({})}><Plus size={18} aria-hidden /> {t('households.add')}</button>
      </div>

      {items.length > 0 && (
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" aria-hidden />
          <input className="input pl-9" placeholder={t('households.searchPlaceholder')} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search households" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">{t('households.loading')}</p>
      ) : items.length === 0 && !error ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><Home size={24} aria-hidden /></span>
          <h2 className="mt-4 font-semibold text-slate-900">{t('households.emptyTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('households.emptyDesc')}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button className="btn-primary" onClick={() => setEditing({})}><Plus size={18} aria-hidden /> {t('households.add')}</button>
            <button className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white" onClick={seed}>{t('households.loadSample')}</button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-500">No households match “{query}”.</p>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {filtered.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{h.headName}</p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden />{h.village}{h.address ? `, ${h.address}` : ''}</span>
                  <span className="inline-flex items-center gap-1"><Users size={13} aria-hidden />{h.members} members</span>
                  {h.phone && <span className="inline-flex items-center gap-1"><Phone size={13} aria-hidden />{h.phone}</span>}
                </p>
              </div>
              {confirmId === h.id ? (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-600">{t('households.deleteConfirm')}</span>
                  <button onClick={() => remove(h.id)} className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700">{t('common.delete')}</button>
                  <button onClick={() => setConfirmId(null)} className="rounded-lg px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100">{t('common.cancel')}</button>
                </div>
              ) : (
                <div className="flex gap-1">
                  <button onClick={() => setEditing(h)} aria-label={`Edit ${h.headName}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Pencil size={17} /></button>
                  <button onClick={() => setConfirmId(h.id)} aria-label={`Delete ${h.headName}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal title={editing.id ? t('households.edit') : t('households.add')} onClose={() => setEditing(null)}>
          <HouseholdForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  )
}
