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
  fetchSupervisorDataset,
  computeVillageStats,
  computeWorkerMetrics,
  computePriorityCases,
  buildSupervisorCsvReport,
} = await import('../src/services/supervisorService.js')
const {
  detectQueryLanguage,
  retrieveGuidelinePassages,
  verifyCitations,
  askGuidelineAssistant,
  migrateLegacyGuidelineCache,
  getOfflineGuidelines,
} = await import('../src/services/guidelineRagService.js')
const {
  listGuidelines,
  getGuidelineById,
  countGuidelines,
  saveGuideline,
  deleteGuideline,
} = await import('../src/db/guidelines.js')
const {
  getPatientHistory,
  getHouseholdHistory,
  completeFollowUpById,
  buildRecentActivities,
} = await import('../src/services/ashaWorkflowService.js')
const {
  parsePatientSpeech,
  getMissingPatientFields,
  findMatchingHouseholds,
  findMatchingPatients,
} = await import('../src/services/entityVoiceParsers.js')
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
  resolveSyncConflict,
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

test('speech-to-patient supports Kannada/English parsing, ambiguous household handling, and duplicate-match detection', async () => {
  resetStores()

  const h1 = await saveHousehold({ headName: 'Lakshmi', village: 'Cluster 1', address: 'Lane 1', members: 4 })
  const h2 = await saveHousehold({ headName: 'Lakshmi', village: 'Cluster 2', address: 'Lane 2', members: 3 })
  const h3 = await saveHousehold({ headName: 'Ravi Kumar', village: 'Cluster 1', address: 'Lane 3', members: 5 })

  // Ambiguous household name returns multiple candidates instead of guessing
  const ambiguousHouseholds = findMatchingHouseholds([h1, h2, h3], 'Lakshmi household')
  assert.equal(ambiguousHouseholds.length, 2)
  const parsedAmbiguous = parsePatientSpeech('Register Anitha Devi age 26 female pregnant in Lakshmi household', [h1, h2, h3])
  assert.equal(parsedAmbiguous.householdId, undefined)
  assert.equal(parsedAmbiguous.fullName, 'Anitha Devi')
  assert.equal(parsedAmbiguous.age, 26)
  assert.equal(parsedAmbiguous.gender, 'Female')
  assert.equal(parsedAmbiguous.healthCategory, 'Pregnant Woman')

  // Kannada voice extraction
  const knParsed = parsePatientSpeech('ರೋಗಿಯ ಹೆಸರು ಕಾವ್ಯ 24 ವರ್ಷ ಮಹಿಳೆ ಗರ್ಭಿಣಿ Ravi Kumar', [h1, h2, h3])
  assert.equal(knParsed.fullName, 'ಕಾವ್ಯ')
  assert.equal(knParsed.age, 24)
  assert.equal(knParsed.gender, 'Female')
  assert.equal(knParsed.healthCategory, 'Pregnant Woman')
  assert.equal(knParsed.householdId, h3.id)

  // Missing fields check
  assert.deepEqual(getMissingPatientFields({ fullName: 'Test', age: '' }), [
    'age',
    'gender',
    'healthCategory',
    'householdId',
  ])

  // Normal patient creation + duplicate detection
  const existing = await savePatient({
    householdId: h3.id,
    fullName: 'Anitha Devi',
    age: 26,
    gender: 'Female',
    healthCategory: 'Pregnant Woman',
    phoneNumber: '9000001001',
  })

  const exactDup = findMatchingPatients(
    { fullName: 'anitha  devi', householdId: h3.id, age: 26, phoneNumber: '9000001001' },
    [existing]
  )
  assert.equal(exactDup.length, 1)
  assert.equal(exactDup[0].patient.id, existing.id)
  assert.ok(exactDup[0].reasons.includes('Exact name match'))
  assert.ok(exactDup[0].reasons.includes('Same phone number'))

  // Different patient in same household is NOT flagged as duplicate
  const nonDup = findMatchingPatients(
    { fullName: 'Kiran Kumar', householdId: h3.id, age: 4, phoneNumber: '' },
    [existing]
  )
  assert.equal(nonDup.length, 0)

  // Updating existing patient preserves id (no duplicate created)
  await savePatient({ ...existing, age: 27 })
  const allPatients = Array.from(storesData.get('patients').values())
  assert.equal(allPatients.length, 1)
  assert.equal(allPatients[0].age, 27)
})

