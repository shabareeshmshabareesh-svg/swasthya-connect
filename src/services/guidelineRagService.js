import { HEALTHCARE_GUIDELINES } from '../data/healthcareGuidelines.js'
import { listGuidelines, replaceGuidelinesCorpus } from '../db/guidelines.js'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

const GUIDELINE_CACHE_KEY = 'sc_guideline_kb_v1'

const KANNADA_RE = /[\u0C80-\u0CFF]/
const ASCII_WORD_RE = /[a-zA-Z]{2,}/

const GUIDELINE_SYNONYMS = [
  { pattern: /(ಗರ್ಭಿಣಿ|ಗರ್ಭಾವಸ್ಥೆ|ಪ್ರಸವಪೂರ್ವ|anc|antenatal|pregnan)/iu, tokens: ['anc', 'antenatal', 'pregnancy', 'maternal'] },
  { pattern: /(ನವಜಾತ|ಶಿಶು|hbnc|newborn|infant|neonate|baby)/iu, tokens: ['hbnc', 'newborn', 'infant', 'schedule'] },
  { pattern: /(ಲಸಿಕೆ|ಲಸಿಕಾಕರಣ|ಪ್ರತಿರೋಧ|uip|immunis|immuniz|vaccin|vhsnd|mcp)/iu, tokens: ['uip', 'immunisation', 'vaccine', 'mcp'] },
  { pattern: /(ಭೇದಿ|ಒಆರ್‌ಎಸ್|ನಿರ್ಜಲೀಕರಣ|diarrh|ors|dehydrat)/iu, tokens: ['diarrhoea', 'ors', 'dehydration'] },
  { pattern: /(ಪ್ರಸವೋತ್ತರ|ಬಾಣಂತಿ|ಹೆರಿಗೆ\s*ನಂತರ|pnc|postnatal|postpartum)/iu, tokens: ['pnc', 'postnatal', 'mother'] },
  { pattern: /(ರಕ್ತಸ್ರಾವ|bleeding|hemorrhage|haemorrhage)/iu, tokens: ['bleeding', 'danger', 'referral'] },
  { pattern: /(ಸೆಳೆತ|ಫಿಟ್ಸ್|convulsion|fits|seizure)/iu, tokens: ['convulsion', 'danger', 'referral'] },
  { pattern: /(ಜ್ವರ|fever|hypothermia|ತಣ್ಣಗಾಗು)/iu, tokens: ['fever', 'danger', 'referral'] },
  { pattern: /(ಉಸಿರಾಟ|breathing|chest\s*indrawing)/iu, tokens: ['breathing', 'danger', 'referral'] },
  { pattern: /(ಅಪಾಯ|ತುರ್ತು|ರೆಫರಲ್|danger|emergency|urgent|referral)/iu, tokens: ['danger', 'referral'] },
]

const EMERGENCY_RE =
  /(bleeding|convulsion|fits|seizure|unconscious|not breathing|chest indrawing|severe pain|ರಕ್ತಸ್ರಾವ|ಸೆಳೆತ|ಫಿಟ್ಸ್|ಪ್ರಜ್ಞಾಹೀನ|ಉಸಿರಾಟದ ತೊಂದರೆ|ಎದೆ ಒಳಗೆ)/iu

const DOSAGE_RE =
  /(dosage|dose|how many mg|how much ml|prescribe|prescription|antibiotic|ಮಾತ್ರೆ ಪ್ರಮಾಣ|ಔಷಧಿ ಪ್ರಮಾಣ|ಎಷ್ಟು mg)/iu

export function detectQueryLanguage(text = '', preferredLanguage = 'en') {
  const hasKn = KANNADA_RE.test(text)
  const hasEn = ASCII_WORD_RE.test(text)
  if (hasKn && hasEn) {
    return { script: 'mixed', responseLang: 'kn' }
  }
  if (hasKn) {
    return { script: 'kn', responseLang: 'kn' }
  }
  return {
    script: 'en',
    responseLang: preferredLanguage === 'kn' ? 'kn' : 'en',
  }
}

export function normalizeGuidelineQuery(query = '') {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return []

  const rawTokens = q
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2)

  const expanded = new Set(rawTokens)
  for (const rule of GUIDELINE_SYNONYMS) {
    if (rule.pattern.test(q)) {
      rule.tokens.forEach((t) => expanded.add(t))
    }
  }
  return Array.from(expanded)
}

