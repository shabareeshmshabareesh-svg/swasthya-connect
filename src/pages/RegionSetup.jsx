import { useNavigate } from 'react-router-dom'
import { HeartPulse } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import RegionLanguageSelector from '../components/RegionLanguageSelector.jsx'

export default function RegionSetup() {
  const { updateLocale, t } = useLocale()
  const navigate = useNavigate()

  const handleSave = ({ state, district, language }) => {
    updateLocale({ state, district, language, setupCompleted: true })
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="grid min-h-screen place-items-center bg-surface p-4 sm:p-6">
      <div className="card w-full max-w-2xl p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-900 text-white">
            <HeartPulse size={20} aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{t('locale.setupTitle')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">{t('locale.setupSubtitle')}</p>
          </div>
        </div>

        <RegionLanguageSelector
          onSave={handleSave}
          submitLabel={t('locale.continue')}
        />
      </div>
    </div>
  )
}
