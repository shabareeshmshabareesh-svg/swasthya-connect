import { getAll } from '../db/index.js'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { isNetworkOrTimeoutError, isPermanentAuthError, isPermissionDeniedError } from './syncService.js'

const PRIORITY_HEALTH_CATEGORIES = new Set([
  'Pregnant Woman',
  'Newborn / Infant',
  'Lactating Mother',
  'Chronic Illness',
])

export function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

export function diffDaysBetween(fromIso, toIso) {
  if (!fromIso || !toIso) return 0
  const a = new Date(`${fromIso.slice(0, 10)}T00:00:00Z`).getTime()
  const b = new Date(`${toIso.slice(0, 10)}T00:00:00Z`).getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.floor((b - a) / (24 * 60 * 60 * 1000))
}

/**
 * Fetches authorized supervisor analytics dataset.
 * - Online authenticated: queries Supabase tables (enforced by RLS).
 * - Local Demo Mode: reads local IndexedDB and marks source='demo_local'.
 * - Never substitutes synthetic sampleData.js on error or offline.
 */
export async function fetchSupervisorDataset({
  client = supabase,
  configured = isSupabaseConfigured,
  online = typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine,
  isDemo = false,
  user = null,
} = {}) {
  if (isDemo) {
    const [households, patients, visits, followups] = await Promise.all([
      getAll('households'),
      getAll('patients'),
      getAll('visits'),
      getAll('followups'),
    ])

    const villageNames = Array.from(
      new Set(households.map((h) => (h.village || 'Unassigned').trim()).filter(Boolean))
    )
    const villages = villageNames.map((name) => ({ id: `demo-v:${name}`, name }))
    const demoWorkerId = 'demo-worker'
    const profiles = [
      {
        id: demoWorkerId,
        full_name: user?.fullName || 'Local Demo Worker',
        role: 'asha',
        village_id: villages[0]?.id || null,
        is_active: true,
      },
    ]

    return {
      status: 'ok',
      source: 'demo_local',
      villages,
      profiles,
      households: households.map((h) => ({
        id: h.id,
        head_name: h.headName,
        village_name: h.village || 'Unassigned',
        village_id: `demo-v:${(h.village || 'Unassigned').trim()}`,
        created_by: demoWorkerId,
        created_at: h.createdAt,
      })),
      patients: patients.map((p) => ({
        id: p.id,
        household_id: p.householdId,
        full_name: p.fullName,
        age: p.age,
        gender: p.gender,
        health_category: p.healthCategory || 'General',
        created_by: demoWorkerId,
        created_at: p.createdAt,
      })),
      visits: visits.map((v) => ({
        id: v.id,
        patient_id: v.patientId,
        household_id: v.householdId,
        visit_date: v.visitDate,
        visit_type: v.visitType,
        observations: v.observations,
        action_taken: v.actionTaken,
        status: v.status,
        created_by: demoWorkerId,
      })),
      followups: followups.map((f) => ({
        id: f.id,
        patient_id: f.patientId,
        household_id: f.householdId,
        visit_id: f.visitId || null,
        due_date: f.scheduledDate || f.dueDate,
        reason: f.reason,
        notes: f.notes,
        status: f.status,
        completed_date: f.completedDate || null,
        created_by: demoWorkerId,
      })),
    }
  }

  if (!configured || !client) {
    return {
      status: 'unconfigured',
      source: 'none',
      message: 'Supabase is not configured. Sign in with a supervisor account or use Local Demo Mode.',
      villages: [],
      profiles: [],
      households: [],
      patients: [],
      visits: [],
      followups: [],
    }
  }

  if (!online) {
    return {
      status: 'offline',
      source: 'none',
      message: 'Offline — Live supervisor analytics require an internet connection to Supabase.',
      villages: [],
      profiles: [],
      households: [],
      patients: [],
      visits: [],
      followups: [],
    }
  }

  try {
    const [vRes, pRes, hRes, patRes, visRes, fRes] = await Promise.all([
      client.from('villages').select('id, name, district, state'),
      client.from('profiles').select('id, full_name, role, village_id, is_active'),
      client.from('households').select('id, head_name, village_name, village_id, created_by, created_at'),
      client.from('patients').select('id, household_id, full_name, age, gender, health_category, created_by, created_at'),
      client.from('visits').select('id, patient_id, household_id, visit_date, visit_type, observations, action_taken, status, created_by'),
      client.from('followups').select('id, patient_id, household_id, visit_id, due_date, reason, notes, status, completed_date, created_by'),
    ])

    const firstError = [vRes, pRes, hRes, patRes, visRes, fRes].find((r) => r?.error)?.error
    if (firstError) {
      if (isNetworkOrTimeoutError(firstError)) {
        return {
          status: 'offline',
          source: 'none',
          message: 'Cloud unreachable — Unable to load supervisor records right now.',
          villages: [],
          profiles: [],
          households: [],
          patients: [],
          visits: [],
          followups: [],
        }
      }
      if (isPermanentAuthError(firstError)) {
        return {
          status: 'auth_required',
          source: 'none',
          message: 'Session expired. Please sign in again.',
          villages: [],
          profiles: [],
          households: [],
          patients: [],
          visits: [],
          followups: [],
        }
      }
      if (isPermissionDeniedError(firstError)) {
        return {
          status: 'permission_denied',
          source: 'none',
          message: 'Permission denied while reading supervisor records. Verify RLS and table grants.',
          villages: [],
          profiles: [],
          households: [],
          patients: [],
          visits: [],
          followups: [],
        }
      }
      return {
        status: 'error',
        source: 'none',
        message: firstError.message || 'Could not load supervisor analytics.',
        villages: [],
        profiles: [],
        households: [],
        patients: [],
        visits: [],
        followups: [],
      }
    }

    return {
      status: 'ok',
      source: 'supabase',
      villages: vRes.data || [],
      profiles: pRes.data || [],
      households: hRes.data || [],
      patients: patRes.data || [],
      visits: visRes.data || [],
      followups: fRes.data || [],
    }
  } catch (err) {
    return {
      status: isNetworkOrTimeoutError(err) ? 'offline' : 'error',
      source: 'none',
      message: err?.message || 'Unable to load supervisor data.',
      villages: [],
      profiles: [],
      households: [],
      patients: [],
      visits: [],
      followups: [],
    }
  }
}