export function getCachedGuidelines(fallbackCorpus = HEALTHCARE_GUIDELINES) {
  try {
    const raw = localStorage.getItem(GUIDELINE_CACHE_KEY)
    if (!raw) {
      localStorage.setItem(GUIDELINE_CACHE_KEY, JSON.stringify(fallbackCorpus))
      return fallbackCorpus
    }
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0) {
      if (parsed.length !== fallbackCorpus.length) {
        localStorage.setItem(GUIDELINE_CACHE_KEY, JSON.stringify(fallbackCorpus))
        return fallbackCorpus
      }
      return parsed
    }
  } catch {
    // ignore storage errors
  }
  return fallbackCorpus
}

/**
 * Idempotently migrates legacy localStorage guideline cache ('sc_guideline_kb_v1')
 * into IndexedDB. Removes legacy key only after IndexedDB write succeeds.
 */
export async function migrateLegacyGuidelineCache() {
  if (typeof indexedDB === 'undefined' || typeof localStorage === 'undefined') {
    return { migrated: 0 }
  }
  let raw
  try {
    raw = localStorage.getItem(GUIDELINE_CACHE_KEY)
  } catch {
    return { migrated: 0 }
  }
  if (!raw) return { migrated: 0 }

  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { migrated: 0, malformed: true }
  }

  const valid = Array.isArray(parsed)
    ? parsed.filter((d) => d && typeof d.id === 'string' && d.id.trim())
    : []

  if (valid.length === 0) {
    return { migrated: 0 }
  }

  const written = await replaceGuidelinesCorpus(valid)
  try {
    localStorage.removeItem(GUIDELINE_CACHE_KEY)
  } catch {
    // ignore storage removal errors after successful IDB write
  }
  return { migrated: written.length }
}

/**
 * Primary offline guideline loader:
 * 1. Uses IndexedDB ('guidelines' store) and migrates any legacy localStorage cache.
 * 2. Seeds/refreshes bundled guidelines if IndexedDB is empty or missing bundled IDs.
 * 3. Falls back safely to localStorage / bundled corpus when IndexedDB is unavailable.
 */
export async function getOfflineGuidelines(fallbackCorpus = HEALTHCARE_GUIDELINES) {
  if (typeof indexedDB === 'undefined') {
    return getCachedGuidelines(fallbackCorpus)
  }

  try {
    await migrateLegacyGuidelineCache()
    const existing = await listGuidelines()
    const existingIds = new Set(existing.map((d) => d.id))
    const missingBundled = fallbackCorpus.some((d) => !existingIds.has(d.id))

    if (existing.length === 0 || missingBundled) {
      await replaceGuidelinesCorpus(fallbackCorpus)
      return await listGuidelines()
    }
    return existing
  } catch {
    return getCachedGuidelines(fallbackCorpus)
  }
}

/**
 * Retrieves relevant guideline passages, preferring current ('current') over
 * outdated/conflicting ('superseded') documents.
 */
export function retrieveGuidelinePassages(
  query = '',
  { corpus = null, topK = 3 } = {}
) {
  const docs = Array.isArray(corpus) ? corpus : getCachedGuidelines()
  const tokens = normalizeGuidelineQuery(query)
  if (tokens.length === 0) return []

  const scored = docs
    .map((doc) => {
      const haystack = [
        doc.title,
        doc.section,
        doc.authority,
        doc.en?.summary,
        ...(doc.en?.steps || []),
        doc.en?.referralTrigger,
        doc.kn?.summary,
        ...(doc.kn?.steps || []),
        doc.kn?.referralTrigger,
        ...(doc.keywords || []),
      ]
        .join(' ')
        .toLowerCase()

      let score = 0
      for (const tok of tokens) {
        if (haystack.includes(tok)) score += 1
        if ((doc.keywords || []).some((kw) => kw.toLowerCase().includes(tok))) score += 2
      }
      // Prefer current authoritative guidelines over superseded entries
      if (score > 0 && doc.status === 'superseded') {
        score = Math.max(0.5, score * 0.4)
      }
      return { doc, score }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (a.doc.status !== b.doc.status) {
        return a.doc.status === 'current' ? -1 : 1
      }
      return b.score - a.score
    })

  return scored.slice(0, topK).map((s) => s.doc)
}

