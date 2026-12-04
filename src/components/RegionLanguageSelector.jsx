import { useMemo, useState } from 'react'
import { MapPin, Globe, Check, Info } from 'lucide-react'
import {
  STATES,
  LANGUAGES,
  getDistrictsForState,
  getSuggestedLanguages,
} from '../i18n/regions.js'
import { useLocale } from '../context/LocaleContext.jsx'
import FormField from './FormField.jsx'

export default function RegionLanguageSelector({
  initialState,
  initialDistrict,
  initialLanguage,
  onSave,
  submitLabel,
}) {
  const { locale, t } = useLocale()
  const [state, setState] = useState(initialState || locale.state || 'Karnataka')
  const [district, setDistrict] = useState(
    initialDistrict || locale.district || getDistrictsForState(initialState || locale.state || 'Karnataka')[0]
  )
  const [language, setLanguage] = useState(initialLanguage || locale.language || 'en')

  const districts = useMemo(() => getDistrictsForState(state), [state])
  const suggestedCodes = useMemo(() => getSuggestedLanguages(state, district), [state, district])
  const showEnglishSeparate = !suggestedCodes.includes('en')

  const handleStateChange = (e) => {
    const nextState = e.target.value
    const nextDistricts = getDistrictsForState(nextState)
    const nextDistrict = nextDistricts[0]
    const nextSuggested = getSuggestedLanguages(nextState, nextDistrict)
    setState(nextState)
    setDistrict(nextDistrict)
    if (language !== 'en' && !nextSuggested.includes(language)) {
      setLanguage(nextSuggested[0] || 'en')
    }
  }

  const handleDistrictChange = (e) => {
    const nextDistrict = e.target.value
    const nextSuggested = getSuggestedLanguages(state, nextDistrict)
    setDistrict(nextDistrict)
    if (language !== 'en' && !nextSuggested.includes(language)) {
      setLanguage(nextSuggested[0] || 'en')
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({ state, district, language })
  }

  const renderLanguageCard = (code, isSuggested) => {
    const lang = LANGUAGES[code]
    if (!lang) return null
    const selected = language === code
    return (
      <button
        key={code}
        type="button"
        onClick={() => setLanguage(code)}
        aria-pressed={selected}
        className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
          selected
            ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-700/20'
            : 'border-slate-200 bg-white hover:border-slate-300'
        }`}
      >
        <div>
          <p className="text-sm font-semibold text-slate-900">{lang.nativeName}</p>
          <p className="text-xs text-slate-500">{lang.name}</p>
        </div>
        <div className="flex items-center gap-2">
          {isSuggested && (
            <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-600">
              {t('locale.suggestedBadge')}
            </span>
          )}
          {selected && (
            <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-700 text-white">
              <Check size={13} aria-hidden />
            </span>
          )}
        </div>
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('locale.state')}>
          <div className="relative">
            <MapPin size={16} className="pointer-events-none absolute left-3 top-3 text-slate-400" aria-hidden />
            <select className="input pl-9" value={state} onChange={handleStateChange}>
              {STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </FormField>

        <FormField label={t('locale.district')}>
          <select className="input" value={district} onChange={handleDistrictChange}>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Globe size={16} className="text-accent-600" aria-hidden />
          <span>{t('locale.suggestedLanguages')}</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {suggestedCodes.map((code) => renderLanguageCard(code, true))}
        </div>
      </div>

      {showEnglishSeparate && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {t('locale.additionalLanguage')}
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {renderLanguageCard('en', false)}
          </div>
        </div>
      )}

      {language === 'tcy' && (
        <div className="flex items-start gap-2 rounded-xl bg-accent-50 px-3.5 py-2.5 text-xs text-accent-600">
          <Info size={15} className="mt-0.5 shrink-0" aria-hidden />
          <span>{t('locale.tuluNote')}</span>
        </div>
      )}

      <div className="pt-1">
        <button type="submit" className="btn-primary w-full sm:w-auto">
          {submitLabel || t('locale.savePreferences')}
        </button>
      </div>
    </form>
  )
}
