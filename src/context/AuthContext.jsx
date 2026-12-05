import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured, supabaseConfigError } from '../lib/supabase.js'
import { notifySyncUpdated } from '../db/syncOutbox.js'
import { isNetworkOrTimeoutError } from '../services/syncService.js'
import { loginWithPassword, registerWithSupabase } from '../services/authRegistration.js'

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

export async function fetchUserProfile(authUser, client = supabase) {
  if (!client || !authUser?.id) return null
  const { data, error } = await client
    .from('profiles')
    .select('id, role, full_name, village_id, is_active')
    .eq('id', authUser.id)
    .maybeSingle()

  if (error) throw error
  return data
}

export function isProfilePermissionError(err) {
  const code = err?.code
  const status = err?.status
  const msg = String(err?.message || '').toLowerCase()
  return (
    code === '42501' ||
    status === 403 ||
    msg.includes('permission denied') ||
    msg.includes('row-level security')
  )
}

export function buildSupabaseSession(authUser, profile, offlineCached = false) {
  if (!profile || !VALID_ROLE_IDS.has(profile.role)) {
    return null
  }
  const fullName = profile.full_name || authUser.email?.split('@')[0] || 'Health Worker'
  return {
    userId: authUser.id,
    email: authUser.email || '',
    name: fullName,
    fullName,
    role: profile.role,
    villageId: profile.village_id || null,
    isActive: profile.is_active === true,
    authMode: offlineCached ? 'supabase-offline-cache' : 'supabase',
    loggedInAt: new Date().toISOString(),
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readJsonStorage(DEMO_STORAGE_KEY))
  const [loading, setLoading] = useState(Boolean(isSupabaseConfigured))
  const [authError, setAuthError] = useState('')

  const applySupabaseAuthUser = useCallback(async (authUser, { throwOnError = false } = {}) => {
    if (!authUser) {
      // Only clear if not explicitly in local demo mode
      setSession((prev) => (prev?.authMode === 'demo' ? prev : null))
      writeJsonStorage(CACHED_PROFILE_KEY, null)
      return null
    }

    try {
      const profile = await fetchUserProfile(authUser)
      if (!profile) {
        await supabase.auth.signOut().catch(() => {})
        writeJsonStorage(CACHED_PROFILE_KEY, null)
        setSession(null)
        const msg = 'Worker profile not found in public.profiles. Contact your supervisor.'
        setAuthError(msg)
        if (throwOnError) throw new Error(msg)
        return null
      }
      if (profile.is_active !== true) {
        await supabase.auth.signOut().catch(() => {})
        writeJsonStorage(CACHED_PROFILE_KEY, null)
        setSession(null)
        const msg =
          'Your email is verified, but your account is pending administrator approval and activation.'
        setAuthError(msg)
        if (throwOnError) throw new Error(msg)
        return null
      }
      if (profile.role !== 'supervisor' && !profile.village_id) {
        await supabase.auth.signOut().catch(() => {})
        writeJsonStorage(CACHED_PROFILE_KEY, null)
        setSession(null)
        const msg =
          'Your account is pending administrator village assignment before cloud access is enabled.'
        setAuthError(msg)
        if (throwOnError) throw new Error(msg)
        return null
      }
      const next = buildSupabaseSession(authUser, profile, false)
      if (!next) {
        await supabase.auth.signOut().catch(() => {})
        writeJsonStorage(CACHED_PROFILE_KEY, null)
        setSession(null)
        const msg = 'Invalid worker role in profile. Contact your supervisor.'
        setAuthError(msg)
        if (throwOnError) throw new Error(msg)
        return null
      }
      writeJsonStorage(CACHED_PROFILE_KEY, next)
      writeJsonStorage(DEMO_STORAGE_KEY, null)
      setSession(next)
      setAuthError('')
      notifySyncUpdated({ triggerSync: true })
      return next
    } catch (err) {
      // Only fall back to a previously verified cached profile on network/offline errors.
      if (isNetworkOrTimeoutError(err) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        const cached = readJsonStorage(CACHED_PROFILE_KEY)
        if (cached && cached.userId === authUser.id && cached.isActive === true) {
          const offlineSession = { ...cached, authMode: 'supabase-offline-cache' }
          setSession(offlineSession)
          setAuthError('')
          return offlineSession
        }
      }

      const msg = isProfilePermissionError(err)
        ? 'Permission denied while verifying worker profile. Please check database table privileges for authenticated users.'
        : err?.message || 'Unable to verify worker profile.'
      writeJsonStorage(CACHED_PROFILE_KEY, null)
      setSession(null)
      setAuthError(msg)
      if (throwOnError) throw new Error(msg)
      return null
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
      try {
        const authUser = await loginWithPassword(supabase, { email, password })
        await applySupabaseAuthUser(authUser, { throwOnError: true })
        return authUser
      } catch (err) {
        setAuthError(err?.message || 'Sign-in failed.')
        throw err
      }
    },
    [applySupabaseAuthUser]
  )

  const register = useCallback(async ({ fullName, email, password, confirmPassword }) => {
    setAuthError('')
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, code: 'CONFIG_INVALID', key: 'login.configInvalid' }
    }
    const emailRedirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined
    return registerWithSupabase(supabase, {
      fullName,
      email,
      password,
      confirmPassword,
      emailRedirectTo,
    })
  }, [])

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
        register,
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
