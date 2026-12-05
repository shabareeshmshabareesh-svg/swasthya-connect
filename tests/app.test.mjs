import test from 'node:test'
import assert from 'node:assert/strict'

// Minimal in-memory IndexedDB & Web Storage shims for Node ESM end-to-end tests
function installBrowserShims() {
  const storesData = new Map()
  const storageMap = new Map()

  globalThis.localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear(),
  }

  function makeReq(executor) {
    const req = { result: undefined, error: null, onsuccess: null, onerror: null, onupgradeneeded: null }
    queueMicrotask(() => {
      try {
        executor(req)
      } catch (err) {
        req.error = err
        req.onerror?.({ target: req })
      }
    })
    return req
  }

  const fakeDb = {
    objectStoreNames: {
      contains: (name) => storesData.has(name),
    },
    createObjectStore: (name) => {
      if (!storesData.has(name)) storesData.set(name, new Map())
      return { createIndex: () => {} }
    },
    transaction: (storeNames) => {
      const names = Array.isArray(storeNames) ? storeNames : [storeNames]
      const tx = { oncomplete: null, onerror: null, onabort: null }
      tx.objectStore = (name) => {
        if (!names.includes(name)) throw new Error(`Store ${name} not in tx`)
        if (!storesData.has(name)) storesData.set(name, new Map())
        const map = storesData.get(name)
        return {
          getAll: () => makeReq((r) => { r.result = Array.from(map.values()); r.onsuccess?.() }),
          get: (id) => makeReq((r) => { r.result = map.get(id); r.onsuccess?.() }),
          count: () => makeReq((r) => { r.result = map.size; r.onsuccess?.() }),
          put: (val) => makeReq((r) => { map.set(val.id, structuredClone(val)); r.result = val.id; r.onsuccess?.() }),
          delete: (id) => makeReq((r) => { map.delete(id); r.result = undefined; r.onsuccess?.() }),
        }
      }
      queueMicrotask(() => queueMicrotask(() => tx.oncomplete?.()))
      return tx
    },
  }

  globalThis.indexedDB = {
    open: () =>
      makeReq((req) => {
        req.result = fakeDb
        req.onupgradeneeded?.()
        req.onsuccess?.()
      }),
  }

  return { storesData, storageMap }
}

const { storesData } = installBrowserShims()

const { validateSupabaseConfig } = await import('../src/lib/supabase.js')
const { translations } = await import('../src/i18n/translations.js')
const { getSwasthyaAiCopy } = await import('../src/i18n/swasthyaAiTranslations.js')
const { AI_CONNECTION_STATES, diagnoseAiConnection } = await import('../src/services/visitAiService.js')
const {
  SYNC_ENTITY_ORDER,
  makeOutboxId,
  listOutbox,
  removeOutboxItem,
} = await import('../src/db/syncOutbox.js')
const { saveHousehold } = await import('../src/db/households.js')
const { savePatient } = await import('../src/db/patients.js')
const { saveVisit, deleteVisit } = await import('../src/db/visits.js')
const { saveFollowUp } = await import('../src/db/followups.js')
const {
  loginWithPassword,
  registerWithSupabase,
} = await import('../src/services/authRegistration.js')
const {
  NETWORK_STATES,
  getNetworkStatus,
  verifyCloudConnectivity,
  reportCloudReachability,
  getEffectiveOnline,
  computeConnectivityBackoffMs,
  isReachabilityFailure,
} = await import('../src/services/networkStatus.js')
const {
  syncNow,
  getSyncSummary,
  computeBackoffMs,
  isPermanentAuthError,
  isPermissionDeniedError,
  isNetworkOrTimeoutError,
} = await import('../src/services/syncService.js')

function resetStores() {
  for (const map of storesData.values()) map.clear()
  localStorage.clear()
}