export function detectEmergencyOrSafetyRisk(question = '', lang = 'en') {
  const q = String(question || '')
  const isEmergency = EMERGENCY_RE.test(q)
  const isDosageAsk = DOSAGE_RE.test(q)

  return {
    isEmergency,
    emergencyAlert: isEmergency
      ? lang === 'kn'
        ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆ: ತೀವ್ರ ರಕ್ತಸ್ರಾವ, ಸೆಳೆತ, ಪ್ರಜ್ಞಾಹೀನತೆ ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆಯಂತಹ ಅಪಾಯದ ಚಿಹ್ನೆಗಳು ಕಂಡುಬಂದರೆ AI ಸಲಹೆಗಾಗಿ ಕಾಯದೆ ತಕ್ಷಣ 108 ಆಂಬ್ಯುಲೆನ್ಸ್ ಅಥವಾ ಹತ್ತಿರದ PHC / FRU ಆಸ್ಪತ್ರೆಗೆ ರೆಫರ್ ಮಾಡಿ.'
        : 'Emergency Referral Alert: If danger signs (bleeding, convulsions, unconsciousness, or breathing difficulty) are present, arrange immediate referral via 108 / nearest PHC / FRU without waiting.'
      : '',
    isDosageAsk,
    dosageWarning: isDosageAsk
      ? lang === 'kn'
        ? 'ಸುರಕ್ಷತಾ ಸೂಚನೆ: ಈ ಸಹಾಯಕವು ಔಷಧಿ ಪ್ರಮಾಣ (dosage) ಅಥವಾ ವೈದ್ಯಕೀಯ ಚಿಕಿತ್ಸಾ ಸೂಚನೆಗಳನ್ನು ನೀಡುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ವೈದ್ಯಾಧಿಕಾರಿ / ANM ಸಲಹೆ ಪಡೆಯಿರಿ.'
        : 'Safety Notice: This assistant does not prescribe medications or clinical dosages. Please consult the PHC Medical Officer or ANM.'
      : '',
  }
}

export function buildCitationFromPassage(doc) {
  return {
    id: doc.id,
    title: doc.title,
    authority: doc.authority,
    section: doc.section,
    pageRef: doc.pageRef || '',
    sourceUrl: doc.sourceUrl || '',
    versionDate: doc.versionDate || '',
    status: doc.status || 'current',
  }
}

/**
 * Prevents fabricated citations by keeping only citations whose IDs exist in retrievedPassages.
 */
export function verifyCitations(candidateCitations = [], retrievedPassages = []) {
  const allowedMap = new Map(retrievedPassages.map((p) => [p.id, buildCitationFromPassage(p)]))
  if (!Array.isArray(candidateCitations) || candidateCitations.length === 0) {
    return retrievedPassages.map(buildCitationFromPassage)
  }
  const verified = []
  const seen = new Set()
  for (const c of candidateCitations) {
    const id = typeof c === 'string' ? c : c?.id
    if (id && allowedMap.has(id) && !seen.has(id)) {
      seen.add(id)
      verified.push(allowedMap.get(id))
    }
  }
  return verified.length > 0 ? verified : retrievedPassages.map(buildCitationFromPassage)
}

function buildGroundedGuidelineAnswer(passages, lang) {
  const primary = passages[0]
  const content = primary[lang] || primary.en
  const stepsText = (content.steps || []).map((s, idx) => `${idx + 1}. ${s}`).join('\n')
  const parts = [content.summary]
  if (stepsText) parts.push(stepsText)
  if (content.referralTrigger) parts.push(content.referralTrigger)
  return parts.join('\n\n')
}

