import { Link } from 'react-router-dom'
import { UserCheck, Home, ClipboardCheck, Hourglass, FileText } from 'lucide-react'
import StatCard from '../components/StatCard.jsx'
import { supervisorStats, workers, reports } from '../data/sampleData.js'

export default function SupervisorDashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Supervisor overview</h1>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={UserCheck} label="Total workers" value={supervisorStats.workers} />
        <StatCard icon={Home} label="Total households" value={supervisorStats.households.toLocaleString('en-IN')} />
        <StatCard icon={ClipboardCheck} label="Completed visits" value={supervisorStats.completedVisits} />
        <StatCard icon={Hourglass} label="Pending activities" value={supervisorStats.pendingActivities} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <h2 className="font-semibold text-slate-900">Worker activity overview</h2>
          <ul className="mt-4 space-y-4">
            {workers.map((w) => {
              const pct = Math.round((w.visits / w.target) * 100)
              return (
                <li key={w.id}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{w.name} <span className="font-normal text-slate-400">· {w.area}</span></span>
                    <span className="text-slate-500">{w.visits}/{w.target} visits</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className={`h-2 rounded-full ${pct < 50 ? 'bg-amber-500' : 'bg-accent-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="font-semibold text-slate-900">Reports</h2>
          <ul className="mt-4 space-y-3">
            {reports.map((r) => (
              <li key={r.id}>
                <Link to="/reports" className="flex items-center gap-3 rounded-xl p-2 hover:bg-surface">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-700"><FileText size={17} aria-hidden /></span>
                  <span><span className="block text-sm font-medium">{r.title}</span><span className="text-xs text-slate-500">{r.period}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
