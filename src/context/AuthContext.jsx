import { createContext, useContext, useState } from 'react'

// TEMPORARY local session. Replaced by Supabase Auth in the backend milestone.
const KEY = 'sc_session'
const AuthContext = createContext(null)

export const ROLES = [
  { id: 'asha', label: 'ASHA Worker' },
  { id: 'anm', label: 'ANM' },
  { id: 'cho', label: 'Community Health Officer' },
  { id: 'supervisor', label: 'Health Supervisor' },
]

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
  })

  const login = ({ email, role }) => {
    const name = email.split('@')[0].replace(/[._]/g, ' ')
    const u = { email, role, name: name.charAt(0).toUpperCase() + name.slice(1) }
    localStorage.setItem(KEY, JSON.stringify(u))
    setUser(u)
  }
  const logout = () => { localStorage.removeItem(KEY); setUser(null) }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
