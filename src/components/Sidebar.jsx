import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Home, Users, ClipboardList, CalendarCheck, Sparkles, RefreshCw, Settings, LogOut, HeartPulse, FileText, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLocale } from '../context/LocaleContext.jsx'

const FIELD_NAV = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/households', labelKey: 'nav.households', icon: Home },
  { to: '/patients', labelKey: 'nav.patients', icon: Users },
  { to: '/visits', labelKey: 'nav.visits', icon: ClipboardList },
  { to: '/follow-ups', labelKey: 'nav.followups', icon: CalendarCheck },
  { to: '/swasthya-ai', labelKey: 'nav.swasthyaAi', icon: Sparkles },
  { to: '/sync', labelKey: 'nav.sync', icon: RefreshCw },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
]
const SUPERVISOR_NAV = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/workers', labelKey: 'nav.workers', icon: Users },
  { to: '/reports', labelKey: 'nav.reports', icon: FileText },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
]

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const { t } = useLocale()
  const navigate = useNavigate()
  const items = user.role === 'supervisor' ? SUPERVISOR_NAV : FIELD_NAV
  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-900 text-white transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-500"><HeartPulse size={20} aria-hidden /></span>
            <span className="text-lg font-bold">Swasthya Connect</span>
          </div>
          <button className="lg:hidden" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Main">
          {items.map(({ to, labelKey, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-brand-100 hover:bg-white/10'}`}>
              <Icon size={18} aria-hidden /> {t(labelKey)}
            </NavLink>
          ))}
        </nav>
        <button onClick={handleLogout} className="m-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-brand-100 transition hover:bg-white/10">
          <LogOut size={18} aria-hidden /> {t('nav.logout')}
        </button>
      </aside>
    </>
  )
}