export function normalizeFollowUpRecord(followUp, todayStr = getTodayIsoDate()) {
  const dueDate = followUp.due_date || ''
  const rawStatus = followUp.status || 'Pending'
  const isOverdue =
    rawStatus !== 'Completed' &&
    rawStatus !== 'Cancelled' &&
    Boolean(dueDate) &&
    dueDate < todayStr
  const effectiveStatus = isOverdue ? 'Overdue' : rawStatus
  const overdueDays = isOverdue ? Math.max(1, diffDaysBetween(dueDate, todayStr)) : 0
  return {
    ...followUp,
    effectiveStatus,
    overdueDays,
  }
}

export function computeVillageStats(dataset, selectedVillageId = 'all', todayStr = getTodayIsoDate()) {
  const households = (dataset?.households || []).filter(
    (h) => selectedVillageId === 'all' || h.village_id === selectedVillageId
  )
  const householdIds = new Set(households.map((h) => h.id))

  const patients = (dataset?.patients || []).filter((p) =>
    selectedVillageId === 'all' ? true : householdIds.has(p.household_id)
  )
  const visits = (dataset?.visits || []).filter((v) =>
    selectedVillageId === 'all' ? true : householdIds.has(v.household_id)
  )
  const followups = (dataset?.followups || [])
    .filter((f) => (selectedVillageId === 'all' ? true : householdIds.has(f.household_id)))
    .map((f) => normalizeFollowUpRecord(f, todayStr))

  const categoryCountsMap = new Map()
  patients.forEach((p) => {
    const cat = p.health_category || 'General'
    categoryCountsMap.set(cat, (categoryCountsMap.get(cat) || 0) + 1)
  })

  const villageObj = (dataset?.villages || []).find((v) => v.id === selectedVillageId)

  return {
    villageId: selectedVillageId,
    villageName: selectedVillageId === 'all' ? 'All Assigned Villages' : villageObj?.name || 'Selected Village',
    totalHouseholds: households.length,
    totalPatients: patients.length,
    totalVisits: visits.length,
    completedFollowUps: followups.filter((f) => f.effectiveStatus === 'Completed').length,
    pendingFollowUps: followups.filter((f) => f.effectiveStatus === 'Pending').length,
    overdueFollowUps: followups.filter((f) => f.effectiveStatus === 'Overdue').length,
    categoryCounts: Array.from(categoryCountsMap.entries()).map(([category, count]) => ({
      category,
      count,
    })),
  }
}

