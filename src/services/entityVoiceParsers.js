// Deterministic offline parsers for Patient, Visit, and Follow-up voice entry.
// Rules:
// - Never guess missing values or ambiguous patient/household identities.
// - Never generate medical diagnoses or prescriptions.
// - Never overwrite already-captured non-empty fields with empty values.

import { HEALTH_CATEGORIES, GENDERS } from '../db/patients.js'
import { VISIT_TYPES, VISIT_STATUSES } from '../db/visits.js'
import { FOLLOWUP_STATUSES, getTodayDate } from '../db/followups.js'

const clean = (s) => (s || '').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').replace(/\s+/g, ' ').trim()

function offsetDate(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseRelativeOrIsoDate(text) {
  if (!text) return ''
  const iso = text.match(/\b(\d{4}-\d{2}-\d{2})\b/)
  if (iso) return iso[1]

  const lower = text.toLowerCase()
  if (/\btoday\b|ಇಂದು|ഇന്ന്|இன்று|ఈరోజు/u.test(lower)) return getTodayDate()
  if (/\btomorrow\b|ನಾಳೆ|നാളെ|நாளை|రేపు/u.test(lower)) return offsetDate(1)
  if (/\byesterday\b|ನಿನ್ನೆ|ഇന്നലെ|நேற்று|నిన్న/u.test(lower)) return offsetDate(-1)
  if (/\bnext\s+week\b/i.test(lower)) return offsetDate(7)

  const inDays = lower.match(/\bin\s+(\d{1,3})\s+days?\b/)
  if (inDays) {
    const n = Number(inDays[1])
    if (n >= 0 && n <= 365) return offsetDate(n)
  }
  return ''
}

export function findMatchingHouseholds(households = [], text = '') {
  const q = clean(text).toLowerCase()
  if (!q || !Array.isArray(households) || !households.length) return []
  return households.filter((item) => {
    const val = clean(item.headName).toLowerCase()
    return val.length >= 2 && (q.includes(val) || val === q)
  })
}

function matchSingleByName(items, nameGetter, text) {
  const q = clean(text).toLowerCase()
  if (!q || !Array.isArray(items) || !items.length) return null
  const matches = items.filter((item) => {
    const val = clean(nameGetter(item)).toLowerCase()
    return val.length >= 2 && (q.includes(val) || val === q)
  })
  return matches.length === 1 ? matches[0] : null
}

export function normalizePatientName(name) {
  return clean(name).toLowerCase()
}

export function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '')
}

/**
 * Finds possible duplicate or matching existing patients in IndexedDB.
 * Uses normalized name, householdId, phoneNumber, and age without guessing.
 */
export function findMatchingPatients(candidate, existingPatients = []) {
  if (!candidate || !Array.isArray(existingPatients) || existingPatients.length === 0) {
    return []
  }

  const candName = normalizePatientName(candidate.fullName)
  const candPhone = normalizePhoneDigits(candidate.phoneNumber)
  const candHouseholdId = candidate.householdId || ''
  const candAge =
    candidate.age !== '' && candidate.age !== undefined && !Number.isNaN(Number(candidate.age))
      ? Number(candidate.age)
      : null

  const results = []

  for (const p of existingPatients) {
    if (!p || (candidate.id && p.id === candidate.id)) continue

    let score = 0
    const reasons = []

    const pName = normalizePatientName(p.fullName)
    if (candName && pName) {
      if (candName === pName) {
        score += 45
        reasons.push('Exact name match')
      } else if (candName.length >= 3 && (pName.includes(candName) || candName.includes(pName))) {
        score += 25
        reasons.push('Similar name')
      }
    }

    const pPhone = normalizePhoneDigits(p.phoneNumber)
    if (candPhone.length === 10 && pPhone.length === 10 && candPhone === pPhone) {
      score += 45
      reasons.push('Same phone number')
    }

    if (candHouseholdId && p.householdId && candHouseholdId === p.householdId) {
      score += 25
      reasons.push('Same household')
    }

    if (candAge !== null && p.age !== undefined && !Number.isNaN(Number(p.age))) {
      if (Math.abs(candAge - Number(p.age)) <= 1) {
        score += 15
        reasons.push('Similar age')
      }
    }

    // Require at least name or phone match so unrelated household members aren't flagged solely by household+age
    const hasIdentitySignal =
      reasons.includes('Exact name match') ||
      reasons.includes('Similar name') ||
      reasons.includes('Same phone number')

    if (hasIdentitySignal && score >= 40) {
      results.push({ patient: p, score, reasons })
    }
  }

  return results.sort((a, b) => b.score - a.score)
}

// ============================================================================
// 1. Patient Voice Parser
// ============================================================================

