import { GOVERNMENT_KNOWLEDGE_BASE } from '../data/governmentKnowledgeBase.js'

const KB_CACHE_KEY = 'sc_gov_kb_cache_v1'

// Maps regional-language healthcare terms (kn, ml, ta, te) to normalized search tokens
// so questions in any supported language retrieve the right verified government schemes.
const REGIONAL_KEYWORD_MAP = [
  // ASHA worker & incentives
  { pattern: /(ಆಶಾ|आशा|ആശ|ஆஷா|ఆశా)/u, tokens: ['asha'] },
  { pattern: /(ಪ್ರೋತ್ಸಾಹ|ಗೌರವಧನ|ಸೌಲಭ್ಯ|വേതന|ആനുകൂല്യ|ஊக்கத்தொகை|நன்மை|ప్రోత్సాహక|ప్రయోజన)/u, tokens: ['incentive', 'honorarium', 'payment'] },
  // Insurance & pension
  { pattern: /(ವಿಮೆ|ವಿಮಾ|ഇൻഷുറൻസ്|காப்பீடு|బీమా)/u, tokens: ['insurance', 'pmjjby', 'pmsby', 'pmjay'] },
  { pattern: /(ಪಿಂಚಣಿ|പെൻഷൻ|ஓய்வூதிய|పెన్షన్)/u, tokens: ['pension', 'pmsym'] },
  // Maternal / pregnancy
  { pattern: /(ಗರ್ಭಿಣಿ|ತಾಯಿ|ಹೆರಿಗೆ|ഗർഭിണി|പ്രസവ|கர்ப்பிணி|பிரசவ|గర్భిణీ|ప్రసవ)/u, tokens: ['pregnant', 'maternal', 'delivery', 'jsy', 'jssk', 'pmmvy'] },
  // Newborn / child / immunisation
  { pattern: /(ನವಜಾತ|ಶಿಶು|ಮಗು|മക്കൾ|നവജാത|കുട്ടി|பிறந்த|குழந்தை|నవజాత|శిశు|పిల్లల)/u, tokens: ['newborn', 'infant', 'child', 'jssk'] },
  { pattern: /(ಲಸಿಕೆ|പ്രതിരോധ|വാക്സിൻ|தடுப்பூசி|టీకా)/u, tokens: ['immunisation', 'vaccine', 'uip'] },
  // Free treatment / hospital / Ayushman
  { pattern: /(ಉಚಿತ|ಚಿಕಿತ್ಸೆ|ಆಸ್ಪತ್ರೆ|സൗജന്യ|ചികിത്സ|ആശുപത്രി|இலவச|சிகிச்சை|மருத்துவமனை|ఉచిత|చికిత్స|ఆసుపత్రి)/u, tokens: ['free', 'treatment', 'hospital', 'jssk', 'uip', 'pmjay'] },
  { pattern: /(ಆಯುಷ್ಮಾನ್|ആയുഷ്മാൻ|ஆயுஷ்மான்|ఆయుష్మాన్)/u, tokens: ['ayushman', 'pmjay', 'insurance'] },
  // Documents / eligibility / apply
  { pattern: /(ದಾಖಲೆ|രേഖ|ஆவண|పత్రా)/u, tokens: ['document', 'aadhaar', 'card'] },
]

export function expandQueryTokens(query = '') {
  const q = query.trim().toLowerCase()
  if (!q) return []

  const rawTokens = q
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)

  const expanded = new Set(rawTokens)
  for (const entry of REGIONAL_KEYWORD_MAP) {
    if (entry.pattern.test(q)) {
      entry.tokens.forEach((t) => expanded.add(t))
    }
  }
  return Array.from(expanded)
}

/**
 * Loads the verified government knowledge base, caching it locally for offline use.
 */
export function getVerifiedKnowledgeBase() {
  try {
    const cached = localStorage.getItem(KB_CACHE_KEY)
    if (!cached) {
      localStorage.setItem(KB_CACHE_KEY, JSON.stringify(GOVERNMENT_KNOWLEDGE_BASE))
      return GOVERNMENT_KNOWLEDGE_BASE
    }
    const parsed = JSON.parse(cached)
    if (Array.isArray(parsed) && parsed.length > 0) {
      if (parsed.length !== GOVERNMENT_KNOWLEDGE_BASE.length) {
        localStorage.setItem(KB_CACHE_KEY, JSON.stringify(GOVERNMENT_KNOWLEDGE_BASE))
        return GOVERNMENT_KNOWLEDGE_BASE
      }
      return parsed
    }
  } catch {
    // Fall back to in-memory bundled KB if localStorage is restricted.
  }
  return GOVERNMENT_KNOWLEDGE_BASE
}

/**
 * Searches the verified government knowledge base using both original tokens
 * and normalized regional-language healthcare keywords.
 */
export function searchGovernmentKnowledge(query = '', category = 'all') {
  const kb = getVerifiedKnowledgeBase()
  const pool = category === 'all' ? kb : kb.filter((item) => item.category === category)
  if (!query.trim()) return pool

  const tokens = expandQueryTokens(query)
  if (tokens.length === 0) return []

  const scored = pool
    .map((item) => {
      const haystack = [
        item.schemeName,
        item.description,
        item.intendedBeneficiaries,
        item.eligibility,
        item.benefits,
        item.requiredDocuments,
        item.applicationProcess,
        item.stateApplicability,
        ...(item.keywords || []),
      ]
        .join(' ')
        .toLowerCase()

      let score = 0
      tokens.forEach((tok) => {
        if (haystack.includes(tok)) score += 1
        if ((item.keywords || []).some((kw) => kw.includes(tok))) score += 1
      })
      return { item, score }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)

  return scored.map((s) => s.item)
}
