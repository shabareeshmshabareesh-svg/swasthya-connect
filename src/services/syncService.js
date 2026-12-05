import { getAll, getById, put } from '../db/index.js'
import {
  listOutbox,
  removeOutboxItem,
  updateOutboxItem,
  notifySyncUpdated,
  SYNC_ENTITY_ORDER,
  SYNC_REQUESTED_EVENT,
} from '../db/syncOutbox.js'
import {
  CONNECTIVITY_EVENT,
  NETWORK_STATES,
  reportCloudReachability,
  verifyCloudConnectivity,
} from './networkStatus.js'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

const LAST_SYNC_KEY = 'sc_last_sync_at'
const REQUEST_TIMEOUT_MS = 12000
export const SYNC_PROGRESS_EVENT = 'sc-sync-progress'

let inFlightSync = null
let syncingState = false

function emitSyncProgress(syncing) {
  syncingState = Boolean(syncing)
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(SYNC_PROGRESS_EVENT, { detail: { syncing: syncingState } }))
  }
}

export function isSyncInProgress() {
  return syncingState
}

export function computeBackoffMs(attempts) {
  return Math.min(5 * 60 * 1000, 2000 * 2 ** Math.max(0, attempts - 1))
}

export function isPermanentAuthError(err) {
  const status = err?.status || err?.code
  const msg = String(err?.message || '').toLowerCase()
  return (
    status === 401 ||
    status === 'PGRST301' ||
    msg.includes('jwt') ||
    msg.includes('not authenticated') ||
    msg.includes('invalid token') ||
    msg.includes('session_not_found')
  )
}

export function isPermissionDeniedError(err) {
  const status = err?.status || err?.code
  const msg = String(err?.message || '').toLowerCase()
  return (
    status === 403 ||
    status === '42501' ||
    msg.includes('permission denied') ||
    msg.includes('row-level security')
  )
}

export function isNetworkOrTimeoutError(err) {
  const msg = String(err?.message || '').toLowerCase()
  return (
    err?.name === 'AbortError' ||
    msg.includes('timed out') ||
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('fetch')
  )
}

function withTimeout(promise, ms = REQUEST_TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Sync request timed out')), ms)
    ),
  ])
}

export function getLastSyncAt() {
  try {
    return localStorage.getItem(LAST_SYNC_KEY) || null
  } catch {
    return null
  }
}

function setLastSyncAt(iso) {
  try {
    localStorage.setItem(LAST_SYNC_KEY, iso)
  } catch {
    // ignore storage quota errors
  }
}

export async function getSyncSummary() {
  const [outbox, households, patients, visits, followups] = await Promise.all([
    listOutbox(),
    getAll('households'),
    getAll('patients'),
    getAll('visits'),
    getAll('followups'),
  ])

  const allRecords = [...households, ...patients, ...visits, ...followups]
  const syncedCount = allRecords.filter(
    (r) => r.syncStatus === 'synced' || (!r.pendingSync && r.remoteId)
  ).length
  const errorCount = outbox.filter((i) => i.status === 'error').length
  const conflictCount = outbox.filter((i) => i.status === 'conflict').length
  const authRequiredCount = outbox.filter((i) => i.status === 'auth_required').length
  const pendingCount = outbox.filter((i) => i.status === 'pending').length

  return {
    totalLocal: allRecords.length,
    syncedCount,
    pendingCount,
    errorCount,
    conflictCount,
    authRequiredCount,
    totalOutbox: outbox.length,
    lastSyncAt: getLastSyncAt(),
    items: outbox,
  }
}

async function resolveRemoteId(client, entityType, localId, userId) {
  if (!localId) return null
  const localRecord = await getById(entityType, localId)
  if (localRecord?.remoteId) return localRecord.remoteId

  const { data } = await withTimeout(
    client
      .from(entityType)
      .select('id')
      .eq('created_by', userId)
      .eq('local_id', localId)
      .maybeSingle()
  )

  if (data?.id && localRecord) {
    await put(entityType, { ...localRecord, remoteId: data.id })
  }
  return data?.id || null
}