function makeMockSupabase({
  userId = 'user-1',
  role = 'asha',
  villageId = 'village-1',
  isActive = true,
  failUpsertFor = null,
  authErrorOnUpsert = false,
  probeError = null,
} = {}) {
  const calls = []
  let seq = 1

  const client = {
    auth: {
      getSession: async () => ({
        data: { session: userId ? { user: { id: userId }, access_token: 'tok' } : null },
        error: null,
      }),
    },
    from: (table) => {
      const state = { table, op: null, payload: null, opts: null, filters: {} }
      const builder = {
        select: () => {
          if (!state.op) state.op = 'select'
          return builder
        },
        eq: (k, v) => {
          state.filters[k] = v
          return builder
        },
        upsert: (payload, opts) => {
          state.op = 'upsert'
          state.payload = payload
          state.opts = opts
          return builder
        },
        delete: () => {
          state.op = 'delete'
          return builder
        },
        maybeSingle: async () => {
          if (table === 'profiles') {
            if (probeError) return { data: null, error: probeError }
            return {
              data: { id: userId, role, village_id: villageId, is_active: isActive },
              error: null,
            }
          }
          return { data: null, error: null }
        },
        single: async () => {
          calls.push({ ...state })
          if (authErrorOnUpsert) {
            return { data: null, error: { status: 401, message: 'JWT expired' } }
          }
          if (failUpsertFor && failUpsertFor(table, state.payload)) {
            return { data: null, error: new Error('TypeError: Failed to fetch') }
          }
          return {
            data: { id: `remote-${table}-${seq++}`, updated_at: '2026-12-05T00:00:00Z' },
            error: null,
          }
        },
        then: (resolve) => {
          if (state.op === 'delete') {
            calls.push({ ...state })
            return resolve({ error: null })
          }
          if (table === 'profiles' && probeError) {
            return resolve({ data: null, error: probeError })
          }
          return resolve({ data: null, error: null })
        },
      }
      return builder
    },
  }

  return { client, calls }
}

test('validateSupabaseConfig accepts root project URL and rejects paths or missing values', () => {
  assert.equal(validateSupabaseConfig('https://abcdefghijklmno.supabase.co', 'anon').valid, true)
  assert.equal(validateSupabaseConfig('https://abcdefghijklmno.supabase.co/', 'anon').valid, true)
  assert.equal(validateSupabaseConfig('https://abcdefghijklmno.supabase.co/rest/v1/', 'anon').code, 'INVALID_PATH')
  assert.equal(validateSupabaseConfig('http://abcdefghijklmno.supabase.co', 'anon').code, 'INVALID_HOST')
  assert.equal(validateSupabaseConfig('', '').code, 'MISSING_CONFIG')
})

test('translations cover all required login and sync keys in en, kn, ml, ta, te with tcy fallback', () => {
  const requiredKeys = [
    'appName', 'tagline', 'login.title', 'login.subtitle', 'login.email', 'login.password',
    'login.signInSupabase', 'login.demoButton', 'login.offlineReady', 'login.configInvalid',
    'sync.online', 'sync.offlineWorking', 'sync.cloudUnavailable', 'sync.syncing', 'sync.synced', 'sync.issue',
    'sync.signInRequired', 'sync.accountInactive', 'sync.syncNow', 'sync.lastSynced', 'sync.neverSynced',
  ]
  for (const lang of ['en', 'kn', 'ml', 'ta', 'te']) {
    for (const key of requiredKeys) {
      assert.ok(translations[lang]?.[key] && translations[lang][key] !== key, `Missing ${key} in ${lang}`)
    }
  }
  assert.deepEqual(translations.tcy, {})
})

test('Swasthya AI guidance and all diagnostic states are localized in 6 modes', async () => {
  for (const lang of ['en', 'kn', 'ml', 'ta', 'te', 'tcy']) {
    const copy = getSwasthyaAiCopy(lang)
    assert.equal(copy.steps.length, 6)
    for (const state of Object.values(AI_CONNECTION_STATES)) {
      assert.ok(copy.status[state]?.title, `${lang} missing ${state} title`)
      assert.ok(copy.status[state]?.description, `${lang} missing ${state} desc`)
    }
  }
  assert.ok(getSwasthyaAiCopy('tcy').tuluFallbackNotice.length > 0)
  assert.equal((await diagnoseAiConnection({ online: false })).state, AI_CONNECTION_STATES.INTERNET_REQUIRED)
  assert.equal((await diagnoseAiConnection({ online: true })).state, AI_CONNECTION_STATES.AI_SETUP_REQUIRED)
})

