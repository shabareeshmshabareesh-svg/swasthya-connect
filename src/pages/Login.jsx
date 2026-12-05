import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  HeartPulse,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  WifiOff,
  Globe,
  UserPlus,
  ArrowLeft,
} from 'lucide-react'
import { useAuth, ROLES } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'
import { LANGUAGES } from '../i18n/regions.js'

export default function Login() {
  const { login, loginDemo, register, authError, isSupabaseConfigured } = useAuth()
  const { locale, updateLocale, t } = useLocale()
  const navigate = useNavigate()

  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [role, setRole] = useState('asha')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState('')
  const [successNotice, setSuccessNotice] = useState('')

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setLocalError('')
    setSuccessNotice('')
  }

  const handleSignIn = async (e) => {
    e.preventDefault()
    setLocalError('')
    setSuccessNotice('')

    if (!isSupabaseConfigured) {
      setLocalError(t('login.configInvalid'))
      return
    }

    if (!email.trim() || !password) {
      setLocalError(t('login.missingCredentials'))
      return
    }

    setSubmitting(true)
    try {
      await login({
        email: email.trim(),
        password,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setLocalError(err?.message || t('login.configInvalid'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLocalError('')
    setSuccessNotice('')

    if (!isSupabaseConfigured) {
      setLocalError(t('login.configInvalid'))
      return
    }

    setSubmitting(true)
    try {
      const res = await register({
        fullName,
        email,
        password,
        confirmPassword,
      })
      if (!res.ok) {
        setLocalError(t(res.key))
        return
      }
      setSuccessNotice(t(res.key))
      setPassword('')
      setConfirmPassword('')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoLogin = () => {
    setLocalError('')
    setSuccessNotice('')
    loginDemo({
      email: email.trim() || `${role}.demo@swasthya.local`,
      role,
    })
    navigate('/dashboard', { replace: true })
  }

  const errorText = localError || (mode === 'signin' ? authError : '')

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-100 p-4">
      <div className="card w-full max-w-md p-6 sm:p-8">
        {/* Header + Pre-auth Language Selector */}
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-white">
              <HeartPulse size={26} aria-hidden />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{t('appName')}</h1>
              <p className="text-xs text-slate-500">{t('tagline')}</p>
            </div>
          </div>

          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Globe size={14} className="text-brand-700" aria-hidden />
            <span className="sr-only">{t('login.language')}</span>
            <select
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
              value={locale.language}
              onChange={(e) => updateLocale({ language: e.target.value })}
              aria-label={t('login.language')}
            >
              {Object.values(LANGUAGES).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </label>
        </div>

        {locale.language === 'tcy' && (
          <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {t('locale.tuluNote')}
          </p>
        )}

        <h2 className="mb-1 text-lg font-semibold text-slate-900">
          {mode === 'signup' ? t('register.title') : t('login.title')}
        </h2>
        <p className="mb-4 text-sm text-slate-500">
          {mode === 'signup' ? t('register.subtitle') : t('login.subtitle')}
        </p>

        {!isSupabaseConfigured && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-700" aria-hidden />
            <span>{t('login.configInvalid')}</span>
          </div>
        )}

        {successNotice && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs text-brand-900"
          >
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
            <span>{successNotice}</span>
          </div>
        )}

        {errorText && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden />
            <span>{errorText}</span>
          </div>
        )}

        {isSupabaseConfigured && mode === 'signin' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {t('login.email')}
              </label>
              <input
                type="email"
                className="input"
                placeholder="asha.worker@example.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {t('login.password')}
              </label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              <span>{t('login.signInSupabase')}</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[11px] text-slate-500">{t('login.roleHint')}</span>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
              >
                <UserPlus size={13} aria-hidden />
                <span>{t('register.createAccountLink')}</span>
              </button>
            </div>
          </form>
        )}

        {isSupabaseConfigured && mode === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {t('register.fullName')}
              </label>
              <input
                type="text"
                className="input"
                placeholder="Anitha Devi"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {t('login.email')}
              </label>
              <input
                type="email"
                className="input"
                placeholder="asha.worker@example.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {t('login.password')}
              </label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {t('register.confirmPassword')}
              </label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              <span>{t('register.submit')}</span>
            </button>

            <p className="text-[11px] text-slate-500">{t('register.activationNote')}</p>

            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              <ArrowLeft size={13} aria-hidden />
              <span>{t('register.backToSignIn')}</span>
            </button>
          </form>
        )}

        {/* Explicit Local Demo Mode (Offline) */}
        <div className={`${isSupabaseConfigured ? 'mt-5 border-t border-slate-100 pt-4' : 'mt-2'} space-y-3`}>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              {t('login.role')}
            </label>
            <select
              className="input py-2 text-sm"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <WifiOff size={15} aria-hidden />
            <span>{t('login.demoButton')}</span>
          </button>
          <p className="text-center text-[11px] text-slate-500">{t('login.demoHint')}</p>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck size={14} className="shrink-0 text-brand-700" aria-hidden />
          <span>{t('login.offlineReady')}</span>
        </p>
      </div>
    </div>
  )
}
