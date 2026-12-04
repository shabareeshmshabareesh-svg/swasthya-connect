import { getAll, getById, count, put, bulkPut } from './index.js'
import { buildSyncMetadata, deleteWithOutbox, enqueueOutbox } from './syncOutbox.js'

const STORE = 'households'

// pendingSync marks records not yet uploaded. Real sync arrives with Supabase.
export async function listHouseholds() {
  const all = await getAll(STORE)
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export const countHouseholds = () => count(STORE)

export async function saveHousehold(data) {
  const now = new Date().toISOString()
  const existing = data.id ? await getById(STORE, data.id) : null
  const record = {
    ...data,
    id: data.id || crypto.randomUUID(),
    createdAt: data.createdAt || existing?.createdAt || now,
    updatedAt: now,
    ...buildSyncMetadata(existing, data),
  }
  await put(STORE, record)
  await enqueueOutbox({ entityType: 'households', localId: record.id, operation: 'upsert' })
  return record
}

export const deleteHousehold = (id) => deleteWithOutbox(STORE, 'households', id)

// SYNTHETIC demo records, only added when the user clicks "Load sample households".
export async function seedSampleHouseholds() {
  const now = new Date().toISOString()
  const rows = [
    ['Lakshmi', 'Village Cluster 1', 'House 12, near temple road', 5, '9000000001'],
    ['Ravi Kumar', 'Village Cluster 1', 'House 18, school lane', 4, '9000000002'],
    ['Meena', 'Village Cluster 2', 'House 3, tank bund road', 6, ''],
    ['Suresh', 'Village Cluster 2', 'House 27, main road', 3, '9000000004'],
    ['Parvathi', 'Village Cluster 3', 'House 8, anganwadi side', 7, '9000000005'],
    ['Mahesh', 'Village Cluster 3', 'House 41, canal road', 2, ''],
  ].map(([headName, village, address, members, phone]) => ({
    id: crypto.randomUUID(), headName, village, address, members, phone, notes: '',
    createdAt: now, updatedAt: now, pendingSync: true, syncStatus: 'pending', remoteId: null, lastSyncedAt: null, syncError: null,
  }))
  await bulkPut(STORE, rows)
  for (const r of rows) {
    await enqueueOutbox({ entityType: 'households', localId: r.id, operation: 'upsert' })
  }
}