export async function askGuidelineAssistant({
  question,
  preferredLanguage = 'en',
  client = supabase,
  configured = isSupabaseConfigured,
  online = typeof navigator === 'undefined' || navigator.onLine === undefined ? true : navigator.onLine,
  corpus = null,
} = {}) {
  const trimmed = typeof question === 'string' ? question.trim() : ''
  if (!trimmed) {
    throw new Error('Please enter a guideline question first.')
  }

  const langInfo = detectQueryLanguage(trimmed, preferredLanguage)
  const responseLang = langInfo.responseLang
  const safety = detectEmergencyOrSafetyRisk(trimmed, responseLang)
  const activeCorpus = Array.isArray(corpus) ? corpus : await getOfflineGuidelines()
  const passages = retrieveGuidelinePassages(trimmed, { corpus: activeCorpus, topK: 3 })

  const safetyNotice =
    responseLang === 'kn'
      ? 'ಶೈಕ್ಷಣಿಕ ಮಾರ್ಗದರ್ಶಿ ಮಾಹಿತಿ ಮಾತ್ರ — ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ಅಥವಾ ಚಿಕಿತ್ಸಾ ಸೂಚನೆ ಅಲ್ಲ.'
      : 'Educational guideline reference only — does not provide medical diagnoses or prescriptions.'

  if (passages.length === 0) {
    return {
      status: 'insufficient_evidence',
      source: 'insufficient-evidence',
      language: responseLang,
      detectedScript: langInfo.script,
      answer:
        responseLang === 'kn'
          ? 'ಕ್ಷಮಿಸಿ, ಅನುಮೋದಿತ ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಮಾರ್ಗಸೂಚಿ ಜ್ಞಾನಕೋಶದಲ್ಲಿ ಈ ಪ್ರಶ್ನೆಗೆ ವಿಶ್ವಾಸಾರ್ಹ ದಾಖಲೆ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ANM ಅಥವಾ PHC ವೈದ್ಯಾಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.'
          : 'No reliable supporting passage was found in the approved government guideline corpus for this question. Please consult your ANM or PHC Medical Officer.',
      passages: [],
      citations: [],
      safetyNotice,
      ...safety,
      hasOutdatedSource: false,
    }
  }

  const hasOutdatedSource = passages.some((p) => p.status === 'superseded')
  const verifiedCitations = passages.map(buildCitationFromPassage)
  const groundedAnswer = buildGroundedGuidelineAnswer(passages, responseLang)

  if (!online) {
    return {
      status: 'ok',
      source: 'offline-rag',
      language: responseLang,
      detectedScript: langInfo.script,
      answer: groundedAnswer,
      passages,
      citations: verifiedCitations,
      safetyNotice,
      ...safety,
      hasOutdatedSource,
    }
  }

  let hasSession = false
  if (configured && client?.auth?.getSession) {
    try {
      const { data } = await client.auth.getSession()
      hasSession = Boolean(data?.session?.access_token)
    } catch {
      hasSession = false
    }
  }

  if (!configured || !client || !hasSession || !client.functions?.invoke) {
    return {
      status: 'ok',
      source: 'local-rag',
      language: responseLang,
      detectedScript: langInfo.script,
      answer: groundedAnswer,
      passages,
      citations: verifiedCitations,
      safetyNotice,
      ...safety,
      hasOutdatedSource,
    }
  }

  try {
    const invokePromise = client.functions.invoke('government-assistant', {
      body: {
        question: trimmed,
        language: responseLang,
        mode: 'guideline-rag',
        retrievedGuidelines: passages.map((p) => ({
          id: p.id,
          title: p.title,
          section: p.section,
          pageRef: p.pageRef,
          sourceUrl: p.sourceUrl,
          versionDate: p.versionDate,
          content: p[responseLang] || p.en,
        })),
      },
    })

    const { data, error } = await Promise.race([
      invokePromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 15000)),
    ])

    if (error || !data?.reply?.answer) {
      return {
        status: 'ok',
        source: 'local-rag',
        language: responseLang,
        detectedScript: langInfo.script,
        answer: groundedAnswer,
        passages,
        citations: verifiedCitations,
        safetyNotice,
        ...safety,
        hasOutdatedSource,
      }
    }

    const safeCitations = verifyCitations(data.reply.citations, passages)
    return {
      status: 'ok',
      source: 'cloud-ai',
      language: responseLang,
      detectedScript: langInfo.script,
      answer: data.reply.answer,
      passages,
      citations: safeCitations,
      safetyNotice,
      ...safety,
      hasOutdatedSource,
    }
  } catch {
    return {
      status: 'ok',
      source: 'local-rag',
      language: responseLang,
      detectedScript: langInfo.script,
      answer: groundedAnswer,
      passages,
      citations: verifiedCitations,
      safetyNotice,
      ...safety,
      hasOutdatedSource,
    }
  }
}