test('field-level conflict detection and Keep Local / Keep Server / Merge resolution work without loops or duplicates', async () => {
  resetStores()
  localStorage.setItem('sc_cached_profile', JSON.stringify({ userId: 'user-1' }))

  // Seed & sync an initial household + patient
  const h = await saveHousehold({ headName: 'Sita', village: 'Cluster 1', address: 'Road 1', members: 4, phone: '9000000001' })
  const p = await savePatient({ householdId: h.id, fullName: 'Sita', age: 30, gender: 'Female', healthCategory: 'General', phoneNumber: '9000000001' })

  const remoteStore = new Map()
  const upsertHistory = []
  let remoteSeq = 1
  let remoteUpdatedAt = '2026-12-05T01:00:00Z'

  const conflictClient = {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'user-1' }, access_token: 'tok' } }, error: null }),
    },
    from: (table) => {
      const state = { table, op: null, payload: null, opts: null, filters: {} }
      const builder = {
        select: () => { if (!state.op) state.op = 'select'; return builder },
        eq: (k, v) => { state.filters[k] = v; return builder },
        upsert: (payload, opts) => { state.op = 'upsert'; state.payload = payload; state.opts = opts; return builder },
        maybeSingle: async () => {
          if (table === 'profiles') {
            return { data: { id: 'user-1', role: 'asha', village_id: 'v1', is_active: true }, error: null }
          }
          const row = remoteStore.get(`${table}:${state.filters.id}`)
          return { data: row || null, error: null }
        },
        single: async () => {
          upsertHistory.push({ table, local_id: state.payload.local_id, onConflict: state.opts.onConflict })
          const existingKey = Array.from(remoteStore.keys()).find((k) => remoteStore.get(k).local_id === state.payload.local_id)
          const id = existingKey ? remoteStore.get(existingKey).id : `rem-${table}-${remoteSeq++}`
          const savedRow = { ...state.payload, id, updated_at: remoteUpdatedAt }
          remoteStore.set(`${table}:${id}`, savedRow)
          return { data: { id, updated_at: remoteUpdatedAt }, error: null }
        },
      }
      return builder
    },
  }

  const initialSync = await syncNow({ client: conflictClient, configured: true, online: true })
  assert.equal(initialSync.synced, 2)
  assert.equal((await listOutbox()).length, 0)

  // Simulate another device updating the patient on the server (newer updated_at + changed notes & phone)
  const syncedPatient = storesData.get('patients').get(p.id)
  const remPatientKey = `patients:${syncedPatient.remoteId}`
  remoteStore.set(remPatientKey, {
    ...remoteStore.get(remPatientKey),
    phone_number: '9999999999',
    notes: 'Server note from ANM',
    updated_at: '2026-12-05T03:00:00Z',
  })

  // Meanwhile local worker updates age and notes offline
  await savePatient({ ...syncedPatient, age: 31, notes: 'Local note from ASHA' })
  const conflictRun = await syncNow({ client: conflictClient, configured: true, online: true })
  assert.equal(conflictRun.conflicts, 1)
  assert.equal(conflictRun.synced, 0)

  const outboxAfterConflict = await listOutbox()
  assert.equal(outboxAfterConflict.length, 1)
  assert.equal(outboxAfterConflict[0].status, 'conflict')
  const fieldNames = outboxAfterConflict[0].conflictData.conflictingFields.map((c) => c.field)
  assert.ok(fieldNames.includes('age'))
  assert.ok(fieldNames.includes('phoneNumber'))
  assert.ok(fieldNames.includes('notes'))

  // 1. Test Keep Server: updates IndexedDB with server values, clears outbox, ZERO extra upload
  const upsertsBeforeKeepServer = upsertHistory.length
  const keepServerRes = await resolveSyncConflict(outboxAfterConflict[0].id, {
    strategy: 'keep_server',
    client: conflictClient,
    configured: true,
    online: true,
  })
  assert.equal(keepServerRes.status, 'ok')
  assert.equal(upsertHistory.length, upsertsBeforeKeepServer)
  assert.equal((await listOutbox()).length, 0)
  const afterServerPatient = storesData.get('patients').get(p.id)
  assert.equal(afterServerPatient.phoneNumber, '9999999999')
  assert.equal(afterServerPatient.notes, 'Server note from ANM')
  assert.equal(afterServerPatient.syncStatus, 'synced')

  // 2. Test Field-Level Merge resolution (local age + server phone + local notes)
  remoteStore.set(remPatientKey, {
    ...remoteStore.get(remPatientKey),
    phone_number: '8888888888',
    updated_at: '2026-12-05T04:00:00Z',
  })
  await savePatient({ ...afterServerPatient, age: 32, notes: 'Merged local note' })
  const secondConflict = await syncNow({ client: conflictClient, configured: true, online: true })
  assert.equal(secondConflict.conflicts, 1)

  const mergeRes = await resolveSyncConflict(makeOutboxId('patients', p.id), {
    strategy: 'merge',
    resolvedFields: { age: 'local', phoneNumber: 'server', notes: 'local' },
    client: conflictClient,
    configured: true,
    online: true,
  })
  assert.equal(mergeRes.status, 'ok')
  assert.equal((await listOutbox()).length, 0)
  const mergedPatient = storesData.get('patients').get(p.id)
  assert.equal(mergedPatient.age, 32)
  assert.equal(mergedPatient.phoneNumber, '8888888888')
  assert.equal(mergedPatient.notes, 'Merged local note')
  // Repeated sync does not create duplicate remote rows
  assert.equal(Array.from(remoteStore.keys()).filter((k) => k.startsWith('patients:')).length, 1)
})

