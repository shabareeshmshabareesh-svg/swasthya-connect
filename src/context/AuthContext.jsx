import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured, supabaseConfigError } from '../lib/supabase.js'

const AuthContext = createContext(null)

const DEMO_STORAGE_KEY = 'sc_session'
const CACHED_PROFILE_KEY = 'sc_cached_profile'

export const ROLES = [
  { id: 'asha', label: 'ASHA Worker' },
  { id: 'anm', label: 'ANM' },
  { id: 'cho', label: 'CHO' },
  { id: 'supervisor', label: 'Supervisor' },
]

const VALID_ROLE_IDS = new Set(ROLES.map((r) => r.id))

function readJsonStorage(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeJsonStorage(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage quota errors
  }
}

async function fetchUserProfile(authUser) {
  if (!supabase || !authUser?.id) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, full_name, village_id, is_active')
    .eq('id', authUser.id)
    .maybeSingle()

  if (error) throw error
  return data
}

function buildSupabaseSession(authUser, profile, offlineCached = false) {
  const role = profile?.role && VALID_ROLE_IDS.has(profile.role) ? profile.role : 'asha'
  const fullName = profile?.full_name || authUser.email?.split('@')[0] || 'Health Worker'
  return {
    userId: authUser.id,
    email: authUser.email || '',
    name: fullName,
    fullName,
    role,
    villageId: profile?.village_id || null,
    isActive: profile?.is_active !== false,
    authMode: offlineCached ? 'supabase-offline-cache' : 'supabase',
    loggedInAt: new Date().toISOString(),
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readJsonStorage(DEMO_STORAGE_KEY))
  const [loading, setLoading] = useState(Boolean(isSupabaseConfigured))
  const [authError, setAuthError] = useState('')

  const applySupabaseAuthUser = useCallback(async (authUser) => {
    if (!authUser) {
      // Only clear if not explicitly in local demo mode
      setSession((prev) => (prev?.authMode === 'demo' ? prev : null))
      writeJsonStorage(CACHED_PROFILE_KEY, null)
      return
    }

    try {
      const profile = await fetchUserProfile(authUser)
      if (profile && profile.is_active === false) {
        await supabase.auth.signOut()
        writeJsonStorage(CACHED_PROFILE_KEY, null)
        setSession(null)
        setAuthError('Your account is inactive. Please contact your supervisor or administrator.')
        return
      }
      const next = buildSupabaseSession(authUser, profile, false)
      writeJsonStorage(CACHED_PROFILE_KEY, next)
      writeJsonStorage(DEMO_STORAGE_KEY, null)
      setSession(next)
      setAuthError('')
    } catch {
      // Offline or profile fetch failed: fall back to cached profile for this user if available
      const cached = readJsonStorage(CACHED_PROFILE_KEY)
      if (cached && cached.userId === authUser.id) {
        setSession({ ...cached, authMode: 'supabase-offline-cache' })
      } else {
        setSession(buildSupabaseSession(authUser, null, true))
      }
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return undefined
    }

    let mounted = true
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return
        if (data?.session?.user) {
          return applySupabaseAuthUser(data.session.user)
        }
        // If offline and we have a cached Supabase session, keep it available locally
        const cached = readJsonStorage(CACHED_PROFILE_KEY)
        if (typeof navigator !== 'undefined' && !navigator.onLine && cached) {
          setSession({ ...cached, authMode: 'supabase-offline-cache' })
        }
        return undefined
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      if (nextSession?.user) {
        applySupabaseAuthUser(nextSession.user)
      } else {
        setSession((prev) => (prev?.authMode === 'demo' ? prev : null))
      }
    })

    return () => {
      mounted = false
      subscription?.subscription?.unsubscribe()
    }
  }, [applySupabaseAuthUser])

  const loginDemo = useCallback(({ email, role = 'asha' }) => {
    setAuthError('')
    const fullName = (email || 'ASHA Demo').split('@')[0]
    const next = {
      userId: null,
      email: (email || 'asha.demo@swasthya.local').trim(),
      name: fullName,
      fullName,
      role: VALID_ROLE_IDS.has(role) ? role : 'asha',
      villageId: null,
      isActive: true,
      authMode: 'demo',
      loggedInAt: new Date().toISOString(),
    }
    writeJsonStorage(DEMO_STORAGE_KEY, next)
    setSession(next)
    return next
  }, [])

  const login = useCallback(
    async ({ email, password }) => {
      setAuthError('')
      if (!isSupabaseConfigured || !supabase) {
        const msg = supabaseConfigError || 'Cloud sign-in is unavailable. Use Local Demo Mode.'
        setAuthError(msg)
        throw new Error(msg)
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        setAuthError(error.message || 'Sign-in failed. Check your email and password.')
        throw error
      }
      await applySupabaseAuthUser(data.user)
      return data.user
    },
    [applySupabaseAuthUser]
  )

  const logout = useCallback(async () => {
    setAuthError('')
    writeJsonStorage(DEMO_STORAGE_KEY, null)
    writeJsonStorage(CACHED_PROFILE_KEY, null)
    setSession(null)
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut()
      } catch {
        // ignore network errors during offline sign-out
      }
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user: session,
        session,
        loading,
        authError,
        isSupabaseConfigured,
        isDemo: session?.authMode === 'demo',
        isOfflineCached: session?.authMode === 'supabase-offline-cache',
        login,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