export function computeWorkerMetrics(dataset, selectedVillageId = 'all', todayStr = getTodayIsoDate()) {
  const villageMap = new Map((dataset?.villages || []).map((v) => [v.id, v.name]))
  const workers = (dataset?.profiles || []).filter(
    (p) =>
      p.role !== 'supervisor' &&
      (selectedVillageId === 'all' || p.village_id === selectedVillageId)
  )

  const households = dataset?.households || []
  const patients = dataset?.patients || []
  const visits = dataset?.visits || []
  const followups = (dataset?.followups || []).map((f) => normalizeFollowUpRecord(f, todayStr))

  return workers.map((w) => {
    const wHouseholds = households.filter((h) => h.created_by === w.id)
    const wPatients = patients.filter((p) => p.created_by === w.id)
    const wVisits = visits.filter((v) => v.created_by === w.id)
    const wFollowUps = followups.filter((f) => f.created_by === w.id)

    return {
      workerId: w.id,
      fullName: w.full_name || 'Health Worker',
      role: w.role || 'asha',
      isActive: w.is_active !== false,
      villageId: w.village_id || null,
      villageName: villageMap.get(w.village_id) || 'Unassigned',
      householdsRegistered: wHouseholds.length,
      patientsRegistered: wPatients.length,
      visitsCompleted: wVisits.filter((v) => v.status === 'Completed').length,
      followUpsCompleted: wFollowUps.filter((f) => f.effectiveStatus === 'Completed').length,
      pendingFollowUps: wFollowUps.filter((f) => f.effectiveStatus === 'Pending').length,
      overdueFollowUps: wFollowUps.filter((f) => f.effectiveStatus === 'Overdue').length,
    }
  })
}

export function computePriorityCases(dataset, selectedVillageId = 'all', todayStr = getTodayIsoDate()) {
  const villageMap = new Map((dataset?.villages || []).map((v) => [v.id, v.name]))
  const profileMap = new Map((dataset?.profiles || []).map((p) => [p.id, p.full_name]))
  const householdMap = new Map((dataset?.households || []).map((h) => [h.id, h]))
  const patientMap = new Map((dataset?.patients || []).map((p) => [p.id, p]))

  const cases = []

  const followups = (dataset?.followups || []).map((f) => normalizeFollowUpRecord(f, todayStr))
  for (const f of followups) {
    const hh = householdMap.get(f.household_id)
    if (selectedVillageId !== 'all' && hh?.village_id !== selectedVillageId) continue
    const pat = patientMap.get(f.patient_id)
    const villageName = villageMap.get(hh?.village_id) || hh?.village_name || '—'
    const workerName = profileMap.get(f.created_by) || 'Assigned Worker'

    if (f.effectiveStatus === 'Overdue') {
      cases.push({
        id: `followup:${f.id}`,
        recordType: 'followup',
        recordId: f.id,
        priority: 'High',
        reason: `Follow-up overdue by ${f.overdueDays} day${f.overdueDays === 1 ? '' : 's'}`,
        patientName: pat?.full_name || 'Patient',
        healthCategory: pat?.health_category || 'General',
        householdHead: hh?.head_name || 'Household',
        villageId: hh?.village_id || null,
        villageName,
        workerId: f.created_by,
        workerName,
        dueDate: f.due_date || '',
        status: f.effectiveStatus,
        notes: f.notes || f.reason || '',
      })
    } else if (
      f.effectiveStatus === 'Pending' &&
      PRIORITY_HEALTH_CATEGORIES.has(pat?.health_category) &&
      f.due_date &&
      diffDaysBetween(todayStr, f.due_date) <= 3
    ) {
      cases.push({
        id: `followup:${f.id}`,
        recordType: 'followup',
        recordId: f.id,
        priority: 'Medium',
        reason: `Prompt attention: ${pat.health_category} follow-up due ${f.due_date}`,
        patientName: pat?.full_name || 'Patient',
        healthCategory: pat?.health_category || 'General',
        householdHead: hh?.head_name || 'Household',
        villageId: hh?.village_id || null,
        villageName,
        workerId: f.created_by,
        workerName,
        dueDate: f.due_date || '',
        status: f.effectiveStatus,
        notes: f.notes || f.reason || '',
      })
    }
  }

  for (const v of dataset?.visits || []) {
    if (v.status !== 'Missed') continue
    const hh = householdMap.get(v.household_id)
    if (selectedVillageId !== 'all' && hh?.village_id !== selectedVillageId) continue
    const pat = patientMap.get(v.patient_id)
    cases.push({
      id: `visit:${v.id}`,
      recordType: 'visit',
      recordId: v.id,
      priority: 'Medium',
      reason: `Missed ${v.visit_type || 'field visit'} on ${v.visit_date || 'recorded date'}`,
      patientName: pat?.full_name || 'Patient',
      healthCategory: pat?.health_category || 'General',
      householdHead: hh?.head_name || 'Household',
      villageId: hh?.village_id || null,
      villageName: villageMap.get(hh?.village_id) || hh?.village_name || '—',
      workerId: v.created_by,
      workerName: profileMap.get(v.created_by) || 'Assigned Worker',
      dueDate: v.visit_date || '',
      status: v.status,
      notes: v.observations || v.action_taken || '',
    })
  }

  return cases.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority === 'High' ? -1 : 1
    return (a.dueDate || '').localeCompare(b.dueDate || '')
  })
}