test('supervisor analytics compute village stats, worker activity, priority rules, CSV exports, and error/demo isolation', async () => {
  resetStores()

  // 1. Offline & permission-denied never fake sampleData
  const offlineDs = await fetchSupervisorDataset({ client: {}, configured: true, online: false, isDemo: false })
  assert.equal(offlineDs.status, 'offline')
  assert.equal(offlineDs.households.length, 0)

  const permSupClient = {
    from: () => ({
      select: async () => ({ data: null, error: { code: '42501', message: 'permission denied' } }),
    }),
  }
  const permDs = await fetchSupervisorDataset({ client: permSupClient, configured: true, online: true, isDemo: false })
  assert.equal(permDs.status, 'permission_denied')
  assert.equal(permDs.households.length, 0)

  // 2. Local Demo Mode reads IndexedDB and labels source='demo_local'
  const demoH = await saveHousehold({ headName: 'Demo Head', village: 'Demo Village', address: 'Lane 1', members: 3 })
  await savePatient({ householdId: demoH.id, fullName: 'Demo Patient', age: 25, gender: 'Female', healthCategory: 'Pregnant Woman' })
  const demoDs = await fetchSupervisorDataset({ isDemo: true, user: { fullName: 'Demo Supervisor' } })
  assert.equal(demoDs.status, 'ok')
  assert.equal(demoDs.source, 'demo_local')
  assert.equal(demoDs.households.length, 1)
  assert.equal(demoDs.patients.length, 1)

  // 3. End-to-end ASHA -> Sync -> Supervisor authorized dataset
  const supTables = {
    villages: [{ id: 'v1', name: 'Cluster 1', district: 'DK', state: 'KA' }],
    profiles: [
      { id: 'asha-1', full_name: 'Asha Worker 1', role: 'asha', village_id: 'v1', is_active: true },
      { id: 'sup-1', full_name: 'Supervisor 1', role: 'supervisor', village_id: null, is_active: true },
    ],
    households: [
      { id: 'h-rem-1', head_name: 'Lakshmi', village_name: 'Cluster 1', village_id: 'v1', created_by: 'asha-1', phone: '9000000001' },
    ],
    patients: [
      { id: 'p-rem-1', household_id: 'h-rem-1', full_name: 'Anitha Devi', age: 26, gender: 'Female', health_category: 'Pregnant Woman', created_by: 'asha-1', phone_number: '9000001001' },
    ],
    visits: [
      { id: 'vis-1', patient_id: 'p-rem-1', household_id: 'h-rem-1', visit_date: '2026-12-01', visit_type: 'Antenatal Check-up', status: 'Completed', created_by: 'asha-1' },
    ],
    followups: [
      { id: 'f-overdue', patient_id: 'p-rem-1', household_id: 'h-rem-1', due_date: '2026-12-01', reason: 'IFA check', status: 'Pending', created_by: 'asha-1' },
      { id: 'f-done', patient_id: 'p-rem-1', household_id: 'h-rem-1', due_date: '2026-11-20', reason: 'Initial check', status: 'Completed', created_by: 'asha-1' },
    ],
  }

  const supClient = {
    from: (table) => ({
      select: async () => ({ data: supTables[table] || [], error: null }),
    }),
  }

  const liveDs = await fetchSupervisorDataset({ client: supClient, configured: true, online: true, isDemo: false })
  assert.equal(liveDs.status, 'ok')
  assert.equal(liveDs.source, 'supabase')

  const today = '2026-12-05'
  const vStats = computeVillageStats(liveDs, 'v1', today)
  assert.equal(vStats.totalHouseholds, 1)
  assert.equal(vStats.totalPatients, 1)
  assert.equal(vStats.totalVisits, 1)
  assert.equal(vStats.completedFollowUps, 1)
  assert.equal(vStats.overdueFollowUps, 1)

  const wMetrics = computeWorkerMetrics(liveDs, 'v1', today)
  assert.equal(wMetrics.length, 1)
  assert.equal(wMetrics[0].fullName, 'Asha Worker 1')
  assert.equal(wMetrics[0].householdsRegistered, 1)
  assert.equal(wMetrics[0].visitsCompleted, 1)
  assert.equal(wMetrics[0].overdueFollowUps, 1)

  const priorities = computePriorityCases(liveDs, 'v1', today)
  assert.equal(priorities.length, 1)
  assert.equal(priorities[0].priority, 'High')
  assert.match(priorities[0].reason, /overdue by 4 days/i)

  const csvReport = buildSupervisorCsvReport({
    reportType: 'overdue_followups',
    dataset: liveDs,
    selectedVillageId: 'v1',
    todayStr: today,
  })
  assert.equal(csvReport.rowCount, 1)
  assert.match(csvReport.csv, /Cluster 1/)
  assert.doesNotMatch(csvReport.csv, /9000001001/)

  // Empty dataset handles cleanly
  const emptyStats = computeVillageStats({ villages: [], profiles: [], households: [], patients: [], visits: [], followups: [] }, 'all', today)
  assert.equal(emptyStats.totalHouseholds, 0)
})