test('3-state network detection handles online, offline, cloud_unavailable, timeouts, and 401/403 reachability', async () => {
  // Scenario D: Internet available and Supabase reachable
  const okMock = makeMockSupabase()
  const ok = await verifyCloudConnectivity({ client: okMock.client, configured: true, retries: 0 })
  assert.equal(ok, true)
  assert.equal(getEffectiveOnline(), true)
  assert.equal(getNetworkStatus(), NETWORK_STATES.ONLINE)

  // Scenario F & G: 401 / 403 / RLS responses prove server responded (not a network outage)
  assert.equal(isReachabilityFailure({ status: 401, message: 'Unauthorized' }), false)
  assert.equal(isReachabilityFailure({ status: 403, message: 'Forbidden' }), false)
  assert.equal(isReachabilityFailure({ code: '42501', message: 'RLS denied' }), false)
  const rlsMock = makeMockSupabase({ probeError: { status: 403, message: 'Forbidden' } })
  const rlsOk = await verifyCloudConnectivity({ client: rlsMock.client, configured: true, retries: 0 })
  assert.equal(rlsOk, true)
  assert.equal(getNetworkStatus(), NETWORK_STATES.ONLINE)

  // Scenario H & I: Network failure / 503 / timeout -> CLOUD_UNAVAILABLE
  const failMock = makeMockSupabase({ probeError: new Error('Failed to fetch') })
  const bad = await verifyCloudConnectivity({ client: failMock.client, configured: true, retries: 0 })
  assert.equal(bad, false)
  assert.equal(getEffectiveOnline(), false)
  assert.equal(getNetworkStatus(), NETWORK_STATES.CLOUD_UNAVAILABLE)
  assert.equal(isReachabilityFailure({ name: 'AbortError', message: 'Connectivity probe timed out' }), true)
  assert.equal(isReachabilityFailure({ status: 503, message: 'Service Unavailable' }), true)

  // Scenario E: Browser offline -> OFFLINE, then restored -> ONLINE
  const prevNav = globalThis.navigator
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true })
  assert.equal(getNetworkStatus(), NETWORK_STATES.OFFLINE)

  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
  const restored = await verifyCloudConnectivity({ client: okMock.client, configured: true, retries: 0 })
  assert.equal(restored, true)
  assert.equal(getNetworkStatus(), NETWORK_STATES.ONLINE)

  assert.equal(computeConnectivityBackoffMs(1), 5000)
  assert.equal(computeConnectivityBackoffMs(2), 10000)
  assert.equal(computeConnectivityBackoffMs(10), 60000)

  Object.defineProperty(globalThis, 'navigator', { value: prevNav, configurable: true })
  reportCloudReachability(true)
})

