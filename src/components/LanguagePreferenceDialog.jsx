import { useState } from 'react'
import { Globe, Check, Info } from 'lucide-react'
import { LANGUAGES } from '../i18n/regions.js'

const ORDERED_CODES = ['kn', 'ml', 'ta', 'te', 'en', 'tcy']

export default function LanguagePreferenceDialog({ initialLanguage = 'en', onSelect, onCancel }) {
  const [selected, setSelected] = useState(initialLanguage)

  return (
    <div className="card mx-auto max-w-2xl space-y-5 p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-900 text-white">
          <Globe size={22} aria-hidden />
        </span>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Namaskara! Which language are you most comfortable speaking in?
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose your preferred language for Swasthya Sahayak. You can change this anytime, and it is saved locally for offline use.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {ORDERED_CODES.map((code) => {
          const lang = LANGUAGES[code]
          if (!lang) return null
          const active = selected === code
          return (
            <button
              key={code}
              type="button"
              onClick={() => setSelected(code)}
              aria-pressed={active}
              className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                active
                  ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-700/20'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div>
                <p className="text-base font-semibold text-slate-900">{lang.nativeName}</p>
                <p className="text-xs text-slate-500">{lang.name}</p>
              </div>
              {active && (
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-700 text-white">
                  <Check size={14} aria-hidden />
                </span>
              )}
            </button>
          )
        })}
      </div>

      {selected === 'tcy' && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          <Info size={15} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Browser voice recognition and speech output are not supported for Tulu yet. Text input remains available, and verified English scheme details will be shown as fallback.
          </span>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-3 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={() => onSelect(selected)}
          className="btn-primary w-full sm:w-auto"
        >
          Continue with {LANGUAGES[selected]?.name || 'selected language'}
        </button>
      </div>
    </div>
  )
}
