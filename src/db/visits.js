import { getAll, getById, count, put, bulkPut } from './index.js'
import { buildSyncMetadata, deleteWithOutbox, enqueueOutbox } from './syncOutbox.js'

const STORE = 'visits'

export const VISIT_TYPES = [
  'Home Visit',
  'Antenatal Check-up',
  'Postnatal Care',
  'Immunization',
  'Follow-up Check',
  'General Screening',
]

export const VISIT_STATUSES = [
  'Completed',
  'Scheduled',
  'Follow-up Required',
  'Missed',
]

// pendingSync marks records not yet uploaded. Real sync arrives with Supabase.
export async function listVisits() {
  const all = await getAll(STORE)
  return all.sort((a, b) => {
    const dateCmp = (b.visitDate || '').localeCompare(a.visitDate || '')
    return dateCmp !== 0 ? dateCmp : (b.updatedAt || '').localeCompare(a.updatedAt || '')
  })
}

export const getVisitById = (id) => getById(STORE, id)

export const countVisits = () => count(STORE)

export async function getRecentVisits(limit = 5) {
  const all = await listVisits()
  return all.slice(0, limit)
}

export async function saveVisit(data) {
  if (!data.patientId || !data.householdId) {
    throw new Error('Visit must be linked to an existing patient and household.')
  }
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
  await enqueueOutbox({ entityType: 'visits', localId: record.id, operation: 'upsert' })
  return record
}

export const deleteVisit = (id) => deleteWithOutbox(STORE, 'visits', id)

// SYNTHETIC demo records, only added when the user clicks "Load sample visits".
// Every sample visit is linked to an existing patientId and its householdId.
export async function seedSampleVisits(patients) {
  const validPatients = (patients || []).filter((p) => p.id && p.householdId)
  if (!validPatients.length) return
  const now = new Date().toISOString()
  const today = now.slice(0, 10)
  const dayOffset = (days) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }

  const samples = [
    [dayOffset(0), 'Antenatal Check-up', 'BP normal, iron tablets taken regularly.', 'Provided IFA refill and dietary counseling.', dayOffset(14), 'Completed'],
    [dayOffset(-1), 'Immunization', 'Due for routine pentavalent booster.', 'Administered vaccine and updated card.', dayOffset(28), 'Completed'],
    [dayOffset(-2), 'Follow-up Check', 'Mild blood pressure elevation noted.', 'Advised low-salt diet and doctor review.', dayOffset(5), 'Follow-up Required'],
    [dayOffset(2), 'Postnatal Care', 'Scheduled home check for mother and newborn.', 'Confirm feeding and weight gain.', '', 'Scheduled'],
    [dayOffset(-4), 'Home Visit', 'Family was away during morning round.', 'Left reminder note for next visit.', today, 'Missed'],
  ]

  const rows = samples.map(([visitDate, visitType, observations, actionTaken, followUpDate, status], i) => {
    const patient = validPatients[i % validPatients.length]
    return {
      id: crypto.randomUUID(),
      patientId: patient.id,
      householdId: patient.householdId,
      visitDate,
      visitType,
      observations,
      actionTaken,
      followUpDate,
      status,
      createdAt: now,
      updatedAt: now,
      pendingSync: true,
    }
  })

  await bulkPut(STORE, rows)
}
