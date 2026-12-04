import { useLocation, Link } from 'react-router-dom'
import { Construction } from 'lucide-react'

export default function Placeholder() {
  const { pathname } = useLocation()
  const title = pathname.slice(1).replace('-', ' ')
  return (
    <div className="card mx-auto mt-10 max-w-lg p-10 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-accent-50 text-accent-600"><Construction size={24} aria-hidden /></span>
      <h1 className="mt-4 text-xl font-bold capitalize text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">This module is planned for a later milestone.</p>
      <Link to="/dashboard" className="btn-primary mt-6">Back to dashboard</Link>
    </div>
  )
}
