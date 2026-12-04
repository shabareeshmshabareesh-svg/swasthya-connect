import { getAll, getById, count, put, bulkPut } from './index.js'
import { buildSyncMetadata, deleteWithOutbox, enqueueOutbox } from './syncOutbox.js'

const STORE = 'patients'

export const HEALTH_CATEGORIES = [
  'General',
  'Pregnant Woman',
  'Lactating Mother',
  'Newborn / Infant',
  'Child (1–5 yrs)',
  'Elderly',
  'Chronic Illness',
]

export const GENDERS = ['Female', 'Male', 'Other']

// pendingSync marks records not yet uploaded. Real sync arrives with Supabase.
export async function listPatients() {
  const all = await getAll(STORE)
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export const countPatients = () => count(STORE)

export async function savePatient(data) {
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
  await enqueueOutbox({ entityType: 'patients', localId: record.id, operation: 'upsert' })
  return record
}

export const deletePatient = (id) => deleteWithOutbox(STORE, 'patients', id)

// SYNTHETIC demo records, only added when the user clicks "Load sample patients".
// Every sample patient is linked to an existing householdId.
export async function seedSamplePatients(households) {
  if (!households?.length) return
  const now = new Date().toISOString()
  const samples = [
    ['Anitha Devi', 26, 'Female', '9000001001', '1999-05-14', 'Pregnant Woman', 'Near temple road', '2nd trimester antenatal check'],
    ['Kiran Kumar', 3, 'Male', '', '2023-08-20', 'Child (1–5 yrs)', 'School lane', 'Due for booster dose'],
    ['Shanta Bai', 68, 'Female', '9000001003', '1958-02-11', 'Elderly', 'Tank bund road', 'Regular BP monitoring'],
    ['Ramesh Babu', 52, 'Male', '9000001004', '1974-11-03', 'Chronic Illness', 'Main road', 'Diabetes follow-up'],
    ['Kavitha', 24, 'Female', '9000001005', '2002-01-25', 'Lactating Mother', 'Anganwadi side', 'Postnatal nutrition support'],
    ['Baby Aarav', 0, 'Male', '', '2026-10-12', 'Newborn / Infant', 'Canal road', 'Weight and immunization check'],
  ]
  const rows = samples.map(([fullName, age, gender, phoneNumber, dateOfBirth, healthCategory, address, notes], i) => ({
    id: crypto.randomUUID(),
    householdId: households[i % households.length].id,
    fullName,
    age,
    gender,
    phoneNumber,
    dateOfBirth,
    healthCategory,
    address,
    notes,
    createdAt: now,
    updatedAt: now,
    pendingSync: true,
  }))
  await bulkPut(STORE, rows)
}
