import { getAll, getById, count, put, bulkPut } from './index.js'
import { buildSyncMetadata, deleteWithOutbox, enqueueOutbox } from './syncOutbox.js'

const STORE = 'followups'

export const FOLLOWUP_STATUSES = ['Pending', 'Completed', 'Overdue', 'Cancelled']

export function getTodayDate() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Completed and Cancelled follow-ups are never marked Overdue.
export function resolveFollowUpStatus(followUp, today = getTodayDate()) {
  if (!followUp) return 'Pending'
  if (followUp.status === 'Completed' || followUp.status === 'Cancelled') {
    return followUp.status
  }
  if (followUp.scheduledDate && followUp.scheduledDate < today) {
    return 'Overdue'
  }
  return followUp.status || 'Pending'
}

function normalizeFollowUp(record, today = getTodayDate()) {
  if (!record) return null
  return { ...record, status: resolveFollowUpStatus(record, today) }
}

// pendingSync marks records not yet uploaded. Real sync arrives with Supabase.
export async function listFollowUps() {
  const all = await getAll(STORE)
  const today = getTodayDate()
  return all
    .map((item) => normalizeFollowUp(item, today))
    .sort((a, b) => {
      const dateCmp = (a.scheduledDate || '').localeCompare(b.scheduledDate || '')
      return dateCmp !== 0 ? dateCmp : (b.updatedAt || '').localeCompare(a.updatedAt || '')
    })
}

export async function getFollowUpById(id) {
  const record = await getById(STORE, id)
  return normalizeFollowUp(record)
}

export const countFollowUps = () => count(STORE)

export async function getUpcomingFollowUps() {
  const today = getTodayDate()
  const all = await listFollowUps()
  return all.filter((f) => f.status === 'Pending' && f.scheduledDate >= today)
}

export async function getOverdueFollowUps() {
  const all = await listFollowUps()
  return all.filter((f) => f.status === 'Overdue')
}

export async function getFollowUpsByPatient(patientId) {
  const all = await listFollowUps()
  return all.filter((f) => f.patientId === patientId)
}

export async function saveFollowUp(data) {
  if (!data.patientId || !data.householdId) {
    throw new Error('Follow-up must be linked to an existing patient and household.')
  }
  const now = new Date().toISOString()
  const today = getTodayDate()
  const existing = data.id ? await getById(STORE, data.id) : null
  const isCompleted = data.status === 'Completed'
  const record = {
    ...data,
    id: data.id || crypto.randomUUID(),
    visitId: data.visitId || '',
    notes: data.notes || '',
    completedDate: isCompleted ? data.completedDate || today : '',
    createdAt: data.createdAt || existing?.createdAt || now,
    updatedAt: now,
    ...buildSyncMetadata(existing, data),
  }
  await put(STORE, record)
  await enqueueOutbox({ entityType: 'followups', localId: record.id, operation: 'upsert' })
  return normalizeFollowUp(record, today)
}

export const deleteFollowUp = (id) => deleteWithOutbox(STORE, 'followups', id)

// SYNTHETIC demo records, only added when the user clicks "Load sample follow-ups".
// Every sample follow-up is linked to an existing patientId and its householdId.
export async function seedSampleFollowUps(patients, visits = []) {
  const validPatients = (patients || []).filter((p) => p.id && p.householdId)
  if (!validPatients.length) return

  const now = new Date().toISOString()
  const dayOffset = (days) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const samples = [
    [dayOffset(2), 'Antenatal iron & BP check', 'Verify IFA tablet adherence.', 'Pending', ''],
    [dayOffset(5), 'Child immunization reminder', 'Remind family about pentavalent dose.', 'Pending', ''],
    [dayOffset(-3), 'Postnatal weight check', 'Missed earlier slot; reschedule home visit.', 'Pending', ''],
    [dayOffset(-7), 'Blood pressure re-check', 'Recorded normal reading on follow-up.', 'Completed', dayOffset(-6)],
    [dayOffset(1), 'Nutrition counseling', 'Family relocated temporarily.', 'Cancelled', ''],
  ]

  const rows = samples.map(([scheduledDate, reason, notes, status, completedDate], i) => {
    const patient = validPatients[i % validPatients.length]
    const linkedVisit = visits.find((v) => v.patientId === patient.id)
    return {
      id: crypto.randomUUID(),
      patientId: patient.id,
      householdId: patient.householdId,
      visitId: linkedVisit ? linkedVisit.id : '',
      scheduledDate,
      reason,
      notes,
      status,
      completedDate,
      createdAt: now,
      updatedAt: now,
      pendingSync: true,
    }
  })

  await bulkPut(STORE, rows)
}