function escapeCsvCell(val) {
  let str = String(val ?? '')
  // Prevent CSV formula injection in spreadsheet tools
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function rowsToCsv(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(',')]
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','))
  }
  return lines.join('\r\n')
}

export function buildSupervisorCsvReport({
  reportType,
  dataset,
  selectedVillageId = 'all',
  todayStr = getTodayIsoDate(),
}) {
  const stats = computeVillageStats(dataset, selectedVillageId, todayStr)
  const workers = computeWorkerMetrics(dataset, selectedVillageId, todayStr)
  const villageMap = new Map((dataset?.villages || []).map((v) => [v.id, v.name]))
  const profileMap = new Map((dataset?.profiles || []).map((p) => [p.id, p.full_name]))
  const householdMap = new Map((dataset?.households || []).map((h) => [h.id, h]))
  const patientMap = new Map((dataset?.patients || []).map((p) => [p.id, p]))

  if (reportType === 'village_stats') {
    return {
      filename: `village-stats-${todayStr}.csv`,
      rowCount: 1,
      csv: rowsToCsv(
        [
          'Export Date',
          'Village',
          'Total Households',
          'Total Patients',
          'Total Visits',
          'Completed Follow-ups',
          'Pending Follow-ups',
          'Overdue Follow-ups',
        ],
        [
          [
            todayStr,
            stats.villageName,
            stats.totalHouseholds,
            stats.totalPatients,
            stats.totalVisits,
            stats.completedFollowUps,
            stats.pendingFollowUps,
            stats.overdueFollowUps,
          ],
        ]
      ),
    }
  }

  if (reportType === 'worker_activity') {
    return {
      filename: `worker-activity-${todayStr}.csv`,
      rowCount: workers.length,
      csv: rowsToCsv(
        [
          'Export Date',
          'Worker Name',
          'Role',
          'Status',
          'Village',
          'Households Registered',
          'Patients Registered',
          'Visits Completed',
          'Follow-ups Completed',
          'Pending Follow-ups',
          'Overdue Follow-ups',
        ],
        workers.map((w) => [
          todayStr,
          w.fullName,
          w.role,
          w.isActive ? 'Active' : 'Inactive',
          w.villageName,
          w.householdsRegistered,
          w.patientsRegistered,
          w.visitsCompleted,
          w.followUpsCompleted,
          w.pendingFollowUps,
          w.overdueFollowUps,
        ])
      ),
    }
  }

  if (reportType === 'pending_followups' || reportType === 'overdue_followups') {
    const targetStatus = reportType === 'overdue_followups' ? 'Overdue' : 'Pending'
    const rows = (dataset?.followups || [])
      .map((f) => normalizeFollowUpRecord(f, todayStr))
      .filter((f) => {
        const hh = householdMap.get(f.household_id)
        if (selectedVillageId !== 'all' && hh?.village_id !== selectedVillageId) return false
        return reportType === 'overdue_followups'
          ? f.effectiveStatus === 'Overdue'
          : f.effectiveStatus === 'Pending' || f.effectiveStatus === 'Overdue'
      })
      .map((f) => {
        const hh = householdMap.get(f.household_id)
        const pat = patientMap.get(f.patient_id)
        return [
          todayStr,
          villageMap.get(hh?.village_id) || hh?.village_name || '—',
          profileMap.get(f.created_by) || 'Worker',
          pat?.health_category || 'General',
          f.due_date || '',
          f.effectiveStatus,
          f.overdueDays,
          f.reason || '',
        ]
      })

    return {
      filename: `${targetStatus.toLowerCase()}-followups-${todayStr}.csv`,
      rowCount: rows.length,
      csv: rowsToCsv(
        [
          'Export Date',
          'Village',
          'Assigned Worker',
          'Health Category',
          'Due Date',
          'Status',
          'Overdue Days',
          'Follow-up Reason',
        ],
        rows
      ),
    }
  }

  if (reportType === 'priority_cases') {
    const cases = computePriorityCases(dataset, selectedVillageId, todayStr)
    return {
      filename: `high-priority-cases-${todayStr}.csv`,
      rowCount: cases.length,
      csv: rowsToCsv(
        [
          'Export Date',
          'Priority',
          'Reason',
          'Village',
          'Assigned Worker',
          'Health Category',
          'Due / Visit Date',
          'Status',
        ],
        cases.map((c) => [
          todayStr,
          c.priority,
          c.reason,
          c.villageName,
          c.workerName,
          c.healthCategory,
          c.dueDate,
          c.status,
        ])
      ),
    }
  }

  throw new Error(`Unsupported report type: ${reportType}`)
}
