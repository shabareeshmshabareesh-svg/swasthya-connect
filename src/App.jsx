import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import { useLocale } from './context/LocaleContext.jsx'
import AppLayout from './layouts/AppLayout.jsx'
import Login from './pages/Login.jsx'
import RegionSetup from './pages/RegionSetup.jsx'
import AshaDashboard from './pages/AshaDashboard.jsx'
import SupervisorDashboard from './pages/SupervisorDashboard.jsx'
import Households from './pages/Households.jsx'
import Patients from './pages/Patients.jsx'
import Visits from './pages/Visits.jsx'
import FollowUps from './pages/FollowUps.jsx'
import SwasthyaAi from './pages/SwasthyaAi.jsx'
import Settings from './pages/Settings.jsx'
import SyncPage from './pages/SyncPage.jsx'
import WorkersPage from './pages/WorkersPage.jsx'
import ReportsPage from './pages/ReportsPage.jsx'

function Protected({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  return user ? children : <Navigate to="/login" replace />
}

function RequireSetup({ children }) {
  const { locale } = useLocale()
  return locale.setupCompleted ? children : <Navigate to="/setup" replace />
}

function Dashboard() {
  const { user } = useAuth()
  return user.role === 'supervisor' ? <SupervisorDashboard /> : <AshaDashboard />
}

function RequireSupervisor({ children }) {
  const { user } = useAuth()
  return user?.role === 'supervisor' ? children : <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/setup" element={<Protected><RegionSetup /></Protected>} />
      <Route element={<Protected><RequireSetup><AppLayout /></RequireSetup></Protected>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/households" element={<Households />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/visits" element={<Visits />} />
        <Route path="/follow-ups" element={<FollowUps />} />
        <Route path="/swasthya-ai" element={<SwasthyaAi />} />
        <Route path="/sync" element={<SyncPage />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/workers" element={<RequireSupervisor><WorkersPage /></RequireSupervisor>} />
        <Route path="/reports" element={<RequireSupervisor><ReportsPage /></RequireSupervisor>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