function mapHouseholdPayload(record, userId) {
  return {
    local_id: record.id,
    head_name: record.headName || '',
    village_name: record.village || '',
    village_id: record.villageId || null,
    address: record.address || '',
    members: Number(record.members) || 1,
    phone: record.phone || '',
    notes: record.notes || '',
    created_by: userId,
  }
}

async function buildRemotePayload(client, entityType, record, userId) {
  if (entityType === 'households') {
    return mapHouseholdPayload(record, userId)
  }

  const householdRemoteId = await resolveRemoteId(client, 'households', record.householdId, userId)
  if (!householdRemoteId) {
    throw new Error('Parent household must be synced before this record.')
  }

  if (entityType === 'patients') {
    return {
      local_id: record.id,
      household_id: householdRemoteId,
      full_name: record.fullName || '',
      age: Number(record.age) || 0,
      gender: record.gender || 'Other',
      phone_number: record.phoneNumber || '',
      date_of_birth: record.dateOfBirth || null,
      health_category: record.healthCategory || 'General',
      address: record.address || '',
      notes: record.notes || '',
      created_by: userId,
    }
  }

  const patientRemoteId = await resolveRemoteId(client, 'patients', record.patientId, userId)
  if (!patientRemoteId) {
    throw new Error('Parent patient must be synced before this record.')
  }

  if (entityType === 'visits') {
    return {
      local_id: record.id,
      patient_id: patientRemoteId,
      household_id: householdRemoteId,
      visit_date: record.visitDate || new Date().toISOString().slice(0, 10),
      visit_type: record.visitType || 'Home Visit',
      observations: record.observations || '',
      action_taken: record.actionTaken || '',
      follow_up_date: record.followUpDate || null,
      status: record.status || 'Completed',
      created_by: userId,
    }
  }

  if (entityType === 'followups') {
    const visitRemoteId = record.visitId
      ? await resolveRemoteId(client, 'visits', record.visitId, userId)
      : null
    return {
      local_id: record.id,
      patient_id: patientRemoteId,
      household_id: householdRemoteId,
      visit_id: visitRemoteId,
      due_date: record.scheduledDate || record.dueDate || new Date().toISOString().slice(0, 10),
      reason: record.reason || 'Follow-up check',
      notes: record.notes || '',
      status: record.status || 'Pending',
      completed_date: record.completedDate || null,
      created_by: userId,
    }
  }

  throw new Error(`Unknown entity type: ${entityType}`)
}

export const CONFLICT_FIELDS_BY_ENTITY = {
  households: ['headName', 'village', 'address', 'members', 'phone', 'notes'],
  patients: ['fullName', 'age', 'gender', 'phoneNumber', 'dateOfBirth', 'healthCategory', 'address', 'notes'],
  visits: ['visitDate', 'visitType', 'observations', 'actionTaken', 'followUpDate', 'status'],
  followups: ['scheduledDate', 'reason', 'notes', 'status', 'completedDate'],
}

export function mapRemoteToLocal(entityType, remoteRow) {
  if (!remoteRow) return {}
  if (entityType === 'households') {
    return {
      headName: remoteRow.head_name ?? '',
      village: remoteRow.village_name ?? '',
      address: remoteRow.address ?? '',
      members: Number(remoteRow.members) || 1,
      phone: remoteRow.phone ?? '',
      notes: remoteRow.notes ?? '',
    }
  }
  if (entityType === 'patients') {
    return {
      fullName: remoteRow.full_name ?? '',
      age: remoteRow.age ?? '',
      gender: remoteRow.gender ?? '',
      phoneNumber: remoteRow.phone_number ?? '',
      dateOfBirth: remoteRow.date_of_birth ?? '',
      healthCategory: remoteRow.health_category ?? '',
      address: remoteRow.address ?? '',
      notes: remoteRow.notes ?? '',
    }
  }
  if (entityType === 'visits') {
    return {
      visitDate: remoteRow.visit_date ?? '',
      visitType: remoteRow.visit_type ?? '',
      observations: remoteRow.observations ?? '',
      actionTaken: remoteRow.action_taken ?? '',
      followUpDate: remoteRow.follow_up_date ?? '',
      status: remoteRow.status ?? '',
    }
  }
  if (entityType === 'followups') {
    return {
      scheduledDate: remoteRow.due_date ?? '',
      reason: remoteRow.reason ?? '',
      notes: remoteRow.notes ?? '',
      status: remoteRow.status ?? '',
      completedDate: remoteRow.completed_date ?? '',
    }
  }
  return {}
}