test('offline CRUD saves atomically, coalesces edits, and syncs in strict dependency order on reconnect', async () => {
  resetStores()
  localStorage.setItem('sc_cached_profile', JSON.stringify({ userId: 'user-1' }))

  const h = await saveHousehold({ headName: 'Sample Head', village: 'Cluster 1', address: 'Lane 1', members: 4 })
  // Editing same household before sync must coalesce into 1 outbox entry
  await saveHousehold({ ...h, members: 5 })

  const p = await savePatient({ householdId: h.id, fullName: 'Sample Patient', age: 28, gender: 'Female', healthCategory: 'Pregnant Woman' })
  const v = await saveVisit({ patientId: p.id, householdId: h.id, visitDate: '2026-12-05', visitType: 'Home Visit', observations: 'Normal', status: 'Completed' })
  const vUnsyncedDelete = await saveVisit({ patientId: p.id, householdId: h.id, visitDate: '2026-12-05', visitType: 'Home Visit', observations: 'Temp', status: 'Completed' })
  await deleteVisit(vUnsyncedDelete.id)
  const f = await saveFollowUp({ patientId: p.id, householdId: h.id, visitId: v.id, scheduledDate: '2026-12-12', reason: 'Checkup', status: 'Pending' })

  const outboxBefore = await listOutbox()
  assert.deepEqual(
    outboxBefore.map((i) => i.entityType),
    ['households', 'patients', 'visits', 'followups']
  )
  assert.equal(outboxBefore.length, 4)

  // Offline sync does not upload or drop outbox items
  const mock = makeMockSupabase({ userId: 'user-1' })
  const offlineRes = await syncNow({ client: mock.client, configured: true, online: false })
  assert.equal(offlineRes.status, 'offline')
  assert.equal((await listOutbox()).length, 4)

  // Reconnect -> sync runs in dependency order with resolved remote IDs and onConflict
  const syncRes = await syncNow({ client: mock.client, configured: true, online: true })
  assert.equal(syncRes.status, 'ok')
  assert.equal(syncRes.synced, 4)
  assert.equal((await listOutbox()).length, 0)

  assert.deepEqual(
    mock.calls.map((c) => c.table),
    ['households', 'patients', 'visits', 'followups']
  )
  assert.equal(mock.calls[0].opts.onConflict, 'created_by,local_id')
  assert.equal(mock.calls[1].payload.household_id, 'remote-households-1')
  assert.equal(mock.calls[2].payload.patient_id, 'remote-patients-2')
  assert.equal(mock.calls[3].payload.visit_id, 'remote-visits-3')
  assert.equal(f.id.length > 0, true)

  // Deleting an already-synced visit queues a remote delete and confirms removal
  await deleteVisit(v.id)
  const delOutbox = await listOutbox()
  assert.equal(delOutbox.length, 1)
  assert.equal(delOutbox[0].operation, 'delete')
  const delRes = await syncNow({ client: mock.client, configured: true, online: true })
  assert.equal(delRes.synced, 1)
  assert.equal((await listOutbox()).length, 0)
})

