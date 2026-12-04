import { getAll, getById, put, remove } from './index.js'

export const OUTBOX_STORE = 'syncOutbox'
export const SYNC_ENTITY_ORDER = ['households', 'patients', 'visits', 'followups']
export const SYNC_UPDATED_EVENT = 'sc-sync-updated'

/**
 * Notify UI listeners (SyncStatusBadge, SyncPage, Dashboard) that local
 * sync queue state changed. Safe in non-browser/Node test environments.
 */
export function notifySyncUpdated() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(SYNC_UPDATED_EVENT))
  }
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

export async function enqueueOutbox({ entityType, localId, operation = 'upsert', payload = null }) {
  if (!SYNC_ENTITY_ORDER.includes(entityType)) {
    throw new Error(`Unsupported sync entity type: ${entityType}`)
  }
  const now = new Date().toISOString()
  const id = makeOutboxId(entityType, localId)
  const existing = await getOutboxItem(id)
  const item = {
    id,
    entityType,
    localId,
    operation,
    payload,
    status: 'pending',
    attempts: existing?.attempts || 0,
    lastError: null,
    nextRetryAt: null,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }
  await put(OUTBOX_STORE, item)
  notifySyncUpdated()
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
  return {
    remoteId: data?.remoteId ?? existing?.remoteId ?? null,
    lastSyncedAt: data?.lastSyncedAt ?? existing?.lastSyncedAt ?? null,
    pendingSync: true,
    syncStatus: 'pending',
    syncError: null,
  }
}

export async function deleteWithOutbox(store, entityType, id) {
  const existing = await getById(store, id)
  await remove(store, id)
  if (existing?.remoteId) {
    await enqueueOutbox({
      entityType,
      localId: id,
      operation: 'delete',
      payload: { remoteId: existing.remoteId },
    })
  } else {
    await removeOutboxItem(makeOutboxId(entityType, id))
  }
}
