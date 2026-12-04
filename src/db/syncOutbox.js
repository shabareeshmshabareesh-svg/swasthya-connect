import { getAll, getById, put, remove, runMulti } from './index.js'

export const OUTBOX_STORE = 'syncOutbox'
export const SYNC_ENTITY_ORDER = ['households', 'patients', 'visits', 'followups']
export const SYNC_UPDATED_EVENT = 'sc-sync-updated'
export const SYNC_REQUESTED_EVENT = 'sc-sync-requested'

/**
 * Notify UI listeners (SyncStatusBadge, SyncPage, Dashboard) that local
 * sync queue state changed, and optionally request immediate auto-sync.
 */
export function notifySyncUpdated({ triggerSync = false } = {}) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(SYNC_UPDATED_EVENT))
    if (triggerSync) {
      window.dispatchEvent(new CustomEvent(SYNC_REQUESTED_EVENT))
    }
  }
}

export function getActiveAuthOwnership() {
  if (typeof localStorage === 'undefined') {
    return { ownerUserId: null, createdInDemo: true }
  }
  try {
    const demoRaw = localStorage.getItem('sc_session')
    if (demoRaw) {
      const demo = JSON.parse(demoRaw)
      if (demo?.authMode === 'demo') {
        return { ownerUserId: null, createdInDemo: true }
      }
    }
    const cachedRaw = localStorage.getItem('sc_cached_profile')
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw)
      if (cached?.userId) {
        return { ownerUserId: cached.userId, createdInDemo: false }
      }
    }
  } catch {
    // ignore malformed storage
  }
  return { ownerUserId: null, createdInDemo: false }
}

/**
 * Deterministic outbox key per entity + local record ID so repeated edits
 * to the same record coalesce into a single pending outbox item.
 */
export function makeOutboxId(entityType, localId) {
  return `${entityType}:${localId}`
}

export async function listOutbox() {
  const rows = await getAll(OUTBOX_STORE)
  return rows.sort((a, b) => {
    const orderDiff =
      SYNC_ENTITY_ORDER.indexOf(a.entityType) - SYNC_ENTITY_ORDER.indexOf(b.entityType)
    if (orderDiff !== 0) return orderDiff
    return (a.createdAt || '').localeCompare(b.createdAt || '')
  })
}

export async function getOutboxItem(id) {
  return getById(OUTBOX_STORE, id)
}

export function createOutboxEntry({
  entityType,
  localId,
  operation = 'upsert',
  payload = null,
  existingOutbox = null,
  ownership = getActiveAuthOwnership(),
}) {
  if (!SYNC_ENTITY_ORDER.includes(entityType)) {
    throw new Error(`Unsupported sync entity type: ${entityType}`)
  }
  const now = new Date().toISOString()
  return {
    id: makeOutboxId(entityType, localId),
    entityType,
    localId,
    operation,
    payload,
    ownerUserId: ownership.ownerUserId ?? existingOutbox?.ownerUserId ?? null,
    createdInDemo:
      typeof ownership.createdInDemo === 'boolean'
        ? ownership.createdInDemo
        : Boolean(existingOutbox?.createdInDemo),
    status: 'pending',
    attempts: existingOutbox?.attempts || 0,
    lastError: null,
    nextRetryAt: null,
    createdAt: existingOutbox?.createdAt || now,
    updatedAt: now,
  }
}

export async function enqueueOutbox({ entityType, localId, operation = 'upsert', payload = null }) {
  const id = makeOutboxId(entityType, localId)
  const existing = await getOutboxItem(id)
  const item = createOutboxEntry({
    entityType,
    localId,
    operation,
    payload,
    existingOutbox: existing,
  })
  await put(OUTBOX_STORE, item)
  notifySyncUpdated({ triggerSync: true })
  return item
}

export async function updateOutboxItem(item) {
  const updated = {
    ...item,
    updatedAt: new Date().toISOString(),
  }
  await put(OUTBOX_STORE, updated)
  notifySyncUpdated()
  return updated
}

export async function removeOutboxItem(id) {
  await remove(OUTBOX_STORE, id)
  notifySyncUpdated()
}

export function buildSyncMetadata(existing, data) {
  const ownership = getActiveAuthOwnership()
  return {
    remoteId: data?.remoteId ?? existing?.remoteId ?? null,
    lastSyncedAt: data?.lastSyncedAt ?? existing?.lastSyncedAt ?? null,
    ownerUserId: existing?.ownerUserId ?? ownership.ownerUserId ?? null,
    createdInDemo: existing?.createdInDemo ?? ownership.createdInDemo,
    pendingSync: true,
    syncStatus: 'pending',
    syncError: null,
  }
}

/**
 * Atomically persists a record and its outbox upsert in one IndexedDB transaction.
 */
export async function saveWithOutbox(store, entityType, record) {
  const outboxId = makeOutboxId(entityType, record.id)
  const existingOutbox = await getOutboxItem(outboxId)
  const outboxItem = createOutboxEntry({
    entityType,
    localId: record.id,
    operation: 'upsert',
    existingOutbox,
    ownership: {
      ownerUserId: record.ownerUserId ?? null,
      createdInDemo: Boolean(record.createdInDemo),
    },
  })

  await runMulti([store, OUTBOX_STORE], 'readwrite', (stores) => {
    stores[store].put(record)
    stores[OUTBOX_STORE].put(outboxItem)
  })
  notifySyncUpdated({ triggerSync: true })
  return record
}

/**
 * Atomically deletes a local record and either queues a remote delete (if already
 * synced to Supabase) or removes the unsynced pending outbox entry.
 */
export async function deleteWithOutbox(store, entityType, id) {
  const existing = await getById(store, id)
  const outboxId = makeOutboxId(entityType, id)

  if (existing?.remoteId) {
    const existingOutbox = await getOutboxItem(outboxId)
    const outboxItem = createOutboxEntry({
      entityType,
      localId: id,
      operation: 'delete',
      payload: { remoteId: existing.remoteId },
      existingOutbox,
      ownership: {
        ownerUserId: existing.ownerUserId ?? null,
        createdInDemo: Boolean(existing.createdInDemo),
      },
    })
    await runMulti([store, OUTBOX_STORE], 'readwrite', (stores) => {
      stores[store].delete(id)
      stores[OUTBOX_STORE].put(outboxItem)
    })
    notifySyncUpdated({ triggerSync: true })
  } else {
    await runMulti([store, OUTBOX_STORE], 'readwrite', (stores) => {
      stores[store].delete(id)
      stores[OUTBOX_STORE].delete(outboxId)
    })
    notifySyncUpdated()
  }
}
