import { getAll, getById, put } from '../db/index.js'
import {
  listOutbox,
  removeOutboxItem,
  updateOutboxItem,
  notifySyncUpdated,
  SYNC_ENTITY_ORDER,
} from '../db/syncOutbox.js'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

const LAST_SYNC_KEY = 'sc_last_sync_at'
let inFlightSync = null

export function computeBackoffMs(attempts) {
  return Math.min(5 * 60 * 1000, 2000 * 2 ** Math.max(0, attempts - 1))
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
  const syncedCount = allRecords.filter((r) => r.syncStatus === 'synced' || (!r.pendingSync && r.remoteId)).length
  const errorCount = outbox.filter((i) => i.status === 'error').length
  const conflictCount = outbox.filter((i) => i.status === 'conflict').length
  const pendingCount = outbox.filter((i) => i.status === 'pending').length

  return {
    totalLocal: allRecords.length,
    syncedCount,
    pendingCount,
    errorCount,
    conflictCount,
    totalOutbox: outbox.length,
    lastSyncAt: getLastSyncAt(),
    items: outbox,
  }
}

async function resolveRemoteId(client, entityType, localId, userId) {
  if (!localId) return null
  const localRecord = await getById(entityType, localId)
  if (localRecord?.remoteId) return localRecord.remoteId

  const { data } = await client
    .from(entityType)
    .select('id')
    .eq('created_by', userId)
    .eq('local_id', localId)
    .maybeSingle()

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

async function checkServerConflict(client, entityType, record) {
  if (!record.remoteId || !record.lastSyncedAt) return false
  const { data, error } = await client
    .from(entityType)
    .select('updated_at')
    .eq('id', record.remoteId)
    .maybeSingle()

  if (error || !data?.updated_at) return false
  return new Date(data.updated_at).getTime() > new Date(record.lastSyncedAt).getTime()
}

export async function syncNow({ force = false, onlyOutboxId = null } = {}) {
  if (inFlightSync) return inFlightSync

  inFlightSync = (async () => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        status: 'unconfigured',
        synced: 0,
        failed: 0,
        conflicts: 0,
        message: 'Cloud sync is not configured in this environment.',
      }
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        status: 'offline',
        synced: 0,
        failed: 0,
        conflicts: 0,
        message: 'Offline — records stay safely queued on this device until internet returns.',
      }
    }

    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData?.session?.user?.id
    if (!userId) {
      return {
        status: 'auth_required',
        synced: 0,
        failed: 0,
        conflicts: 0,
        message: 'Sign in with a Supabase account to sync local records to the cloud.',
      }
    }

    const outbox = await listOutbox()
    const nowMs = Date.now()
    let synced = 0
    let failed = 0
    let conflicts = 0

    // Process strictly in dependency order: households -> patients -> visits -> followups
    for (const entityType of SYNC_ENTITY_ORDER) {
      const entityItems = outbox.filter((item) => {
        if (item.entityType !== entityType) return false
        if (onlyOutboxId && item.id !== onlyOutboxId) return false
        if (!force && item.nextRetryAt && new Date(item.nextRetryAt).getTime() > nowMs) {
          return false
        }
        return true
      })

      for (const item of entityItems) {
        try {
          if (item.operation === 'delete') {
            if (item.payload?.remoteId) {
              const { error } = await supabase
                .from(entityType)
                .delete()
                .eq('id', item.payload.remoteId)
              if (error) throw error
            }
            await removeOutboxItem(item.id)
            synced += 1
            continue
          }

          const localRecord = await getById(entityType, item.localId)
          if (!localRecord) {
            await removeOutboxItem(item.id)
            continue
          }

          if (!force) {
            const hasConflict = await checkServerConflict(supabase, entityType, localRecord)
            if (hasConflict) {
              conflicts += 1
              await put(entityType, {
                ...localRecord,
                syncStatus: 'conflict',
                syncError: 'Server record was updated more recently.',
              })
              await updateOutboxItem({
                ...item,
                status: 'conflict',
                lastError: 'Server record was updated more recently. Review on Sync page.',
              })
              continue
            }
          }

          const payload = await buildRemotePayload(supabase, entityType, localRecord, userId)
          const { data, error } = await supabase
            .from(entityType)
            .upsert(payload, { onConflict: 'created_by,local_id' })
            .select('id, updated_at')
            .single()

          if (error) throw error

          const syncedAt = data?.updated_at || new Date().toISOString()
          await put(entityType, {
            ...localRecord,
            remoteId: data?.id || localRecord.remoteId || null,
            lastSyncedAt: syncedAt,
            pendingSync: false,
            syncStatus: 'synced',
            syncError: null,
          })
          await removeOutboxItem(item.id)
          synced += 1
        } catch (err) {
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

    return {
      status: failed > 0 || conflicts > 0 ? 'partial' : 'ok',
      synced,
      failed,
      conflicts,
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
  }
}

export function startAutoSync() {
  if (typeof window === 'undefined') return () => {}
  const onOnline = () => {
    syncNow()
  }
  window.addEventListener('online', onOnline)
  return () => window.removeEventListener('online', onOnline)
}
