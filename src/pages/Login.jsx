import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { HeartPulse, Mail, Lock } from 'lucide-react'
import { useAuth, ROLES } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'

export default function Login() {
  const { user, login } = useAuth()
  const { t } = useLocale()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', role: 'asha' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (user) return <Navigate to="/dashboard" replace />

  const submit = (e) => {
    e.preventDefault()
    login(form)
    navigate('/dashboard')
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5 text-xl font-bold">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-500"><HeartPulse size={22} aria-hidden /></span>
          Swasthya Connect
        </div>
        <div>
          <h1 className="max-w-md text-4xl font-bold leading-tight">Household visits and records, even without a signal.</h1>
          <p className="mt-4 max-w-md text-brand-100">A digital assistant for ASHA workers, ANMs, community health officers and supervisors.</p>
        </div>
        <p className="text-sm text-brand-100/70">Built for frontline health workers</p>
      </section>

      <section className="grid place-items-center p-6">
        <form onSubmit={submit} className="card w-full max-w-md space-y-5 p-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{t('login.signIn')}</h2>
            <p className="mt-1 text-sm text-slate-500">{t('login.subtitle')}</p>
          </div>
          <label className="block text-sm font-medium">{t('login.role')}
            <select className="input mt-1.5" value={form.role} onChange={set('role')}>
              {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">{t('login.email')}
            <div className="relative mt-1.5">
              <Mail size={16} className="absolute left-3 top-3 text-slate-400" aria-hidden />
              <input required type="email" className="input pl-9" placeholder="name@example.org" value={form.email} onChange={set('email')} />
            </div>
          </label>
          <label className="block text-sm font-medium">{t('login.password')}
            <div className="relative mt-1.5">
              <Lock size={16} className="absolute left-3 top-3 text-slate-400" aria-hidden />
              <input required type="password" minLength={4} className="input pl-9" placeholder="Enter password" value={form.password} onChange={set('password')} />
            </div>
          </label>
          <button type="submit" className="btn-primary w-full">{t('login.submit')}</button>
          <p className="rounded-xl bg-accent-50 px-3 py-2 text-xs text-accent-600">Demo mode: any email and password works until Supabase sign-in is added.</p>
        </form>
      </section>
    </div>
  )
}