test('demo data isolation, retry/backoff, auth expiry, and inactive user blocking work safely', async () => {
  resetStores()

  // 1. Demo mode records must NEVER upload when an authenticated user logs in
  localStorage.setItem('sc_session', JSON.stringify({ authMode: 'demo' }))
  const demoH = await saveHousehold({ headName: 'Demo Family', village: 'Demo', address: 'Demo', members: 2 })
  localStorage.removeItem('sc_session')
  localStorage.setItem('sc_cached_profile', JSON.stringify({ userId: 'user-1' }))

  const mock = makeMockSupabase({ userId: 'user-1' })
  const resDemo = await syncNow({ client: mock.client, configured: true, online: true })
  assert.equal(resDemo.synced, 0)
  assert.equal(mock.calls.length, 0)
  await removeOutboxItem(makeOutboxId('households', demoH.id))

  // 2. Temporary network failure marks error with backoff and preserves outbox; force retry succeeds
  let shouldFail = true
  const flakyMock = makeMockSupabase({
    userId: 'user-1',
    failUpsertFor: () => shouldFail,
  })
  await saveHousehold({ headName: 'Flaky Family', village: 'V1', address: 'A1', members: 3 })
  const failRes = await syncNow({ client: flakyMock.client, configured: true, online: true })
  assert.equal(failRes.failed, 1)
  const failedSummary = await getSyncSummary()
  assert.equal(failedSummary.errorCount, 1)
  assert.ok(failedSummary.items[0].nextRetryAt)

  shouldFail = false
  const retryRes = await syncNow({ force: true, client: flakyMock.client, configured: true, online: true })
  assert.equal(retryRes.synced, 1)
  assert.equal((await listOutbox()).length, 0)

  // 3. Permanent auth expiry stops retrying without discarding outbox, and resumes on auth recovery
  const authFailMock = makeMockSupabase({ userId: 'user-1', authErrorOnUpsert: true })
  await saveHousehold({ headName: 'Auth Family', village: 'V1', address: 'A1', members: 3 })
  const authRes = await syncNow({ client: authFailMock.client, configured: true, online: true })
  assert.equal(authRes.status, 'auth_required')
  assert.equal(authRes.authExpired, true)
  assert.equal((await getSyncSummary()).authRequiredCount, 1)

  const recoveredRes = await syncNow({ client: flakyMock.client, configured: true, online: true })
  assert.equal(recoveredRes.status, 'ok')
  assert.equal(recoveredRes.synced, 1)
  assert.equal((await listOutbox()).length, 0)

  // 4. Missing or inactive profile blocks sync without deleting local data
  await saveHousehold({ headName: 'Profile Guard Family', village: 'V1', address: 'A1', members: 2 })
  const missingProfileMock = {
    ...makeMockSupabase({ userId: 'user-1' }).client,
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  }
  const missingProfileRes = await syncNow({ client: missingProfileMock, configured: true, online: true })
  assert.equal(missingProfileRes.status, 'profile_missing')
  assert.equal((await listOutbox()).length, 1)

  const inactiveMock = makeMockSupabase({ userId: 'user-1', isActive: false })
  const inactiveRes = await syncNow({ client: inactiveMock.client, configured: true, online: true })
  assert.equal(inactiveRes.status, 'inactive_account')
  assert.equal(inactiveRes.synced, 0)
  assert.equal((await listOutbox()).length, 1)

  // 5. Permission denied (42501 / 403) on profiles blocks sync without deleting local data
  const permDeniedMock = {
    ...makeMockSupabase({ userId: 'user-1' }).client,
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: null,
            error: { code: '42501', message: 'permission denied for table profiles' },
          }),
        }),
      }),
    }),
  }
  const permRes = await syncNow({ client: permDeniedMock, configured: true, online: true })
  assert.equal(permRes.status, 'permission_denied')
  assert.equal(permRes.authExpired, false)
  assert.equal((await listOutbox()).length, 1)
  assert.equal(isPermissionDeniedError({ code: '42501', message: 'permission denied for table profiles' }), true)
  assert.equal(isPermissionDeniedError({ status: 403 }), true)

  // 6. Unassigned ASHA worker (village_id: null) is blocked; Supervisor without primary village_id is allowed; active ASHA is allowed
  const unassignedAshaMock = makeMockSupabase({ userId: 'user-1', role: 'asha', villageId: null, isActive: true })
  const unassignedRes = await syncNow({ client: unassignedAshaMock.client, configured: true, online: true })
  assert.equal(unassignedRes.status, 'unassigned_village')
  assert.equal((await listOutbox()).length, 1)

  const supervisorMock = makeMockSupabase({ userId: 'user-1', role: 'supervisor', villageId: null, isActive: true })
  const supRes = await syncNow({ client: supervisorMock.client, configured: true, online: true })
  assert.equal(supRes.status, 'ok')
  assert.equal(supRes.synced, 1)

  await saveHousehold({ headName: 'Active ASHA Family', village: 'V1', address: 'A1', members: 2 })
  const activeAshaRes = await syncNow({ client: flakyMock.client, configured: true, online: true })
  assert.equal(activeAshaRes.status, 'ok')
  assert.equal(activeAshaRes.synced, 1)
  assert.equal((await listOutbox()).length, 0)

  assert.equal(computeBackoffMs(1), 2000)
  assert.equal(isPermanentAuthError({ status: 401 }), true)
  assert.equal(isNetworkOrTimeoutError({ message: 'Sync request timed out' }), true)
  assert.deepEqual(SYNC_ENTITY_ORDER, ['households', 'patients', 'visits', 'followups'])
})