test('guideline RAG supports Kannada/English/mixed queries, offline retrieval, citation verification, and safety guards', async () => {
  resetStores()

  // 1. Language detection
  assert.deepEqual(detectQueryLanguage('What are newborn danger signs?', 'en'), { script: 'en', responseLang: 'en' })
  assert.deepEqual(detectQueryLanguage('ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ಅಪಾಯದ ಚಿಹ್ನೆಗಳು ಯಾವುವು?', 'en'), { script: 'kn', responseLang: 'kn' })
  assert.deepEqual(detectQueryLanguage('ASHA ಗೆ ORS diarrhoea referral', 'en'), { script: 'mixed', responseLang: 'kn' })

  // 2. English + Kannada + Offline retrieval
  const enOffline = await askGuidelineAssistant({
    question: 'What are the HBNC newborn danger signs?',
    preferredLanguage: 'en',
    online: false,
  })
  assert.equal(enOffline.source, 'offline-rag')
  assert.equal(enOffline.language, 'en')
  assert.ok(enOffline.citations.some((c) => c.id === 'nhm-hbnc-newborn'))
  assert.ok(enOffline.citations[0].sourceUrl.startsWith('https://'))

  const knOffline = await askGuidelineAssistant({
    question: 'ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ರಕ್ತಸ್ರಾವ ಕಂಡುಬಂದರೆ ಏನು ಮಾಡಬೇಕು?',
    preferredLanguage: 'en',
    online: false,
  })
  assert.equal(knOffline.source, 'offline-rag')
  assert.equal(knOffline.language, 'kn')
  assert.equal(knOffline.isEmergency, true)
  assert.ok(knOffline.emergencyAlert.length > 0)
  assert.ok(knOffline.citations.some((c) => c.id === 'nhm-anc-danger-signs'))

  // 3. Dosage safety notice
  const dosageAsk = await askGuidelineAssistant({
    question: 'How many mg antibiotic dosage for child diarrhoea?',
    preferredLanguage: 'en',
    online: false,
  })
  assert.equal(dosageAsk.isDosageAsk, true)
  assert.ok(dosageAsk.dosageWarning.length > 0)

  // 4. Insufficient evidence returns zero citations
  const noEvidence = await askGuidelineAssistant({
    question: 'quantum gravity rocket propulsion',
    preferredLanguage: 'en',
    online: false,
  })
  assert.equal(noEvidence.source, 'insufficient-evidence')
  assert.equal(noEvidence.citations.length, 0)

  // 5. Conflicting / superseded documents rank below current authoritative guidance
  const ranked = retrieveGuidelinePassages('anc pregnancy danger signs', {
    corpus: [
      { id: 'old-anc', title: 'Old ANC Note', status: 'superseded', keywords: ['anc', 'pregnancy', 'danger'], en: { summary: 'old', steps: [] }, kn: { summary: '', steps: [] } },
      { id: 'cur-anc', title: 'Current ANC Guideline', status: 'current', keywords: ['anc', 'pregnancy', 'danger'], en: { summary: 'current', steps: [] }, kn: { summary: '', steps: [] } },
    ],
  })
  assert.equal(ranked[0].id, 'cur-anc')

  // 6. Citation verification strips fabricated citations from mocked Cloud AI responses
  const verified = verifyCitations(
    ['fake-invented-doc-99', 'nhm-anc-danger-signs'],
    [{ id: 'nhm-anc-danger-signs', title: 'NHM ANC', authority: 'MoHFW', section: 'ANC', pageRef: 'p1', sourceUrl: 'https://nhm.gov.in/', versionDate: '2024-01', status: 'current' }]
  )
  assert.equal(verified.length, 1)
  assert.equal(verified[0].id, 'nhm-anc-danger-signs')

  // 7. Cloud AI failure falls back cleanly to local-rag with verified citations
  const failingCloudClient = {
    auth: { getSession: async () => ({ data: { session: { access_token: 'tok' } } }) },
    functions: { invoke: async () => ({ data: null, error: new Error('Edge function down') }) },
  }
  const fallbackRes = await askGuidelineAssistant({
    question: 'UIP immunization MCP card',
    preferredLanguage: 'en',
    client: failingCloudClient,
    configured: true,
    online: true,
  })
  assert.equal(fallbackRes.source, 'local-rag')
  assert.ok(fallbackRes.citations.some((c) => c.id === 'nhm-uip-immunisation'))
})

