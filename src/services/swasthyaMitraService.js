import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { askGovernmentAssistant } from './governmentBenefitsService.js'
import { getLocalizedPageLabel, getLocalizedSuggestions, getMitraText } from '../i18n/mitraTranslations.js'

const APP_HELP_TOPICS = [
  {
    id: 'help-households',
    keywords: ['household', 'households', 'family', 'head of household', 'village', 'ಕುಟುಂಬ', 'കുടുംബം', 'குடும்பம்', 'కుటుంబం'],
    translations: {
      en: 'Managing Households: Open Households from the sidebar and tap "Add household" to record the head of household, village/area, family member count, address, and optional phone. All records save locally in IndexedDB and work offline.',
      kn: 'ಕುಟುಂಬ ನಿರ್ವಹಣೆ: ಸೈಡ್‌ಬಾರ್‌ನಿಂದ "ಕುಟುಂಬಗಳು" ತೆರೆಯಿರಿ ಮತ್ತು "ಕುಟುಂಬ ಸೇರಿಸಿ" ಒತ್ತಿ ಕುಟುಂಬದ ಮುಖ್ಯಸ್ಥರು, ಗ್ರಾಮ, ಸದಸ್ಯರ ಸಂಖ್ಯೆ ಮತ್ತು ವಿಳಾಸವನ್ನು ದಾಖಲಿಸಿ. ಎಲ್ಲಾ ಮಾಹಿತಿ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿಯೂ ಉಳಿಯುತ್ತದೆ.',
      ml: 'കുടുംബങ്ങളുടെ നിയന്ത്രണം: സൈഡ്‌ബാറിൽ നിന്ന് "കുടുംബങ്ങൾ" തുറന്ന് "കുടുംബം ചേർക്കുക" ക്ലിക്ക് ചെയ്ത് കുടുംബനാഥന്റെ പേര്, ഗ്രാമം, അംഗങ്ങളുടെ എണ്ണം എന്നിവ രേഖപ്പെടുത്തുക.',
      ta: 'குடும்பங்களை நிர்வகித்தல்: பக்கவாட்டுப் பட்டியிலிருந்து "குடும்பங்கள்" என்பதைத் திறந்து "குடும்பம் சேர்க்கவும்" என்பதைத் தட்டி விவரங்களைப் பதிவு செய்யவும். இவை ஆஃப்லைனிலும் சேமிக்கப்படும்.',
      te: 'కుటుంబాల నిర్వహణ: సైడ్‌బార్ నుండి "కుటుంబాలు" తెరిచి "కుటుంబాన్ని జోడించండి" నొక్కి కుటుంబ పెద్ద పేరు, గ్రామం మరియు సభ్యుల సంఖ్యను నమోదు చేయండి.',
    },
  },
  {
    id: 'help-patients',
    keywords: ['patient', 'patients', 'register', 'health category', 'linked', 'ರೋಗಿ', 'രോഗി', 'நோயாளி', 'రోగి'],
    translations: {
      en: 'Managing Patients: Open Patients from the sidebar and tap "Add patient". Every patient must be linked to an existing household so family records stay organised. You can search by patient or household name and view health category counts.',
      kn: 'ರೋಗಿಗಳ ನಿರ್ವಹಣೆ: "ರೋಗಿಗಳು" ಪುಟವನ್ನು ತೆರೆದು "ರೋಗಿ ಸೇರಿಸಿ" ಒತ್ತಿ. ಪ್ರತಿಯೊಬ್ಬ ರೋಗಿಯನ್ನು ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ಕುಟುಂಬಕ್ಕೆ ಲಿಂಕ್ ಮಾಡಬೇಕು.',
      ml: 'രോഗികളുടെ നിയന്ത്രണം: "രോഗികൾ" പേജ് തുറന്ന് "രോഗിയെ ചേർക്കുക" തിരഞ്ഞെടുക്കുക. ഓരോ രോഗിയെയും നിലവിലുള്ള ഒരു കുടുംബവുമായി ബന്ധിപ്പിക്കേണ്ടതുണ്ട്.',
      ta: 'நோயாளிகளை நிர்வகித்தல்: "நோயாளிகள்" பக்கத்தைத் திறந்து "நோயாளியைச் சேர்க்கவும்" என்பதைத் தட்டவும். ஒவ்வொரு நோயாளியும் ஒரு குடும்பத்துடன் இணைக்கப்பட வேண்டும்.',
      te: 'రోగుల నిర్వహణ: "రోగులు" పేజీని తెరిచి "రోగిని జోడించండి" నొక్కండి. ప్రతి రోగిని ఇప్పటికే ఉన్న కుటుంబంతో లింక్ చేయాలి.',
    },
  },
  {
    id: 'help-visits',
    keywords: ['visit', 'visits', 'record a household visit', 'visit management', 'observations', 'swasthya ai', 'ಭೇಟಿ', 'സന്ദർശനം', 'வருகை', 'సందర్శన'],
    translations: {
      en: 'Recording Household Visits: Open Visit Management and tap "Record visit", select the patient (their household links automatically), and enter the visit date, type, observations, action taken, and optional follow-up date. You can also use Swasthya AI to structure visit notes.',
      kn: 'ಮನೆ ಭೇಟಿ ದಾಖಲಿಸುವುದು: "ಭೇಟಿ ನಿರ್ವಹಣೆ" ತೆರೆದು "ಭೇಟಿ ದಾಖಲಿಸಿ" ಒತ್ತಿ, ರೋಗಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಮತ್ತು ಭೇಟಿಯ ದಿನಾಂಕ, ಪ್ರಕಾರ, ವೀಕ್ಷಣೆಗಳು ಮತ್ತು ಕ್ರಮಗಳನ್ನು ನಮೂದಿಸಿ.',
      ml: 'സന്ദർശനം രേഖപ്പെടുത്തൽ: "സന്ദർശന മാനേജ്മെന്റ്" തുറന്ന് "സന്ദർശനം രേഖപ്പെടുത്തുക" അമർത്തുക. രോഗിയെ തിരഞ്ഞെടുത്ത് തീയതിയും വിവരങ്ങളും നൽകുക.',
      ta: 'வீட்டு வருகையைப் பதிவு செய்தல்: "வருகை மேலாண்மை" பக்கத்தைத் திறந்து "வருகையைப் பதிவு செய்" என்பதைத் தட்டி நோயாளியையும் வருகை விவரங்களையும் உள்ளிடவும்.',
      te: 'సందర్శన నమోదు: "సందర్శన నిర్వహణ" తెరిచి "సందర్శనను నమోదు చేయండి" నొక్కండి. రోగిని ఎంచుకుని తేదీ మరియు వివరాలు నమోదు చేయండి.',
    },
  },
  {
    id: 'help-followups',
    keywords: ['follow-up', 'follow-ups', 'followup', 'overdue', 'scheduled', 'reschedule', 'ಫಾಲೋ-ಅಪ್', 'ഫോളോ-അപ്പ്', 'தொடர்', 'ఫాలో-అప్'],
    translations: {
      en: 'Managing Follow-ups: Open Follow-ups to see Pending, Overdue, and Completed counts. Any Pending follow-up past its scheduled date is automatically marked Overdue (Completed and Cancelled items are never marked overdue).',
      kn: 'ಫಾಲೋ-ಅಪ್ ನಿರ್ವಹಣೆ: ಬಾಕಿ, ವಿಳಂಬಿತ ಮತ್ತು ಪೂರ್ಣಗೊಂಡ ಫಾಲೋ-ಅಪ್‌ಗಳನ್ನು ನೋಡಲು "ಫಾಲೋ-ಅಪ್‌ಗಳು" ತೆರೆಯಿರಿ. ನಿಗದಿತ ದಿನಾಂಕ ಮೀರಿದ ಬಾಕಿ ಫಾಲೋ-ಅಪ್‌ಗಳು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ವಿಳಂಬಿತ ಎಂದು ತೋರಿಸುತ್ತವೆ.',
      ml: 'ഫോളോ-അപ്പുകൾ: തീയതി കഴിഞ്ഞതും തീർപ്പാകാത്തതുമായ ഫോളോ-അപ്പുകൾ സ്വയമേവ "Overdue" ആയി കാണിക്കും. പൂർത്തിയായവ അങ്ങനെ തന്നെ നിലനിൽക്കും.',
      ta: 'தொடர் கண்காணிப்பு: காலாவதியான நிலுவை தொடர் கண்காணிப்புகள் தானாகவே "Overdue" எனக் காட்டப்படும். முடிந்தவை மாற்றப்படாது.',
      te: 'ఫాలో-అప్‌ల నిర్వహణ: గడువు దాటిన పెండింగ్ ఫాలో-అప్‌లు స్వయంచాలకంగా "Overdue"గా చూపబడతాయి. పూర్తయినవి అలాగే ఉంటాయి.',
    },
  },
  {
    id: 'help-dashboard',
    keywords: ['dashboard', 'statistics', 'stats', 'overview', 'count', 'numbers', 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', 'ഡാഷ്ബോർഡ്', 'டாஷ்போர்டு', 'డ్యాష్‌బోర్డ్'],
    translations: {
      en: 'Understanding the Dashboard: Your ASHA Dashboard shows live counts saved in IndexedDB on this device: Total households, Registered patients, Total visits, and Pending follow-ups, plus Recent visits and Follow-ups overview.',
      kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮಾಹಿತಿ: ನಿಮ್ಮ ASHA ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿದ ಒಟ್ಟು ಕುಟುಂಬಗಳು, ನೋಂದಾಯಿತ ರೋಗಿಗಳು, ಒಟ್ಟು ಭೇಟಿಗಳು ಮತ್ತು ಬಾಕಿ ಫಾಲೋ-ಅಪ್‌ಗಳ ನೈಜ ಸಂಖ್ಯೆಯನ್ನು ತೋರಿಸುತ್ತದೆ.',
      ml: 'ഡാഷ്ബോർഡ് വിവരങ്ങൾ: ഈ ഉപകരണത്തിൽ സംരക്ഷിച്ചിട്ടുള്ള കുടുംബങ്ങൾ, രോഗികൾ, സന്ദർശനങ്ങൾ, ഫോളോ-അപ്പുകൾ എന്നിവയുടെ യഥാർത്ഥ എണ്ണം ഡാഷ്ബോർഡിൽ കാണാം.',
      ta: 'டாஷ்போர்டு விவரம்: இந்தச் சாதனத்தில் சேமிக்கப்பட்ட குடும்பங்கள், நோயாளிகள், வருகைகள் மற்றும் தொடர் கண்காணிப்புகளின் எண்ணிக்கையை டாஷ்போர்டு காட்டுகிறது.',
      te: 'డ్యాష్‌బోర్డ్ వివరాలు: ఈ పరికరంలో సేవ్ చేసిన కుటుంబాలు, రోగులు, సందర్శనలు మరియు పెండింగ్ ఫాలో-అప్‌ల సంఖ్యను డ్యాష్‌బోర్డ్ చూపుతుంది.',
    },
  },
  {
    id: 'help-offline',
    keywords: ['offline', 'sync', 'pwa', 'install', 'internet', 'language', 'settings', 'ಆಫ್‌ಲೈನ್', 'ഓഫ്‌ലൈൻ', 'ஆஃப்லைன்', 'ఆఫ్‌లైన్'],
    translations: {
      en: 'Offline Mode & Settings: Swasthya Connect stores all records locally in IndexedDB so you can work without internet. You can change your region and language anytime in Settings.',
      kn: 'ಆಫ್‌ಲೈನ್ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್‌ಗಳು: ಸ್ವಾಸ್ಥ್ಯ ಕನೆಕ್ಟ್ ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ. ನೀವು ಯಾವಾಗ ಬೇಕಾದರೂ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಪ್ರದೇಶ ಮತ್ತು ಭಾಷೆಯನ್ನು ಬದಲಾಯಿಸಬಹುದು.',
      ml: 'ഓഫ്‌ലൈൻ & ക്രമീകരണങ്ങൾ: ഇന്റർനെറ്റ് ഇല്ലാതെ തന്നെ വിവരങ്ങൾ സംരക്ഷിക്കാം. ക്രമീകരണങ്ങളിൽ ഭാഷ എപ്പോൾ വേണമെങ്കിലും മാറ്റാം.',
      ta: 'ஆஃப்லைன் & அமைப்புகள்: இணையம் இல்லாமலேயே தரவுகளைச் சேமிக்கலாம். அமைப்புகளில் மொழியை எப்போது வேண்டுமானாலும் மாற்றலாம்.',
      te: 'ఆఫ్‌లైన్ & సెట్టింగ్‌లు: ఇంటర్నెట్ లేకపోయినా డేటా సేవ్ అవుతుంది. సెట్టింగ్‌లలో భాషను ఎప్పుడైనా మార్చుకోవచ్చు.',
    },
  },
]

export function getPageContextConfig(pathname, language = 'en') {
  return {
    label: getLocalizedPageLabel(pathname, language),
    suggestions: getLocalizedSuggestions(pathname, language),
  }
}

export async function getMitraAiStatus() {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true
  if (!online) return { online: false, cloudReady: false, label: 'Offline Knowledge' }
  if (!isSupabaseConfigured || !supabase) {
    return { online: true, cloudReady: false, label: 'Offline Knowledge' }
  }
  try {
    const { data } = await supabase.auth.getSession()
    if (data?.session?.access_token) {
      return { online: true, cloudReady: true, label: 'Online AI' }
    }
  } catch {
    // Ignore session check errors.
  }
  return { online: true, cloudReady: false, label: 'Offline Knowledge' }
}

function matchAppHelp(question) {
  const q = question.toLowerCase()
  let best = null
  let bestScore = 0
  for (const topic of APP_HELP_TOPICS) {
    let score = 0
    for (const kw of topic.keywords) {
      if (q.includes(kw)) score += 1
    }
    if (score > bestScore) {
      bestScore = score
      best = topic
    }
  }
  return bestScore > 0 ? best : null
}

/**
 * Answers user questions using either built-in multilingual Application Guide
 * or the existing governmentBenefitsService (verified KB + server-side AI).
 */
export async function askSwasthyaMitra({
  question,
  language = 'en',
  history = [],
  lastSchemes = [],
}) {
  const trimmed = typeof question === 'string' ? question.trim() : ''
  if (!trimmed) {
    throw new Error('Please type or speak a question.')
  }

  const appMatch = matchAppHelp(trimmed)
  const isSchemeQuery =
    /\b(scheme|benefit|incentive|insurance|pension|jsy|jssk|pmmvy|pmjay|ayushman|pmjjby|pmsby|pmsym|pregnant|newborn|vaccine|immunisation|immunization|free treatment|hospital|eligible|eligibility|document|apply)\b/i.test(
      trimmed
    ) ||
    /(ಆಶಾ|ಸೌಲಭ್ಯ|ಗರ್ಭಿಣಿ|ಯೋಜನೆ|ನವಜಾತ|ಆಯುಷ್ಮಾನ್|ആശാ|ആനുകൂല്യ|ഗർഭിണി|പദ്ധതി|നവജാത|ஆஷா|நன்மை|கர்ப்பிணி|திட்டம்|பிறந்த|ఆశా|ప్రయోజన|గర్భిణీ|పథక|నవజాత)/.test(
      trimmed
    )

  if (appMatch && !isSchemeQuery) {
    const hasNativeTranslation = Boolean(appMatch.translations[language])
    const answerLanguage = hasNativeTranslation ? language : 'en'
    const answer = appMatch.translations[answerLanguage]
    return {
      kind: 'app-guide',
      answerLanguage,
      sourceLabel: hasNativeTranslation
        ? 'Application Guide (Offline Ready)'
        : 'Application Guide (English fallback)',
      notice:
        !hasNativeTranslation && language !== 'en'
          ? 'This application guide entry is shown in English because a verified translation for your selected language is not yet available.'
          : '',
      answer,
      schemes: [],
    }
  }

  const govResult = await askGovernmentAssistant({
    question: trimmed,
    language,
    history,
    lastSchemes,
  })

  const isCloudAi = govResult.source === 'cloud-ai'
  const answerLanguage = language === 'tcy' ? 'en' : language

  return {
    kind: isCloudAi ? 'cloud-ai' : 'gov-kb',
    answerLanguage,
    sourceLabel: isCloudAi
      ? getMitraText(language, 'onlineStatus')
      : language !== 'en'
        ? getMitraText(language, 'englishLabel')
        : getMitraText(language, 'offlineStatus'),
    notice: govResult.notice || '',
    answer: govResult.answer,
    verifyWith: govResult.verifyWith,
    schemes: govResult.schemes || [],
  }
}