export function computeConflictingFields(entityType, localRecord, remoteMapped) {
  const fields = CONFLICT_FIELDS_BY_ENTITY[entityType] || []
  const conflicts = []
  for (const field of fields) {
    const localVal = localRecord?.[field] ?? ''
    const remoteVal = remoteMapped?.[field] ?? ''
    if (String(localVal) !== String(remoteVal)) {
      conflicts.push({
        field,
        localValue: localVal,
        remoteValue: remoteVal,
      })
    }
  }
  return conflicts
}

async function fetchServerConflict(client, entityType, record) {
  if (!record.remoteId || !record.lastSyncedAt) return null
  const { data, error } = await withTimeout(
    client.from(entityType).select('*').eq('id', record.remoteId).maybeSingle()
  )

  if (error || !data?.updated_at) return null
  if (new Date(data.updated_at).getTime() <= new Date(record.lastSyncedAt).getTime()) {
    return null
  }

  const remoteSnapshot = mapRemoteToLocal(entityType, data)
  const conflictingFields = computeConflictingFields(entityType, record, remoteSnapshot)
  if (conflictingFields.length === 0) return null

  return {
    remoteUpdatedAt: data.updated_at,
    remoteSnapshot,
    conflictingFields,
  }
}

export async function syncNow({
  force = false,
  onlyOutboxId = null,
  client = supabase,
  configured = isSupabaseConfigured,
  online = typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine,
} = {}) {
  if (inFlightSync) return inFlightSync

  inFlightSync = (async () => {
    emitSyncProgress(true)

    if (!configured || !client) {
      return {
        status: 'unconfigured',
        synced: 0,
        failed: 0,
        conflicts: 0,
        authExpired: false,
        message: 'Cloud sync is unavailable until Supabase is configured.',
      }
    }

    if (!online) {
      reportCloudReachability(false)
      return {
        status: 'offline',
        synced: 0,
        failed: 0,
        conflicts: 0,
        authExpired: false,
        message: 'Offline — records stay safely saved on this device.',
      }
    }

    let sessionData
    let sessionErr
    try {
      const res = await withTimeout(client.auth.getSession())
      sessionData = res?.data
      sessionErr = res?.error
    } catch (err) {
      if (isNetworkOrTimeoutError(err)) reportCloudReachability(false)
      return {
        status: 'offline',
        synced: 0,
        failed: 0,
        conflicts: 0,
        authExpired: false,
        message: 'Cloud unreachable — records stay safely saved on this device.',
      }
    }

    const userId = sessionData?.session?.user?.id
    if (sessionErr || !userId) {
      return {
        status: 'auth_required',
        synced: 0,
        failed: 0,
        conflicts: 0,
        authExpired: Boolean(sessionErr),
        message: 'Sign in with your Supabase account to synchronize records.',
      }
    }

    // Verify worker profile exists, is_active === true, and village is assigned (non-supervisors)
    try {
      const { data: profile, error: profileErr } = await withTimeout(
        client.from('profiles').select('id, role, is_active, village_id').eq('id', userId).maybeSingle()
      )
      if (profileErr) {
        if (isNetworkOrTimeoutError(profileErr)) {
          reportCloudReachability(false)
          return {
            status: 'offline',
            synced: 0,
            failed: 0,
            conflicts: 0,
            authExpired: false,
            message: 'Cloud unreachable — records stay safely saved on this device.',
          }
        }
        reportCloudReachability(true)
        if (isPermanentAuthError(profileErr)) {
          return {
            status: 'auth_required',
            synced: 0,
            failed: 0,
            conflicts: 0,
            authExpired: true,
            message: 'Sign in required.',
          }
        }
        if (isPermissionDeniedError(profileErr)) {
          return {
            status: 'permission_denied',
            synced: 0,
            failed: 0,
            conflicts: 0,
            authExpired: false,
            message: 'Permission denied while verifying worker profile.',
          }
        }
        return {
          status: 'permission_denied',
          synced: 0,
          failed: 0,
          conflicts: 0,
          authExpired: false,
          message: 'Permission denied while verifying worker profile.',
        }
      }
      reportCloudReachability(true)
      if (!profile) {
        return {
          status: 'profile_missing',
          synced: 0,
          failed: 0,
          conflicts: 0,
          authExpired: true,
          message: 'Worker profile missing. Contact your supervisor.',
        }
      }
      if (profile.is_active !== true) {
        return {
          status: 'inactive_account',
          synced: 0,
          failed: 0,
          conflicts: 0,
          authExpired: true,
          message: 'Account inactive — Contact supervisor',
        }
      }
      if (profile.role !== 'supervisor' && !profile.village_id) {
        return {
          status: 'unassigned_village',
          synced: 0,
          failed: 0,
          conflicts: 0,
          authExpired: true,
          message: 'Account pending administrator village assignment.',
        }
      }
    } catch (err) {
      if (isNetworkOrTimeoutError(err)) {
        reportCloudReachability(false)
        return {
          status: 'offline',
          synced: 0,
          failed: 0,
          conflicts: 0,
          authExpired: false,
          message: 'Cloud unreachable — records stay safely saved on this device.',
        }
      }
      return {
        status: 'auth_required',
        synced: 0,
        failed: 0,
        conflicts: 0,
        authExpired: true,
        message: 'Sign in required.',
      }
    }

    const outbox = await listOutbox()
    const nowMs = Date.now()
    let synced = 0
    let failed = 0
    let conflicts = 0
    let authExpired = false

    // Process strictly in dependency order: households -> patients -> visits -> followups
    for (const entityType of SYNC_ENTITY_ORDER) {
      if (authExpired) break

      const entityItems = outbox.filter((item) => {
        if (item.entityType !== entityType) return false
        if (onlyOutboxId && item.id !== onlyOutboxId) return false
        // Never upload Local Demo Mode records or another user's records
        if (item.createdInDemo) return false
        if (item.ownerUserId && item.ownerUserId !== userId) return false
        if (!force && item.nextRetryAt && new Date(item.nextRetryAt).getTime() > nowMs) {
          return false
        }
        return true
      })

      for (const item of entityItems) {
        try {
          if (item.operation === 'delete') {
            if (item.payload?.remoteId) {
              const { error } = await withTimeout(
                client
                  .from(entityType)
                  .delete()
                  .eq('id', item.payload.remoteId)
                  .eq('created_by', userId)
              )
              if (error) throw error
            }
            reportCloudReachability(true)
            await removeOutboxItem(item.id)
            synced += 1
            continue
          }

          const localRecord = await getById(entityType, item.localId)
          if (!localRecord) {
            failed += 1
            await updateOutboxItem({
              ...item,
              status: 'error',
              attempts: (item.attempts || 0) + 1,
              lastError: 'Local record could not be found in IndexedDB.',
            })
            continue
          }

          // Ownership & demo safety guard
          if (
            localRecord.createdInDemo ||
            (localRecord.ownerUserId && localRecord.ownerUserId !== userId)
          ) {
            continue
          }

          if (!force) {
            const conflict = await fetchServerConflict(client, entityType, localRecord)
            if (conflict) {
              conflicts += 1
              await put(entityType, {
                ...localRecord,
                syncStatus: 'conflict',
                syncError: `Conflict in ${conflict.conflictingFields.map((c) => c.field).join(', ')}.`,
              })
              await updateOutboxItem({
                ...item,
                status: 'conflict',
                lastError: `Server record updated more recently (${conflict.conflictingFields.length} field difference${conflict.conflictingFields.length === 1 ? '' : 's'}). Review required.`,
                conflictData: conflict,
              })
              continue
            }
          }

          const payload = await buildRemotePayload(client, entityType, localRecord, userId)
          const { data, error } = await withTimeout(
            client
              .from(entityType)
              .upsert(payload, { onConflict: 'created_by,local_id' })
              .select('id, updated_at')
              .single()
          )

          if (error) throw error
          reportCloudReachability(true)

          const syncedAt = data?.updated_at || new Date().toISOString()
          await put(entityType, {
            ...localRecord,
            ownerUserId: userId,
            remoteId: data?.id || localRecord.remoteId || null,
            lastSyncedAt: syncedAt,
            pendingSync: false,
            syncStatus: 'synced',
            syncError: null,
          })
          await removeOutboxItem(item.id)
          synced += 1
        } catch (err) {
          if (isNetworkOrTimeoutError(err)) {
            reportCloudReachability(false)
          }

          if (isPermanentAuthError(err)) {
            reportCloudReachability(true)
            authExpired = true
            failed += 1
            await updateOutboxItem({
              ...item,
              status: 'auth_required',
              nextRetryAt: null,
              lastError: 'Session expired. Please sign in again to continue syncing.',
            })
            break
          }

          failed += 1
          const attempts = (item.attempts || 0) + 1
          const message = err?.message || 'Sync failed.'
          const localRecord = await getById(entityType, item.localId)
          if (localRecord) {
            await put(entityType, {
              ...localRecord,
              syncStatus: 'error',
              syncError: message,
            })
          }
          await updateOutboxItem({
            ...item,
            status: 'error',
            attempts,
            lastError: message,
            nextRetryAt: new Date(Date.now() + computeBackoffMs(attempts)).toISOString(),
          })
        }
      }
    }

    if (synced > 0) {
      setLastSyncAt(new Date().toISOString())
    }
    notifySyncUpdated()

    if (authExpired) {
      return {
        status: 'auth_required',
        synced,
        failed,
        conflicts,
        authExpired: true,
        message: 'Session expired. Your records are safe on this device—sign in again to sync.',
      }
    }

    return {
      status: failed > 0 || conflicts > 0 ? 'partial' : 'ok',
      synced,
      failed,
      conflicts,
      authExpired: false,
      message:
        synced > 0 && failed === 0 && conflicts === 0
          ? `Synced ${synced} record${synced === 1 ? '' : 's'} to Supabase.`
          : `Synced ${synced}, failed ${failed}, conflicts ${conflicts}.`,
    }
  })()

  try {
    return await inFlightSync
  } finally {
    inFlightSync = null
    emitSyncProgress(false)
  }
}