test('Phase D1: IndexedDB v6 guidelines store, CRUD, v5->v6 data preservation, migration, and fallback work safely', async () => {
  resetStores()

  // 1. Preserve existing v5 stores while creating guidelines store
  const existingH = await saveHousehold({ headName: 'Existing V5 Head', village: 'Cluster 1', address: 'Lane 1', members: 3 })
  assert.equal(storesData.get('households').size, 1)
  assert.equal(storesData.get('syncOutbox').size, 1)

  // 2. Save, retrieve, update without duplicates, and delete guideline
  await saveGuideline({
    id: 'custom-guideline-1',
    title: 'Custom Test Guideline',
    authority: 'MoHFW',
    section: 'Test Section',
    status: 'current',
    keywords: ['test', 'guideline'],
    en: { summary: 'Initial summary', steps: [] },
    kn: { summary: '', steps: [] },
  })
  assert.equal(await countGuidelines(), 1)
  assert.equal((await getGuidelineById('custom-guideline-1')).title, 'Custom Test Guideline')

  // Updating same ID must not create a duplicate
  await saveGuideline({
    id: 'custom-guideline-1',
    title: 'Updated Test Guideline',
    en: { summary: 'Updated summary', steps: [] },
  })
  assert.equal(await countGuidelines(), 1)
  assert.equal((await getGuidelineById('custom-guideline-1')).title, 'Updated Test Guideline')

  await deleteGuideline('custom-guideline-1')
  assert.equal(await countGuidelines(), 0)
  // Existing v5 household & outbox records remain intact
  assert.equal(storesData.get('households').get(existingH.id).headName, 'Existing V5 Head')
  assert.equal(storesData.get('syncOutbox').size, 1)

  // 3. Migrate legacy localStorage cache ('sc_guideline_kb_v1') idempotently
  localStorage.setItem(
    'sc_guideline_kb_v1',
    JSON.stringify([
      {
        id: 'legacy-nhm-doc',
        title: 'Legacy Cached Guideline',
        authority: 'NHM',
        section: 'Legacy Section',
        keywords: ['legacy'],
        en: { summary: 'Migrated from localStorage', steps: [] },
        kn: { summary: '', steps: [] },
      },
    ])
  )
  const mig1 = await migrateLegacyGuidelineCache()
  assert.equal(mig1.migrated, 1)
  assert.equal(localStorage.getItem('sc_guideline_kb_v1'), null)
  assert.equal((await getGuidelineById('legacy-nhm-doc')).title, 'Legacy Cached Guideline')

  // Repeated migration is a safe no-op
  const mig2 = await migrateLegacyGuidelineCache()
  assert.equal(mig2.migrated, 0)

  // Malformed localStorage JSON does not crash
  localStorage.setItem('sc_guideline_kb_v1', '{bad-json')
  const migMalformed = await migrateLegacyGuidelineCache()
  assert.equal(migMalformed.migrated, 0)
  assert.equal(migMalformed.malformed, true)
  localStorage.removeItem('sc_guideline_kb_v1')

  // 4. getOfflineGuidelines seeds bundled corpus into IndexedDB & askGuidelineAssistant retrieves offline
  const loaded = await getOfflineGuidelines()
  assert.ok(loaded.length >= 5)
  assert.ok((await listGuidelines()).some((g) => g.id === 'nhm-anc-danger-signs'))

  const offlineAsk = await askGuidelineAssistant({
    question: 'What are the HBNC newborn danger signs?',
    preferredLanguage: 'en',
    online: false,
  })
  assert.equal(offlineAsk.source, 'offline-rag')
  assert.ok(offlineAsk.citations.some((c) => c.id === 'nhm-hbnc-newborn'))

  // 5. Fallback when indexedDB is unavailable
  const prevIdb = globalThis.indexedDB
  Object.defineProperty(globalThis, 'indexedDB', { value: undefined, configurable: true })
  const fallbackDocs = await getOfflineGuidelines()
  assert.ok(fallbackDocs.length >= 5)
  Object.defineProperty(globalThis, 'indexedDB', { value: prevIdb, configurable: true })
})

