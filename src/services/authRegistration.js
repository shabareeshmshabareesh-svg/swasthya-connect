const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function classifyRegistrationError(err) {
  const msg = String(err?.message || '').toLowerCase()
  const code = String(err?.code || '').toLowerCase()

  if (
    code === 'user_already_exists' ||
    msg.includes('already registered') ||
    msg.includes('already exists') ||
    msg.includes('user already')
  ) {
    return { code: 'EMAIL_ALREADY_REGISTERED', key: 'register.errorEmailExists' }
  }

  if (
    (code === 'validation_failed' && msg.includes('email')) ||
    code === 'email_address_invalid' ||
    msg.includes('invalid email') ||
    msg.includes('unable to validate email')
  ) {
    return { code: 'INVALID_EMAIL', key: 'register.errorInvalidEmail' }
  }

  if (
    code === 'weak_password' ||
    (msg.includes('password') &&
      (msg.includes('weak') || msg.includes('short') || msg.includes('least') || msg.includes('characters')))
  ) {
    return { code: 'WEAK_PASSWORD', key: 'register.errorWeakPassword' }
  }

  if (
    err?.name === 'AbortError' ||
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('timed out') ||
    msg.includes('fetch')
  ) {
    return { code: 'NETWORK_ERROR', key: 'register.errorNetwork' }
  }

  return { code: 'REGISTRATION_FAILED', key: 'register.errorGeneric' }
}

/**
 * Signs in an existing worker via Supabase Auth signInWithPassword().
 */
export async function loginWithPassword(client, { email, password }) {
  const cleanEmail = typeof email === 'string' ? email.trim() : ''
  if (!cleanEmail || !password) {
    throw new Error('Enter your registered email and password.')
  }
  if (!client?.auth?.signInWithPassword) {
    throw new Error('Cloud sign-in is unavailable.')
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
  })

  if (error) {
    const rawMsg = String(error.message || '')
    const lower = rawMsg.toLowerCase()
    if (lower.includes('email not confirmed')) {
      throw new Error(
        'Please verify your email address before signing in. Check your inbox for the confirmation link.'
      )
    }
    if (lower.includes('invalid login credentials')) {
      throw new Error('Invalid email or password. Please check your credentials and try again.')
    }
    throw new Error(rawMsg || 'Sign-in failed. Check your email and password.')
  }

  return data.user
}

/**
 * Registers a new user via Supabase Auth signUp().
 * Security invariants:
 * - Never sends role, is_active, or village_id (DB trigger sets role='asha', is_active=false, village_id=null).
 * - Requires email confirmation and never grants an active session immediately.
 */
export async function registerWithSupabase(
  client,
  { fullName, email, password, confirmPassword, emailRedirectTo }
) {
  const cleanName = typeof fullName === 'string' ? fullName.trim() : ''
  const cleanEmail = typeof email === 'string' ? email.trim() : ''

  if (!cleanName) {
    return { ok: false, code: 'MISSING_NAME', key: 'register.errorMissingName' }
  }
  if (!EMAIL_RE.test(cleanEmail)) {
    return { ok: false, code: 'INVALID_EMAIL', key: 'register.errorInvalidEmail' }
  }
  if (typeof password !== 'string' || password.length < 8) {
    return { ok: false, code: 'WEAK_PASSWORD', key: 'register.errorWeakPassword' }
  }
  if (password !== confirmPassword) {
    return { ok: false, code: 'PASSWORD_MISMATCH', key: 'register.errorPasswordMismatch' }
  }
  if (!client?.auth?.signUp) {
    return { ok: false, code: 'CONFIG_INVALID', key: 'login.configInvalid' }
  }

  try {
    const options = {
      data: {
        full_name: cleanName,
      },
    }
    if (emailRedirectTo) {
      options.emailRedirectTo = emailRedirectTo
    }

    const { data, error } = await client.auth.signUp({
      email: cleanEmail,
      password,
      options,
    })

    if (error) {
      const classified = classifyRegistrationError(error)
      return { ok: false, ...classified }
    }

    // Supabase returns identities: [] when an email is already registered (with confirmation enabled)
    if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
      return {
        ok: false,
        code: 'EMAIL_ALREADY_REGISTERED',
        key: 'register.errorEmailExists',
      }
    }

    // Never grant active access immediately even if a session was returned
    if (data?.session && typeof client.auth.signOut === 'function') {
      await client.auth.signOut().catch(() => {})
    }

    return {
      ok: true,
      code: 'EMAIL_VERIFICATION_REQUIRED',
      key: 'register.successVerifyEmail',
      userId: data?.user?.id || null,
    }
  } catch (err) {
    const classified = classifyRegistrationError(err)
    return { ok: false, ...classified }
  }
}