test('email/password login and public registration enforce email confirmation, metadata isolation, and clear errors', async () => {
  for (const lang of ['en', 'kn', 'ml', 'ta', 'te']) {
    for (const key of [
      'login.signInSupabase',
      'register.createAccountLink',
      'register.backToSignIn',
      'register.title',
      'register.successVerifyEmail',
      'register.errorEmailExists',
      'register.errorInvalidEmail',
      'register.errorWeakPassword',
      'register.errorNetwork',
    ]) {
      assert.ok(translations[lang]?.[key], `Missing ${key} in ${lang}`)
    }
  }

  // Password login tests
  const pwClient = {
    auth: {
      signInWithPassword: async ({ email, password }) => {
        if (email === 'unconfirmed@example.org') {
          return { data: null, error: { message: 'Email not confirmed' } }
        }
        if (password !== 'CorrectPass123!') {
          return { data: null, error: { message: 'Invalid login credentials' } }
        }
        return { data: { user: { id: 'u-pw-1', email } }, error: null }
      },
    },
  }

  const loggedInUser = await loginWithPassword(pwClient, {
    email: 'asha@example.org',
    password: 'CorrectPass123!',
  })
  assert.equal(loggedInUser.id, 'u-pw-1')

  await assert.rejects(
    () => loginWithPassword(pwClient, { email: 'asha@example.org', password: 'WrongPassword' }),
    /Invalid email or password/
  )
  await assert.rejects(
    () => loginWithPassword(pwClient, { email: 'unconfirmed@example.org', password: 'CorrectPass123!' }),
    /verify your email address/
  )

  // Registration validation checks
  assert.equal(
    (await registerWithSupabase(null, { fullName: '', email: 'a@b.com', password: 'Password123!', confirmPassword: 'Password123!' })).code,
    'MISSING_NAME'
  )
  assert.equal(
    (await registerWithSupabase(null, { fullName: 'Anitha', email: 'bad-email', password: 'Password123!', confirmPassword: 'Password123!' })).code,
    'INVALID_EMAIL'
  )
  assert.equal(
    (await registerWithSupabase(null, { fullName: 'Anitha', email: 'a@b.com', password: 'short', confirmPassword: 'short' })).code,
    'WEAK_PASSWORD'
  )
  assert.equal(
    (await registerWithSupabase(null, { fullName: 'Anitha', email: 'a@b.com', password: 'Password123!', confirmPassword: 'Different123!' })).code,
    'PASSWORD_MISMATCH'
  )

  // Successful signUp passes ONLY full_name in metadata and signs out if a session is returned
  let capturedArgs = null
  let signedOut = false
  const okClient = {
    auth: {
      signUp: async (args) => {
        capturedArgs = args
        return {
          data: { user: { id: 'new-u-1', identities: [{ id: 'id-1' }] }, session: { access_token: 'tok' } },
          error: null,
        }
      },
      signOut: async () => {
        signedOut = true
      },
    },
  }
  const okRes = await registerWithSupabase(okClient, {
    fullName: 'Anitha Devi',
    email: 'anitha@example.org',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    emailRedirectTo: 'https://app.example/login',
  })
  assert.equal(okRes.ok, true)
  assert.equal(okRes.code, 'EMAIL_VERIFICATION_REQUIRED')
  assert.deepEqual(capturedArgs.options.data, { full_name: 'Anitha Devi' })
  assert.equal('role' in capturedArgs.options.data, false)
  assert.equal('is_active' in capturedArgs.options.data, false)
  assert.equal('village_id' in capturedArgs.options.data, false)
  assert.equal(signedOut, true)

  // Duplicate email & network error
  const dupClient = {
    auth: {
      signUp: async () => ({ data: { user: { id: 'u', identities: [] }, session: null }, error: null }),
    },
  }
  assert.equal(
    (await registerWithSupabase(dupClient, { fullName: 'Anitha', email: 'dup@example.org', password: 'Password123!', confirmPassword: 'Password123!' })).code,
    'EMAIL_ALREADY_REGISTERED'
  )

  const netClient = {
    auth: {
      signUp: async () => { throw new Error('Failed to fetch') },
    },
  }
  assert.equal(
    (await registerWithSupabase(netClient, { fullName: 'Anitha', email: 'net@example.org', password: 'Password123!', confirmPassword: 'Password123!' })).code,
    'NETWORK_ERROR'
  )
})