test('Phase D2: patient/household history, one-click follow-up completion, duplicate prevention, and real recent activities work offline', async () => {
  resetStores()

  // Empty states
  assert.deepEqual(buildRecentActivities({}), [])
  assert.equal(await getPatientHistory('missing-id'), null)
  assert.equal(await getHouseholdHistory('missing-id'), null)

  const h = await saveHousehold({ headName: 'Kamala', village: 'Cluster 1', address: 'House 5', members: 4 })
  const p = await savePatient({ householdId: h.id, fullName: 'Baby Meera', age: 1, gender: 'Female', healthCategory: 'Child (1–5 yrs)' })
  const v = await saveVisit({ patientId: p.id, householdId: h.id, visitDate: '2026-12-03', visitType: 'Immunization', observations: 'Due booster', status: 'Completed' })
  const f = await saveFollowUp({ patientId: p.id, householdId: h.id, visitId: v.id, scheduledDate: '2026-12-01', reason: 'Booster check', status: 'Pending' })

  // Patient & Household history
  const pHist = await getPatientHistory(p.id)
  assert.equal(pHist.patient.fullName, 'Baby Meera')
  assert.equal(pHist.household.headName, 'Kamala')
  assert.equal(pHist.visits.length, 1)
  assert.equal(pHist.followUps.length, 1)
  assert.equal(pHist.overdueFollowUps.length, 1)

  const hHist = await getHouseholdHistory(h.id)
  assert.equal(hHist.household.headName, 'Kamala')
  assert.equal(hHist.members.length, 1)
  assert.equal(hHist.visits.length, 1)
  assert.equal(hHist.followUps.length, 1)

  // Missing linked household handled safely
  storesData.get('households').delete(h.id)
  const pHistMissingHh = await getPatientHistory(p.id)
  assert.equal(pHistMissingHh.household, null)

  // One-click follow-up completion + duplicate click prevention + outbox persistence
  const [comp1, comp2] = await Promise.all([completeFollowUpById(f.id), completeFollowUpById(f.id)])
  assert.equal(comp1.status, 'completed')
  assert.equal(comp1.followUp.status, 'Completed')
  assert.ok(comp1.followUp.completedDate)
  assert.equal(comp2.status, 'duplicate_prevented')

  // Repeated call after completion is a safe no-op
  const comp3 = await completeFollowUpById(f.id)
  assert.equal(comp3.status, 'already_completed')
  assert.ok(storesData.get('syncOutbox').has(makeOutboxId('followups', f.id)))

  // Recent activities sorted newest first from actual records
  const feed = buildRecentActivities({
    households: [{ id: 'h1', headName: 'Kamala', village: 'Cluster 1', updatedAt: '2026-12-01T10:00:00Z' }],
    patients: [{ id: 'p1', fullName: 'Meera', healthCategory: 'Child', updatedAt: '2026-12-02T10:00:00Z' }],
    visits: [{ id: 'v1', patientId: 'p1', visitType: 'Immunization', status: 'Completed', updatedAt: '2026-12-03T10:00:00Z' }],
    followUps: [{ id: 'f1', patientId: 'p1', reason: 'Booster', status: 'Completed', updatedAt: '2026-12-05T10:00:00Z' }],
  })
  assert.equal(feed.length, 4)
  assert.equal(feed[0].type, 'followup')
  assert.match(feed[0].title, /Follow-up completed/)
  assert.equal(feed[3].type, 'household')
})