export function parsePatientSpeech(rawText, households = []) {
  const text = clean(rawText)
  if (!text) return {}

  const out = {}
  const lower = text.toLowerCase()

  // Name (English + Kannada/Indic combining marks support)
  const nameMatch = text.match(
    /(?:patient(?:\s+name)?(?:\s+is)?|register(?:\s+patient)?|name(?:\s+is)?|for|ರೋಗಿಯ\s+ಹೆಸರು|ಹೆಸರು)\s+([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?)(?=\s+(?:\d+\b|age|aged|years?|yrs?|male|female|pregnant|from|in|household|ವರ್ಷ|ಮಹಿಳೆ|ಪುರುಷ)\b|\s+\d|[.,;]|$)/iu
  )
  if (nameMatch) {
    const candidate = clean(nameMatch[1])
    if (candidate) out.fullName = candidate
  }

  // Age
  const ageMatch = lower.match(/\b(?:age(?:d)?\s*(?:is)?\s*)?(\d{1,3})\s*(?:years?(?:\s+old)?|yrs?|ವರ್ಷ|വയസ്സ്|வயது|సంవత్సరాల)(?=\s|$|[.,;])/u)
    || lower.match(/\bage\s*(?:is)?\s*(\d{1,3})\b/)
  if (ageMatch) {
    const age = Number(ageMatch[1])
    if (age >= 0 && age <= 120) out.age = age
  }

  // Date of birth (ISO)
  const dobMatch = text.match(/(?:dob|date\s+of\s+birth|born(?:\s+on)?)\s*(?:is)?\s*(\d{4}-\d{2}-\d{2})/i)
  if (dobMatch) out.dateOfBirth = dobMatch[1]

  // Gender
  if (/\b(?:female|woman|girl|mother|lady)\b|ಮಹಿಳೆ|സ്ത്രീ|பெண்|మహిళ/u.test(lower)) out.gender = 'Female'
  else if (/\b(?:male|man|boy)\b|ಪುರುಷ|പുരുഷൻ|ஆண்|పురుషుడు/u.test(lower)) out.gender = 'Male'
  else if (/\bother\b/i.test(lower)) out.gender = 'Other'

  // Health category
  if (/\b(?:pregnant|pregnancy|antenatal|anc)\b|ಗರ್ಭಿಣಿ|ഗർഭിണി|கர்ப்பிணி|గర్భిణీ/u.test(lower)) {
    out.healthCategory = 'Pregnant Woman'
  } else if (/\b(?:lactating|breastfeeding|postnatal|pnc)\b|ಬಾಣಂತಿ|ಹಾಲುಣಿಸುವ/u.test(lower)) {
    out.healthCategory = 'Lactating Mother'
  } else if (/\b(?:newborn|infant|neonate)\b|ನವಜಾತ|നവജാത|பிறந்த|నవజాత/u.test(lower)) {
    out.healthCategory = 'Newborn / Infant'
  } else if (/\b(?:child|toddler)\b|ಮಗು|ಮಕ್ಕಳು/u.test(lower)) {
    out.healthCategory = 'Child (1–5 yrs)'
  } else if (/\b(?:elderly|senior|old\s+age)\b|ಹಿರಿಯ|ವೃದ್ಧ/u.test(lower)) {
    out.healthCategory = 'Elderly'
  } else if (/\b(?:chronic|diabetes|hypertension|bp|asthma|tb)\b|ದೀರ್ಘಕಾಲೀನ|ಮಧುಮೇಹ|ರಕ್ತದೊತ್ತಡ/u.test(lower)) {
    out.healthCategory = 'Chronic Illness'
  } else if (/\bgeneral\b|ಸಾಮಾನ್ಯ/u.test(lower)) {
    out.healthCategory = 'General'
  }

  // Phone
  const phoneSection = text.match(/(?:^|[^\d])(\d[\d\s-]{8,12}\d)(?=[^\d]|$)/)
  if (phoneSection) {
    const cleaned = phoneSection[1].replace(/[\s-]/g, '')
    if (/^\d{10}$/.test(cleaned)) out.phoneNumber = cleaned
  }

  // Unambiguous household match only
  const matchedHousehold = matchSingleByName(households, (h) => h.headName, text)
  if (matchedHousehold) {
    out.householdId = matchedHousehold.id
  }

  return out
}

export function parsePatientSingleField(field, rawText, households = []) {
  const text = clean(rawText)
  if (!text) return {}

  if (field === 'fullName') {
    const stripped = clean(text.replace(/^(?:patient\s+)?(?:name\s+)?(?:is\s+)?/i, ''))
    return stripped ? { fullName: stripped } : {}
  }
  if (field === 'age') {
    const m = text.match(/\b(\d{1,3})\b/)
    if (m) {
      const n = Number(m[1])
      if (n >= 0 && n <= 120) return { age: n }
    }
    return {}
  }
  if (field === 'gender') {
    const p = parsePatientSpeech(text, [])
    return p.gender && GENDERS.includes(p.gender) ? { gender: p.gender } : {}
  }
  if (field === 'healthCategory') {
    const p = parsePatientSpeech(text, [])
    return p.healthCategory && HEALTH_CATEGORIES.includes(p.healthCategory)
      ? { healthCategory: p.healthCategory }
      : {}
  }
  if (field === 'householdId') {
    const h = matchSingleByName(households, (item) => item.headName, text)
    return h ? { householdId: h.id } : {}
  }
  return {}
}

export function getMissingPatientFields(form) {
  const missing = []
  if (!form?.fullName?.trim()) missing.push('fullName')
  const ageNum = Number(form?.age)
  if (form?.age === '' || form?.age === undefined || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
    missing.push('age')
  }
  if (!GENDERS.includes(form?.gender)) missing.push('gender')
  if (!HEALTH_CATEGORIES.includes(form?.healthCategory)) missing.push('healthCategory')
  if (!form?.householdId) missing.push('householdId')
  return missing
}

// ============================================================================
// 2. Visit Voice Parser
// ============================================================================

export function parseVisitSpeech(rawText, patients = []) {
  const text = clean(rawText)
  if (!text) return {}

  const out = {}
  const lower = text.toLowerCase()

  // Unambiguous patient match only (never guess ambiguous names)
  const matchedPatient = matchSingleByName(patients, (p) => p.fullName, text)
  if (matchedPatient) {
    out.patientId = matchedPatient.id
    out.householdId = matchedPatient.householdId || ''
  }

  // Visit date (exclude follow-up clause so follow-up date isn't mistaken for visit date)
  const visitOnlyText = text.replace(/follow[\s-]?up\s+[^.;]+/gi, '')
  const explicitDate = parseRelativeOrIsoDate(visitOnlyText)
  if (explicitDate) {
    out.visitDate = explicitDate
  }

  // Visit type
  if (/\b(?:antenatal|anc|pregnant|pregnancy)\b|ಗರ್ಭಿಣಿ|ഗർഭിണി|கர்ப்பிணி|గర్భిణీ/u.test(lower)) {
    out.visitType = 'Antenatal Check-up'
  } else if (/\b(?:postnatal|pnc|delivery|lactating)\b/i.test(lower)) {
    out.visitType = 'Postnatal Care'
  } else if (/\b(?:immuni[sz]ation|vaccine|vaccination|dose)\b|ಲಸಿಕೆ|വാക്സിൻ|தடுப்பூசி|టీకా/u.test(lower)) {
    out.visitType = 'Immunization'
  } else if (/\b(?:follow[\s-]?up\s+check|re[\s-]?check)\b/i.test(lower)) {
    out.visitType = 'Follow-up Check'
  } else if (/\b(?:screening|bp|sugar|diabetes)\b/i.test(lower)) {
    out.visitType = 'General Screening'
  } else if (/\bhome\s+visit\b/i.test(lower)) {
    out.visitType = 'Home Visit'
  }

  // Status
  if (/\b(?:missed|absent|locked|not\s+home)\b/i.test(lower)) {
    out.status = 'Missed'
  } else if (/\b(?:scheduled|planned)\b/i.test(lower)) {
    out.status = 'Scheduled'
  } else if (/\bfollow[\s-]?up\s+(?:required|needed)\b/i.test(lower)) {
    out.status = 'Follow-up Required'
  } else if (/\b(?:completed|done|visited|checked)\b/i.test(lower)) {
    out.status = 'Completed'
  }

  // Observations vs Action Taken
  const obsMatch = text.match(/(?:observations?|observed|noted|symptoms?|vitals?)\s*(?:are|is|:)?\s*([^.;]+(?:[.;][^.;]+)?)/i)
  const actMatch = text.match(/(?:action\s+taken|advised|counsel(?:ed|ling)|educated|referred|education)\s*(?:is|was|:)?\s*([^.;]+)/i)

  if (obsMatch) out.observations = clean(obsMatch[1])
  if (actMatch) out.actionTaken = clean(actMatch[1])

  // If the worker gave a natural sentence without explicit "observations:" label, keep it in observations
  if (!out.observations && text.length >= 6) {
    out.observations = text
  }

  // Optional follow-up date if explicitly mentioned alongside follow-up
  const fuSection = text.match(/follow[\s-]?up\s+([^.;]+)/i)
  if (fuSection) {
    const fuDate = parseRelativeOrIsoDate(fuSection[1])
    if (fuDate) {
      out.followUpDate = fuDate
      if (!out.status) out.status = 'Follow-up Required'
    }
  }

  return out
}

export function parseVisitSingleField(field, rawText, patients = []) {
  const text = clean(rawText)
  if (!text) return {}

  if (field === 'patientId') {
    const p = matchSingleByName(patients, (item) => item.fullName, text)
    return p ? { patientId: p.id, householdId: p.householdId || '' } : {}
  }
  if (field === 'visitDate') {
    const d = parseRelativeOrIsoDate(text)
    return d ? { visitDate: d } : {}
  }
  if (field === 'visitType') {
    const v = parseVisitSpeech(text, [])
    return v.visitType && VISIT_TYPES.includes(v.visitType) ? { visitType: v.visitType } : {}
  }
  if (field === 'observations') return { observations: text }
  if (field === 'actionTaken') return { actionTaken: text }
  if (field === 'status') {
    const v = parseVisitSpeech(text, [])
    return v.status && VISIT_STATUSES.includes(v.status) ? { status: v.status } : {}
  }
  return {}
}

export function getMissingVisitFields(form) {
  const missing = []
  if (!form?.patientId || !form?.householdId) missing.push('patientId')
  if (!form?.visitDate) missing.push('visitDate')
  if (!VISIT_TYPES.includes(form?.visitType)) missing.push('visitType')
  if (!form?.observations?.trim()) missing.push('observations')
  if (!form?.actionTaken?.trim()) missing.push('actionTaken')
  if (!VISIT_STATUSES.includes(form?.status)) missing.push('status')
  return missing
}

// ============================================================================
// 3. Follow-up Voice Parser
// ============================================================================

export function parseFollowUpSpeech(rawText, patients = []) {
  const text = clean(rawText)
  if (!text) return {}

  const out = {}
  const lower = text.toLowerCase()

  const matchedPatient = matchSingleByName(patients, (p) => p.fullName, text)
  if (matchedPatient) {
    out.patientId = matchedPatient.id
    out.householdId = matchedPatient.householdId || ''
  }

  // Due / scheduled date (leave empty if unclear — never guess!)
  const parsedDate = parseRelativeOrIsoDate(text)
  if (parsedDate) out.scheduledDate = parsedDate

  // Status
  if (/\bcompleted\b/i.test(lower)) out.status = 'Completed'
  else if (/\bcancelled\b|\bcanceled\b/i.test(lower)) out.status = 'Cancelled'
  else if (/\boverdue\b/i.test(lower)) out.status = 'Overdue'
  else if (/\bpending\b/i.test(lower)) out.status = 'Pending'

  // Reason (strip matched patient phrase first so "follow-up for <name> for <reason>" extracts cleanly)
  let reasonSource = text
  if (matchedPatient) {
    const escapedName = matchedPatient.fullName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    reasonSource = reasonSource.replace(new RegExp(`(?:follow[\\s-]?up\\s+)?(?:for\\s+)?${escapedName}`, 'i'), '')
  }
  const reasonMatch = reasonSource.match(/(?:reason(?:\s+is)?|for)\s+([^.;]+?)(?=\s+(?:on|tomorrow|today|next\s+week|in\s+\d+\s+days|\d{4}-\d{2}-\d{2}|notes?|pending|completed|overdue|cancelled)\b|[.;]|$)/i)
  if (reasonMatch) {
    const r = clean(reasonMatch[1])
    if (r) out.reason = r
  }

  const notesMatch = text.match(/(?:notes?(?:\s+are|\s+is|:)?)\s+([^.;]+)/i)
  if (notesMatch) out.notes = clean(notesMatch[1])

  return out
}

export function parseFollowUpSingleField(field, rawText, patients = []) {
  const text = clean(rawText)
  if (!text) return {}

  if (field === 'patientId') {
    const p = matchSingleByName(patients, (item) => item.fullName, text)
    return p ? { patientId: p.id, householdId: p.householdId || '' } : {}
  }
  if (field === 'scheduledDate') {
    const d = parseRelativeOrIsoDate(text)
    return d ? { scheduledDate: d } : {}
  }
  if (field === 'reason') {
    return { reason: text }
  }
  if (field === 'status') {
    const f = parseFollowUpSpeech(text, [])
    return f.status && FOLLOWUP_STATUSES.includes(f.status) ? { status: f.status } : {}
  }
  return {}
}

export function getMissingFollowUpFields(form) {
  const missing = []
  if (!form?.patientId || !form?.householdId) missing.push('patientId')
  if (!form?.scheduledDate) missing.push('scheduledDate')
  if (!form?.reason?.trim()) missing.push('reason')
  if (!FOLLOWUP_STATUSES.includes(form?.status)) missing.push('status')
  return missing
}
