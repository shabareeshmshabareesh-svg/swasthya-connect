import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { VISIT_TYPES } from '../db/visits.js'

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export class VisitAiError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'VisitAiError'
    this.code = code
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
 * Never exposes AI provider keys in the browser and never fabricates offline AI output.
 */
export async function extractVisitFromNote({ note, language = 'en', referenceDate }) {
  const trimmed = typeof note === 'string' ? note.trim() : ''
  if (!trimmed) {
    throw new VisitAiError('EMPTY_INPUT', 'Enter or dictate a field visit description first.')
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new VisitAiError('OFFLINE', 'Cloud AI processing is unavailable offline. You can still enter and save the visit manually.')
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new VisitAiError(
      'NOT_CONFIGURED',
      'Cloud AI service is not connected yet. Configure Supabase and the visit-extract Edge Function, or enter the visit manually.'
    )
  }

  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new VisitAiError('TIMEOUT', 'AI processing timed out. Your note is preserved—please try again or enter manually.')), 18000)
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
    throw new VisitAiError('SERVICE_ERROR', 'Could not reach the AI service. Your note is preserved.')
  }

  const { data, error } = result || {}
  if (error || !data?.extracted) {
    throw new VisitAiError(
      'SERVICE_ERROR',
      data?.error || error?.message || 'AI service could not process the note. Your input is preserved.'
    )
  }

  return validateExtractedVisit(data.extracted)
}
