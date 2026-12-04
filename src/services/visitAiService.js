import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { VISIT_TYPES } from '../db/visits.js'
import { getSwasthyaAiText } from '../i18n/swasthyaAiTranslations.js'

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export const AI_CONNECTION_STATES = {
  AI_READY: 'AI_READY',
  AI_SETUP_REQUIRED: 'AI_SETUP_REQUIRED',
  EDGE_FUNCTION_MISSING: 'EDGE_FUNCTION_MISSING',
  AI_PROVIDER_MISSING: 'AI_PROVIDER_MISSING',
  SIGN_IN_REQUIRED: 'SIGN_IN_REQUIRED',
  INTERNET_REQUIRED: 'INTERNET_REQUIRED',
  AI_UNAVAILABLE: 'AI_UNAVAILABLE',
}

export class VisitAiError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'VisitAiError'
    this.code = code
  }
}

/**
 * Checks real client prerequisites for Cloud AI extraction without fabricating connectivity.
 */
export async function diagnoseAiConnection({ online } = {}) {
  const isOnline = typeof online === 'boolean'
    ? online
    : typeof navigator === 'undefined' || navigator.onLine
  if (!isOnline) {
    return { status: AI_CONNECTION_STATES.INTERNET_REQUIRED, state: AI_CONNECTION_STATES.INTERNET_REQUIRED }
  }
  if (!isSupabaseConfigured || !supabase) {
    return { status: AI_CONNECTION_STATES.AI_SETUP_REQUIRED, state: AI_CONNECTION_STATES.AI_SETUP_REQUIRED }
  }
  try {
    const { data } = await supabase.auth.getSession()
    if (!data?.session?.access_token) {
      return { status: AI_CONNECTION_STATES.SIGN_IN_REQUIRED, state: AI_CONNECTION_STATES.SIGN_IN_REQUIRED }
    }
    return { status: AI_CONNECTION_STATES.AI_READY, state: AI_CONNECTION_STATES.AI_READY }
  } catch {
    return { status: 'SIGN_IN_REQUIRED' }
  }
}

/**
 * Validates and normalizes AI-extracted visit JSON.
 * Rejects malformed payloads so invalid AI output never reaches the review form or IndexedDB.
 */
export function validateExtractedVisit(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new VisitAiError('INVALID_RESPONSE', 'AI returned an invalid data structure.')
  }

  const str = (v) => (typeof v === 'string' ? v.trim() : '')
  const dateStr = (v) => (typeof v === 'string' && ISO_DATE_RE.test(v.trim()) ? v.trim() : '')

  const visitPurposeRaw = str(raw.visitPurpose)
  const visitPurpose = VISIT_TYPES.includes(visitPurposeRaw) ? visitPurposeRaw : ''

  const uncertainFields = Array.isArray(raw.uncertainFields)
    ? raw.uncertainFields.filter((f) => typeof f === 'string' && f.trim()).map((f) => f.trim())
    : []

  const followUpRequired = Boolean(raw.followUpRequired)
  const suggestedFollowUpDate = dateStr(raw.suggestedFollowUpDate)

  if (raw.followUpRequired !== undefined && typeof raw.followUpRequired !== 'boolean') {
    throw new VisitAiError('INVALID_RESPONSE', 'AI response contained an invalid follow-up flag.')
  }

  return {
    patientName: str(raw.patientName),
    householdHint: str(raw.householdHint),
    visitDate: dateStr(raw.visitDate),
    visitPurpose,
    observations: str(raw.observations),
    healthEducation: str(raw.healthEducation),
    referralInfo: str(raw.referralInfo),
    followUpRequired,
    suggestedFollowUpDate,
    additionalNotes: str(raw.additionalNotes),
    uncertainFields,
  }
}

/**
 * Sends a field visit description to the server-side Supabase Edge Function.
 * Maps HTTP/auth/deployment errors to clear non-technical diagnostics.
 */
export async function extractVisitFromNote({ note, language = 'en', referenceDate }) {
  const trimmed = typeof note === 'string' ? note.trim() : ''
  if (!trimmed) {
    throw new VisitAiError('EMPTY_INPUT', 'Enter or dictate a field visit description first.')
  }

  const diag = await diagnoseAiConnection()
  if (diag.status === 'INTERNET_REQUIRED') {
    throw new VisitAiError('INTERNET_REQUIRED', getSwasthyaAiText(language, 'status_internet_required_desc'))
  }
  if (diag.status === 'AI_SETUP_REQUIRED') {
    throw new VisitAiError('AI_SETUP_REQUIRED', getSwasthyaAiText(language, 'status_setup_required_desc'))
  }
  if (diag.status === 'SIGN_IN_REQUIRED') {
    throw new VisitAiError('SIGN_IN_REQUIRED', getSwasthyaAiText(language, 'status_sign_in_required_desc'))
  }

  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(
      () => reject(new VisitAiError('AI_UNAVAILABLE', getSwasthyaAiText(language, 'status_unavailable_desc'))),
      18000
    )
  )

  const invokePromise = supabase.functions.invoke('visit-extract', {
    body: {
      note: trimmed,
      language,
      referenceDate: referenceDate || new Date().toISOString().slice(0, 10),
    },
  })

  let result
  try {
    result = await Promise.race([invokePromise, timeoutPromise])
  } catch (err) {
    if (err instanceof VisitAiError) throw err
    throw new VisitAiError('AI_UNAVAILABLE', getSwasthyaAiText(language, 'status_unavailable_desc'))
  }

  const { data, error } = result || {}
  if (error) {
    const httpStatus = error?.context?.status
    if (httpStatus === 401) {
      throw new VisitAiError('SIGN_IN_REQUIRED', getSwasthyaAiText(language, 'status_sign_in_required_desc'))
    }
    if (httpStatus === 404) {
      throw new VisitAiError('EDGE_FUNCTION_MISSING', getSwasthyaAiText(language, 'status_edge_missing_desc'))
    }
    if (httpStatus === 503) {
      throw new VisitAiError('AI_PROVIDER_MISSING', getSwasthyaAiText(language, 'status_provider_missing_desc'))
    }
    throw new VisitAiError('AI_UNAVAILABLE', getSwasthyaAiText(language, 'status_unavailable_desc'))
  }

  if (!data?.extracted) {
    throw new VisitAiError('AI_UNAVAILABLE', getSwasthyaAiText(language, 'status_unavailable_desc'))
  }

  return validateExtractedVisit(data.extracted)
}
