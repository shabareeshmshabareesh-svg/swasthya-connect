import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { searchGovernmentKnowledge } from './governmentKnowledgeService.js'
import { getMitraText } from '../i18n/mitraTranslations.js'

const FOLLOWUP_HINTS = [
  'this scheme',
  'that scheme',
  'apply',
  'documents',
  'document',
  'eligibility',
  'how to',
  'more details',
  'benefits',
  'ದಾಖಲೆ',
  'ಅರ್ಜಿ',
  'ಅರ್ಹತೆ',
  'രേഖ',
  'അപേക്ഷ',
  'യോഗ്യത',
  'ஆவண',
  'விண்ணப்ப',
  'தகுதி',
  'పత్రా',
  'దరఖాస్తు',
  'అర్హత',
]

function buildGroundedSummary(schemes, question, language = 'en') {
  if (!schemes.length) {
    return getMitraText(language, 'unverifiedFallback')
  }
  const q = question.toLowerCase()
  const primary = schemes[0]

  if (/(document|ದಾಖಲೆ|രേഖ|ஆவண|పత్రా)/u.test(q)) {
    return getMitraText(language, 'schemeSummaryDoc', {
      name: primary.schemeName,
      docs: primary.requiredDocuments,
    })
  }
  if (/(apply|procedure|process|ಅರ್ಜಿ|അപേക്ഷ|விண்ணப்ப|దరఖాస్తు)/u.test(q)) {
    return getMitraText(language, 'schemeSummaryApply', {
      name: primary.schemeName,
      process: primary.applicationProcess,
    })
  }
  if (/(eligib|ಅರ್ಹ|യോഗ്യ|தகுதி|అర్హ)/u.test(q)) {
    return getMitraText(language, 'schemeSummaryElig', {
      name: primary.schemeName,
      eligibility: primary.eligibility,
    })
  }

  const names = schemes.map((s) => s.schemeName).join(', ')
  return getMitraText(language, 'schemeSummaryFound', {
    count: schemes.length,
    names,
  })
}

/**
 * Answers government benefits questions using verified knowledge retrieval
 * and, when online with real Supabase Auth + Edge Function, the server-side AI.
 */
export async function askGovernmentAssistant({
  question,
  language = 'en',
  history = [],
  lastSchemes = [],
}) {
  const trimmed = typeof question === 'string' ? question.trim() : ''
  if (!trimmed) {
    throw new Error('Please enter or speak a question first.')
  }

  let matches = searchGovernmentKnowledge(trimmed, 'all').slice(0, 3)
  const qLower = trimmed.toLowerCase()
  if (matches.length === 0 && lastSchemes.length > 0 && FOLLOWUP_HINTS.some((h) => qLower.includes(h))) {
    matches = lastSchemes.slice(0, 2)
  }

  const offline = typeof navigator !== 'undefined' && !navigator.onLine
  if (offline) {
    return {
      source: 'offline',
      notice: getMitraText(language, 'offlineNotice'),
      answer: buildGroundedSummary(matches, trimmed, language),
      schemes: matches,
    }
  }

  let hasSupabaseSession = false
  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase.auth.getSession()
      hasSupabaseSession = Boolean(data?.session?.access_token)
    } catch {
      hasSupabaseSession = false
    }
  }

  if (!isSupabaseConfigured || !supabase || !hasSupabaseSession) {
    return {
      source: 'local-kb',
      notice: '',
      answer: buildGroundedSummary(matches, trimmed, language),
      schemes: matches,
    }
  }

  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 18000)
    )
    const invokePromise = supabase.functions.invoke('government-assistant', {
      body: {
        question: trimmed,
        language,
        retrievedSchemes: matches,
        history: history.slice(-4).map((m) => ({ role: m.role, text: m.text })),
      },
    })

    const { data, error } = await Promise.race([invokePromise, timeoutPromise])
    if (error || !data?.reply?.answer) {
      return {
        source: 'local-kb',
        notice: '',
        answer: buildGroundedSummary(matches, trimmed, language),
        schemes: matches,
      }
    }

    return {
      source: 'cloud-ai',
      notice: '',
      answer: data.reply.answer,
      verifyWith: data.reply.verifyWith,
      schemes: matches,
    }
  } catch {
    return {
      source: 'local-kb',
      notice: '',
      answer: buildGroundedSummary(matches, trimmed, language),
      schemes: matches,
    }
  }
}