/**
 * Resolves a conflicted outbox item using 'keep_local', 'keep_server', or 'merge'.
 * 'keep_server' writes directly to IndexedDB and removes the outbox item without
 * re-enqueueing an upload (preventing sync loops).
 */
export async function resolveSyncConflict(
  outboxId,
  { strategy, resolvedFields = {}, client = supabase, configured = isSupabaseConfigured, online } = {}
) {
  const outbox = await listOutbox()
  const item = outbox.find((i) => i.id === outboxId)
  if (!item) {
    return { status: 'not_found', message: 'Conflict item no longer exists in queue.' }
  }

  if (strategy === 'keep_local') {
    return syncNow({ force: true, onlyOutboxId: outboxId, client, configured, online })
  }

  const localRecord = await getById(item.entityType, item.localId)
  if (!localRecord) {
    await removeOutboxItem(outboxId)
    return { status: 'ok', message: 'Local record missing; removed stale queue entry.' }
  }

  if (strategy === 'keep_server') {
    const remoteSnapshot = item.conflictData?.remoteSnapshot
    if (!remoteSnapshot) {
      throw new Error('Server snapshot is unavailable for Keep Server resolution.')
    }
    await put(item.entityType, {
      ...localRecord,
      ...remoteSnapshot,
      lastSyncedAt: item.conflictData?.remoteUpdatedAt || new Date().toISOString(),
      pendingSync: false,
      syncStatus: 'synced',
      syncError: null,
    })
    await removeOutboxItem(outboxId)
    notifySyncUpdated()
    return { status: 'ok', resolved: 'keep_server', message: 'Kept server version locally.' }
  }

  if (strategy === 'merge') {
    const remoteSnapshot = item.conflictData?.remoteSnapshot || {}
    const mergedPatch = {}
    for (const [field, choice] of Object.entries(resolvedFields)) {
      mergedPatch[field] = choice === 'server' ? remoteSnapshot[field] : localRecord[field]
    }
    await put(item.entityType, {
      ...localRecord,
      ...mergedPatch,
      pendingSync: true,
      syncStatus: 'pending',
      syncError: null,
    })
    return syncNow({ force: true, onlyOutboxId: outboxId, client, configured, online })
  }

  throw new Error(`Unsupported conflict resolution strategy: ${strategy}`)
}

