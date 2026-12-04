import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { findMatchingBenefits } from '../data/governmentBenefits.js'

export function validateBenefitsReply(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid AI reply format.')
  }
  const answer = typeof raw.answer === 'string' ? raw.answer.trim() : ''
  if (!answer) throw new Error('AI reply did not include an answer.')
  const keyPoints = Array.isArray(raw.keyPoints)
    ? raw.keyPoints.filter((p) => typeof p === 'string' && p.trim()).map((p) => p.trim())
    : []
  const verifyWith =
    typeof raw.verifyWith === 'string' && raw.verifyWith.trim()
      ? raw.verifyWith.trim()
      : 'Confirm current circulars and eligibility with your ANM, PHC, or Block Health Officer.'

  return { answer, keyPoints, verifyWith }
}

/**
 * Queries the server-side Swasthya Sahayak Edge Function when online & configured.
 * When offline or unconfigured, clearly returns curated offline reference entries
 * without pretending live cloud AI is connected.
 */
export async function askBenefitsAssistant({
  question,
  category = 'all',
  language = 'en',
  state = 'Karnataka',
  district = '',
}) {
  const trimmed = typeof question === 'string' ? question.trim() : ''
  if (!trimmed) {
    throw new Error('Please enter or speak a question about a government scheme or benefit.')
  }

  const offlineMatches = findMatchingBenefits(trimmed, category)

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      source: 'offline-reference',
      notice: 'You are offline. Showing matching entries from the local Swasthya Sahayak reference guide.',
      reply: null,
      references: offlineMatches,
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      source: 'local-reference',
      notice: 'Cloud AI is not connected yet. Showing matching entries from the local Swasthya Sahayak reference guide.',
      reply: null,
      references: offlineMatches,
    }
  }

  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 18000)
    )
    const invokePromise = supabase.functions.invoke('benefits-assistant', {
      body: { question: trimmed, category, language, state, district },
    })

    const { data, error } = await Promise.race([invokePromise, timeoutPromise])
    if (error || !data?.reply) {
      return {
        source: 'local-reference',
        notice: data?.error || 'Cloud AI service is currently unavailable. Showing local reference guide entries instead.',
        reply: null,
        references: offlineMatches,
      }
    }

    return {
      source: 'cloud-ai',
      notice: '',
      reply: validateBenefitsReply(data.reply),
      references: offlineMatches.slice(0, 2),
    }
  } catch {
    return {
      source: 'local-reference',
      notice: 'Could not reach Cloud AI. Showing matching entries from the local reference guide.',
      reply: null,
      references: offlineMatches,
    }
  }
}
