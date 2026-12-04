import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HeartPulse, ShieldCheck, AlertTriangle, Loader2, WifiOff } from 'lucide-react'
import { useAuth, ROLES } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'

export default function Login() {
  const { login, loginDemo, authError, isSupabaseConfigured } = useAuth()
  const { t } = useLocale()
  const navigate = useNavigate()
  const [role, setRole] = useState('asha')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')

    if (isSupabaseConfigured && (!email.trim() || !password)) {
      setLocalError('Enter your registered email and password, or use Local Demo Mode below.')
      return
    }

    setSubmitting(true)
    try {
      await login({
        email: email.trim() || `${role}@swasthya.local`,
        password,
        role,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setLocalError(err?.message || 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoLogin = () => {
    setLocalError('')
    loginDemo({
      email: email.trim() || `${role}.demo@swasthya.local`,
      role,
    })
    navigate('/dashboard', { replace: true })
  }

  const errorText = localError || authError

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-100 p-4">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white">
            <HeartPulse size={26} aria-hidden />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t('appName')}</h1>
            <p className="text-xs text-slate-500">{t('tagline')}</p>
          </div>
        </div>

        <h2 className="mb-1 text-lg font-semibold text-slate-900">{t('login.title')}</h2>
        <p className="mb-5 text-sm text-slate-500">{t('login.subtitle')}</p>

        {errorText && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden />
            <span>{errorText}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{t('login.role')}</label>
            <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
              {Object.values(ROLES).map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            {isSupabaseConfigured && (
              <p className="mt-1 text-[11px] text-slate-500">
                Cloud sign-in uses your assigned role from your Supabase profile; role selector applies to Local Demo Mode.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{t('login.email')}</label>
            <input
              type="email"
              className="input"
              placeholder="asha.worker@example.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{t('login.password')}</label>
            <input
              type="password"
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
            <span>{isSupabaseConfigured ? 'Sign In with Supabase' : t('login.signIn')}</span>
          </button>
        </form>

        {isSupabaseConfigured && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <WifiOff size={15} aria-hidden />
              <span>Continue in Local Demo Mode (Offline)</span>
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              Local Demo Mode stores records on this device only. Cloud sync requires Supabase sign-in.
            </p>
          </div>
        )}

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck size={14} className="text-brand-700" aria-hidden />
          {t('login.offlineReady')}
        </p>
      </div>
    </div>
  )
}