test('Phase D3: supervisor, workers, and reports translations cover en, kn, ml, ta, te with safe tcy/missing-key fallback', () => {
  const d3Keys = [
    'supervisor.title',
    'supervisor.subtitle',
    'supervisor.allVillages',
    'supervisor.refresh',
    'supervisor.exportReports',
    'supervisor.statHouseholds',
    'supervisor.statPatients',
    'supervisor.statVisits',
    'supervisor.statCompletedFollowUps',
    'supervisor.statPendingFollowUps',
    'supervisor.statOverdueFollowUps',
    'supervisor.categorySummary',
    'supervisor.priorityCasesTitle',
    'supervisor.workerActivityTitle',
    'supervisor.followUpManagementTitle',
    'supervisor.workerModalTitle',
    'supervisor.recordModalTitle',
    'workers.title',
    'workers.subtitle',
    'workers.empty',
    'workers.active',
    'workers.inactive',
    'workers.workloadBtn',
    'reports.title',
    'reports.subtitle',
    'reports.downloadCsv',
    'reports.villageStatsTitle',
    'reports.workerActivityTitle',
    'reports.pendingFollowUpsTitle',
    'reports.overdueFollowUpsTitle',
    'reports.priorityCasesTitle',
  ]

  for (const lang of ['en', 'kn', 'ml', 'ta', 'te']) {
    for (const key of d3Keys) {
      assert.ok(
        translations[lang]?.[key] && translations[lang][key] !== key,
        `Missing "${key}" in "${lang}"`
      )
    }
  }

  // Simulate LocaleContext.t fallback for tcy and unknown keys
  const resolveT = (lang, key) => {
    const langMap = translations[lang] || translations.en
    return langMap[key] ?? translations.en[key] ?? key
  }
  assert.equal(resolveT('tcy', 'supervisor.title'), translations.en['supervisor.title'])
  assert.equal(resolveT('en', 'nonexistent.key'), 'nonexistent.key')
})

