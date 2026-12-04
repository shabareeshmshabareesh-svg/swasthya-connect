// Deterministic offline parser for natural-language household registration speech.
// Never invents missing values or silently overwrites already-captured fields.

const NUMBER_WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  // Kannada
  ಒಂದು: 1,
  ಎರಡು: 2,
  ಮೂರು: 3,
  ನಾಲ್ಕು: 4,
  ಐದು: 5,
  ಆರು: 6,
  ಏಳು: 7,
  ಎಂಟು: 8,
  ಒಂಬತ್ತು: 9,
  ಹತ್ತು: 10,
  // Malayalam
  ഒന്ന്: 1,
  രണ്ട്: 2,
  മൂന്ന്: 3,
  നാല്: 4,
  അഞ്ച്: 5,
  // Tamil
  ஒன்று: 1,
  இரண்டு: 2,
  மூன்று: 3,
  நான்கு: 4,
  ஐந்து: 5,
  // Telugu
  ఒకటి: 1,
  రెండు: 2,
  మూడు: 3,
  నాలుగు: 4,
  ఐదు: 5,
}

const cleanToken = (s) =>
  (s || '')
    .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export function parseMembersCount(text) {
  if (!text) return null
  const lower = text.toLowerCase()
  const digitMatch = lower.match(
    /\b(\d{1,2})\s*(?:members?|people|persons?|family\s+members?|ಸದಸ್ಯರು|ಮಂದಿ|അംഗങ്ങൾ|உறுப்பினர்கள்|సభ్యులు)?\b/u
  )
  if (digitMatch) {
    const n = Number(digitMatch[1])
    if (n >= 1 && n <= 50) return n
  }
  for (const [word, num] of Object.entries(NUMBER_WORDS)) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(`(?:^|\\s)${escaped}(?:\\s|$|[.,])`, 'iu').test(lower)) {
      return num
    }
  }
  return null
}

/**
 * Extracts household fields from a natural-language sentence or transcript.
 * Returns only fields explicitly detected in the text.
 */
export function parseHouseholdSpeech(rawText) {
  const text = cleanToken(rawText)
  if (!text) return {}

  const extracted = {}

  // 1. Phone (exact 10-digit Indian mobile number if spoken/typed)
  const phoneSection = text.match(/(?:^|[^\d])(\d[\d\s-]{8,12}\d)(?=[^\d]|$)/)
  if (phoneSection) {
    const cleaned = phoneSection[1].replace(/[\s-]/g, '')
    if (/^\d{10}$/.test(cleaned)) extracted.phone = cleaned
  }

  // 2. Members count (require member keyword in multi-field text to avoid confusing with house/phone numbers)
  const memberPhrase = text.match(
    /(?:\b(\d{1,2})\s*(?:members?|people|persons?|family\s+members?)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|ಒಂದು|ಎರಡು|ಮೂರು|ನಾಲ್ಕು|ಐದು|ಆರು|ಏಳು|ಎಂಟು|ಒಂಬತ್ತು|ಹತ್ತು|ഒന്ന്|രണ്ട്|മൂന്ന്|നാല്|അഞ്ച്|ஒன்று|இரண்டு|மூன்று|நான்கு|ஐந்து|ఒకటి|రెండు|మూడు|నాలుగు|ఐదు)\s*(?:members?|people|persons?|family\s+members?|ಸದಸ್ಯರು|ಮಂದಿ|അംഗങ്ങൾ|உறுப்பினர்கள்|సభ్యులు))/iu
  )
  if (memberPhrase) {
    const count = parseMembersCount(memberPhrase[0])
    if (count) extracted.members = count
  }

  // 3. Head of household
  const headMatch = text.match(
    /(?:household\s+for|family\s+of|head\s+(?:of\s+household\s+)?(?:is|name)?|name\s+(?:is)?)\s+([\p{L}]+(?:\s+[\p{L}]+)?)(?=\s+(?:family|in|from|at|with)\b|[.,;]|$)/iu
  )
  if (headMatch) {
    const candidate = cleanToken(headMatch[1].replace(/\bfamily\b/iu, ''))
    if (candidate) extracted.headName = candidate
  }

  // 4. Village / area
  const villageMatch = text.match(
    /(?:village(?:\s+is|\s+name)?|area(?:\s+is)?|\bin|\bfrom)\s+([\p{L}\p{N}\s-]+?)(?=[.,;]|\s+(?:with|members?|address|phone|mobile|notes?)\b|$)/iu
  )
  if (villageMatch) {
    const candidate = cleanToken(villageMatch[1])
    if (candidate && !/^\d+\s*members?$/i.test(candidate)) {
      extracted.village = candidate
    }
  }

  // 5. Address or landmark
  const addressMatch = text.match(
    /(?:address(?:\s+is)?|landmark(?:\s+is)?)\s+([^.;]+?)(?=[.;]|\s+(?:phone|mobile|members?|notes?)\b|$)/iu
  )
  if (addressMatch) {
    const candidate = cleanToken(addressMatch[1].replace(/^is\s+/i, ''))
    if (candidate) extracted.address = candidate
  } else {
    const nearMatch = text.match(/\b(near\s+[^.;]+?)(?=[.;]|\s+(?:phone|mobile|members?|notes?)\b|$)/iu)
    if (nearMatch) {
      extracted.address = cleanToken(nearMatch[1])
    }
  }

  return extracted
}

/**
 * Parses a direct single-field answer when the assistant asks for one missing field.
 */
export function parseSingleFieldAnswer(field, rawText) {
  const text = cleanToken(rawText)
  if (!text) return {}

  if (field === 'members') {
    const count = parseMembersCount(text)
    return count ? { members: count } : {}
  }

  if (field === 'headName') {
    const stripped = cleanToken(
      text
        .replace(/^(?:the\s+)?(?:head\s+(?:of\s+household\s+)?(?:name\s+)?(?:is\s+)?|name\s+is\s+)/iu, '')
        .replace(/\bfamily\b$/iu, '')
    )
    return stripped ? { headName: stripped } : {}
  }

  if (field === 'village') {
    const stripped = cleanToken(
      text.replace(/^(?:the\s+)?(?:village\s+(?:is|name\s+is)?|area\s+is|in|from)\s+/iu, '')
    )
    return stripped ? { village: stripped } : {}
  }

  return {}
}

/**
 * Returns missing required household fields in conversational order.
 */
export function getMissingRequiredFields(form) {
  const missing = []
  if (!form?.headName?.trim()) missing.push('headName')
  if (!form?.village?.trim()) missing.push('village')
  if (!(Number(form?.members) >= 1)) missing.push('members')
  return missing
}