export function startAutoSync() {
  if (typeof window === 'undefined') return () => {}

  let retryTimer = null

  const scheduleDueRetry = async () => {
    if (retryTimer) {
      window.clearTimeout(retryTimer)
      retryTimer = null
    }
    try {
      const outbox = await listOutbox()
      const dueTimes = outbox
        .filter((i) => i.status === 'error' && !i.createdInDemo && i.nextRetryAt)
        .map((i) => new Date(i.nextRetryAt).getTime())
        .filter((t) => Number.isFinite(t))

      if (dueTimes.length === 0) return
      const earliest = Math.min(...dueTimes)
      const delay = Math.max(250, Math.min(earliest - Date.now(), 5 * 60 * 1000))
      retryTimer = window.setTimeout(() => {
        if (typeof navigator === 'undefined' || navigator.onLine) {
          syncNow().finally(scheduleDueRetry)
        }
      }, delay)
    } catch {
      // ignore IndexedDB scheduling errors
    }
  }

  const trigger = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return
    const reachable = await verifyCloudConnectivity()
    if (!reachable) return
    await syncNow()
    await scheduleDueRetry()
  }

  const onVisibility = () => {
    if (!document.hidden) trigger()
  }

  const onSyncUpdated = () => {
    scheduleDueRetry()
  }

  const onConnectivityChanged = (e) => {
    if (e?.detail?.status === NETWORK_STATES.ONLINE) {
      syncNow().finally(scheduleDueRetry)
    }
  }

  // Trigger at startup when online
  trigger()

  window.addEventListener('online', trigger)
  window.addEventListener('focus', trigger)
  window.addEventListener(SYNC_REQUESTED_EVENT, trigger)
  window.addEventListener('sc-sync-updated', onSyncUpdated)
  window.addEventListener(CONNECTIVITY_EVENT, onConnectivityChanged)
  document.addEventListener('visibilitychange', onVisibility)

  const intervalId = window.setInterval(() => {
    if (typeof navigator === 'undefined' || navigator.onLine) {
      trigger()
    }
  }, 60 * 1000)

  return () => {
    if (retryTimer) window.clearTimeout(retryTimer)
    window.removeEventListener('online', trigger)
    window.removeEventListener('focus', trigger)
    window.removeEventListener(SYNC_REQUESTED_EVENT, trigger)
    window.removeEventListener('sc-sync-updated', onSyncUpdated)
    window.removeEventListener(CONNECTIVITY_EVENT, onConnectivityChanged)
    document.removeEventListener('visibilitychange', onVisibility)
    window.clearInterval(intervalId)
  }
}
