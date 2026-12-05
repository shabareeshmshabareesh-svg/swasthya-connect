import { listHouseholds } from '../db/households.js'
import { listPatients } from '../db/patients.js'
import { listVisits } from '../db/visits.js'
import { listFollowUps, getFollowUpById, saveFollowUp, getTodayDate } from '../db/followups.js'

const inFlightCompletions = new Set()

export async function getPatientHistory(patientId) {
  if (!patientId) return null
  const [patients, households, visits, followUps] = await Promise.all([
    listPatients(),
    listHouseholds(),
    listVisits(),
    listFollowUps(),
  ])

  const patient = patients.find((p) => p.id === patientId) || null
  if (!patient) return null

  const household = households.find((h) => h.id === patient.householdId) || null
  const patientVisits = visits
    .filter((v) => v.patientId === patient.id)
    .sort((a, b) => (b.visitDate || '').localeCompare(a.visitDate || ''))

  const patientFollowUps = followUps.filter((f) => f.patientId === patient.id)
  const today = getTodayDate()

  return {
    patient,
    household,
    visits: patientVisits,
    followUps: patientFollowUps,
    overdueFollowUps: patientFollowUps.filter((f) => f.status === 'Overdue'),
    upcomingFollowUps: patientFollowUps.filter(
      (f) => f.status === 'Pending' && (f.scheduledDate || '') >= today
    ),
  }
}

export async function getHouseholdHistory(householdId) {
  if (!householdId) return null
  const [households, patients, visits, followUps] = await Promise.all([
    listHouseholds(),
    listPatients(),
    listVisits(),
    listFollowUps(),
  ])

  const household = households.find((h) => h.id === householdId) || null
  if (!household) return null

  const members = patients.filter((p) => p.householdId === household.id)
  const memberIds = new Set(members.map((m) => m.id))

  const householdVisits = visits
    .filter((v) => v.householdId === household.id || memberIds.has(v.patientId))
    .sort((a, b) => (b.visitDate || '').localeCompare(a.visitDate || ''))

  const householdFollowUps = followUps.filter(
    (f) => f.householdId === household.id || memberIds.has(f.patientId)
  )

  return {
    household,
    members,
    visits: householdVisits,
    followUps: householdFollowUps,
  }
}

/**
 * Marks a follow-up Completed atomically via saveFollowUp() (which writes to
 * IndexedDB and syncOutbox in one transaction). Prevents duplicate completions
 * from repeated clicks or already-completed records.
 */
export async function completeFollowUpById(followUpId) {
  if (!followUpId) {
    throw new Error('Follow-up ID is required.')
  }
  if (inFlightCompletions.has(followUpId)) {
    return { status: 'duplicate_prevented', followUp: null }
  }

  inFlightCompletions.add(followUpId)
  try {
    const existing = await getFollowUpById(followUpId)
    if (!existing) {
      throw new Error('Follow-up record was not found.')
    }
    if (existing.status === 'Completed') {
      return { status: 'already_completed', followUp: existing }
    }

    const updated = await saveFollowUp({
      ...existing,
      status: 'Completed',
      completedDate: getTodayDate(),
    })
    return { status: 'completed', followUp: updated }
  } finally {
    inFlightCompletions.delete(followUpId)
  }
}

/**
 * Builds a newest-first activity feed strictly from actual saved IndexedDB records.
 * Never invents timestamps or uses synthetic sampleData.js entries.
 */
export function buildRecentActivities({
  households = [],
  patients = [],
  visits = [],
  followUps = [],
  limit = 6,
} = {}) {
  const patientMap = new Map(patients.map((p) => [p.id, p]))
  const activities = []

  for (const h of households) {
    const ts = h.updatedAt || h.createdAt
    if (!ts) continue
    activities.push({
      id: `household:${h.id}`,
      type: 'household',
      title: `Household registered: ${h.headName || 'Household'}`,
      detail: h.village || '',
      timestamp: ts,
    })
  }

  for (const p of patients) {
    const ts = p.updatedAt || p.createdAt
    if (!ts) continue
    activities.push({
      id: `patient:${p.id}`,
      type: 'patient',
      title: `Patient registered: ${p.fullName || 'Patient'}`,
      detail: p.healthCategory || 'General',
      timestamp: ts,
    })
  }

  for (const v of visits) {
    const ts = v.updatedAt || v.createdAt
    if (!ts) continue
    const pat = patientMap.get(v.patientId)
    activities.push({
      id: `visit:${v.id}`,
      type: 'visit',
      title: `Visit recorded${pat?.fullName ? ` for ${pat.fullName}` : ''}`,
      detail: `${v.visitType || 'Home Visit'} · ${v.status || 'Completed'}`,
      timestamp: ts,
    })
  }

  for (const f of followUps) {
    const ts = f.updatedAt || f.createdAt
    if (!ts) continue
    const pat = patientMap.get(f.patientId)
    const isCompleted = f.status === 'Completed'
    activities.push({
      id: `followup:${f.id}`,
      type: 'followup',
      title: `${isCompleted ? 'Follow-up completed' : 'Follow-up scheduled'}${pat?.fullName ? ` for ${pat.fullName}` : ''}`,
      detail: f.reason || f.scheduledDate || '',
      timestamp: ts,
    })
  }

  return activities
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, limit)
}
