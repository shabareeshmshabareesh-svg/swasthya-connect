import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import Sidebar from '../components/Sidebar.jsx'
import ConnectionStatus from '../components/ConnectionStatus.jsx'
import SyncStatusBadge from '../components/SyncStatusBadge.jsx'
import InstallAppButton from '../components/InstallAppButton.jsx'
import SwasthyaMitra from '../components/SwasthyaMitra.jsx'
import { useAuth, ROLES } from '../context/AuthContext.jsx'
import { startAutoSync } from '../services/syncService.js'

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const roleLabel = ROLES.find((r) => r.id === user.role)?.label

  useEffect(() => startAutoSync(), [])

  return (
    <div className="min-h-screen">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
          <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            <InstallAppButton />
            <ConnectionStatus />
            <SyncStatusBadge />
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white">{user.name[0]}</span>
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs text-slate-500">{roleLabel}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 pb-24 sm:p-8 sm:pb-24"><Outlet /></main>
      </div>
      <SwasthyaMitra />
    </div>
  )
}