test('PWA service worker registration & sw.js isolate clinical/Supabase requests and support localhost dev/prod', async () => {
  const fs = await import('node:fs')
  const swSource = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

  // Verify sw.js never caches cross-origin (Supabase) or /api/ routes and caches SPA shell
  assert.match(swSource, /url\.origin !== self\.location\.origin/)
  assert.match(swSource, /url\.pathname\.startsWith\('\/api\/'\)/)
  assert.match(swSource, /request\.mode === 'navigate'/)
  assert.match(swSource, /caches\.match\('\/index\.html', \{ ignoreSearch: true \}\)/)
  assert.match(swSource, /\/precache-manifest\.json/)

  // Verify registerServiceWorker skips duplicate registration and registers on localhost
  const { registerServiceWorker } = await import('../src/pwa/registerSW.js')
  let registerCalls = 0
  const prevWin = globalThis.window
  const prevDoc = globalThis.document
  const prevNav = globalThis.navigator

  Object.defineProperty(globalThis, 'window', {
    value: { location: { hostname: 'localhost' }, addEventListener: () => {} },
    configurable: true,
  })
  Object.defineProperty(globalThis, 'document', {
    value: { readyState: 'complete' },
    configurable: true,
  })
  Object.defineProperty(globalThis, 'navigator', {
    value: {
      serviceWorker: {
        getRegistration: async () => null,
        register: async (path, opts) => {
          registerCalls += 1
          assert.equal(path, '/sw.js')
          assert.equal(opts.scope, '/')
          return { scope: '/' }
        },
      },
    },
    configurable: true,
  })

  await registerServiceWorker()
  await registerServiceWorker() // second call must be a no-op
  assert.equal(registerCalls, 1)

  Object.defineProperty(globalThis, 'window', { value: prevWin, configurable: true })
  Object.defineProperty(globalThis, 'document', { value: prevDoc, configurable: true })
  Object.defineProperty(globalThis, 'navigator', { value: prevNav, configurable: true })
})
