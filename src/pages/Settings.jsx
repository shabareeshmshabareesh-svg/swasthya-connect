import { useState } from 'react'
import { CheckCircle2, Globe } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import { LANGUAGES } from '../i18n/regions.js'
import RegionLanguageSelector from '../components/RegionLanguageSelector.jsx'

export default function Settings() {
  const { locale, updateLocale, t } = useLocale()
  const [saved, setSaved] = useState(false)

  const handleSave = ({ state, district, language }) => {
    updateLocale({ state, district, language, setupCompleted: true })
    setSaved(true)
    setTimeout(() => setSaved(false), 3500)
  }

  const activeLang = LANGUAGES[locale.language] || LANGUAGES.en

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('settings.title')}</h1>
        <p className="text-sm text-slate-500">
          {locale.district}, {locale.state} · {activeLang.nativeName}
        </p>
      </div>

      {saved && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
          <CheckCircle2 size={16} aria-hidden />
          <span>{t('locale.savedNotice')}</span>
        </div>
      )}

      <section className="card p-6">
        <div className="mb-5 flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-50 text-accent-600">
            <Globe size={20} aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{t('settings.regionLanguageTitle')}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{t('settings.regionLanguageDesc')}</p>
          </div>
        </div>

        <RegionLanguageSelector
          initialState={locale.state}
          initialDistrict={locale.district}
          initialLanguage={locale.language}
          onSave={handleSave}
          submitLabel={t('locale.savePreferences')}
        />
      </section>
    </div>
  )
}
