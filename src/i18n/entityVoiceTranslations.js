// Localized voice prompts and readbacks for Patient, Visit, and Follow-up entry.
// Tulu (tcy) falls back to English without inventing Tulu translations.

export const ENTITY_VOICE_UI = {
  en: {
    patient_initialPrompt:
      'Tap the microphone and describe the patient (name, age, gender, health category, and household).',
    patient_ask_fullName: 'What is the patient’s full name?',
    patient_ask_age: 'What is the patient’s age in years?',
    patient_ask_gender: 'What is the patient’s gender (Female, Male, or Other)?',
    patient_ask_healthCategory: 'What is the patient’s health category?',
    patient_ask_householdId: 'Which existing household does this patient belong to?',
    patient_readback:
      'Patient summary. Name: {fullName}. Age: {age} years. Gender: {gender}. Category: {healthCategory}. Household: {householdName}. Please confirm to save.',

    visit_initialPrompt:
      'Tap the microphone and describe the visit (patient name, visit type, observations, and action taken).',
    visit_ask_patientId: 'Which registered patient was visited?',
    visit_ask_visitDate: 'What was the visit date (for example, today or YYYY-MM-DD)?',
    visit_ask_visitType: 'What type of visit was this?',
    visit_ask_observations: 'What observations were reported during this visit?',
    visit_ask_actionTaken: 'What action or health education was provided?',
    visit_ask_status: 'What is the visit status (Completed, Scheduled, Follow-up Required, or Missed)?',
    visit_readback:
      'Visit summary. Patient: {patientName}. Date: {visitDate}. Type: {visitType}. Status: {status}. Observations: {observations}. Action taken: {actionTaken}. Please confirm to save.',

    followup_initialPrompt:
      'Tap the microphone and describe the follow-up (patient name, reason, and scheduled date).',
    followup_ask_patientId: 'Which registered patient needs this follow-up?',
    followup_ask_scheduledDate: 'What is the scheduled follow-up date (for example, tomorrow or YYYY-MM-DD)?',
    followup_ask_reason: 'What is the reason for this follow-up?',
    followup_ask_status: 'What is the follow-up status (Pending, Completed, Overdue, or Cancelled)?',
    followup_readback:
      'Follow-up summary. Patient: {patientName}. Scheduled date: {scheduledDate}. Reason: {reason}. Status: {status}. Please confirm to save.',
  },
  kn: {
    patient_initialPrompt: 'ಮೈಕ್ ಒತ್ತಿ ರೋಗಿಯ ಹೆಸರು, ವಯಸ್ಸು, ಲಿಂಗ, ಆರೋಗ್ಯ ವರ್ಗ ಮತ್ತು ಕುಟುಂಬವನ್ನು ಹೇಳಿ.',
    patient_ask_fullName: 'ರೋಗಿಯ ಪೂರ್ಣ ಹೆಸರು ಏನು?',
    patient_ask_age: 'ರೋಗಿಯ ವಯಸ್ಸು ಎಷ್ಟು ವರ್ಷ?',
    patient_ask_gender: 'ರೋಗಿಯ ಲಿಂಗ ಯಾವುದು (ಮಹಿಳೆ, ಪುರುಷ, ಅಥವಾ ಇತರೆ)?',
    patient_ask_healthCategory: 'ರೋಗಿಯ ಆರೋಗ್ಯ ವರ್ಗ ಯಾವುದು?',
    patient_ask_householdId: 'ಈ ರೋಗಿ ಯಾವ ಕುಟುಂಬಕ್ಕೆ ಸೇರಿದ್ದಾರೆ?',
    patient_readback:
      'ರೋಗಿಯ ಸಾರಾಂಶ. ಹೆಸರು: {fullName}. ವಯಸ್ಸು: {age} ವರ್ಷ. ಲಿಂಗ: {gender}. ವರ್ಗ: {healthCategory}. ಕುಟುಂಬ: {householdName}. ಉಳಿಸಲು ದೃಢೀಕರಿಸಿ.',

    visit_initialPrompt: 'ಮೈಕ್ ಒತ್ತಿ ಭೇಟಿಯ ವಿವರಗಳನ್ನು (ರೋಗಿ, ಭೇಟಿ ಪ್ರಕಾರ, ವೀಕ್ಷಣೆಗಳು ಮತ್ತು ಕ್ರಮ) ಹೇಳಿ.',
    visit_ask_patientId: 'ಯಾವ ರೋಗಿಯನ್ನು ಭೇಟಿ ಮಾಡಲಾಗಿದೆ?',
    visit_ask_visitDate: 'ಭೇಟಿಯ ದಿನಾಂಕ ಯಾವುದು?',
    visit_ask_visitType: 'ಇದು ಯಾವ ಪ್ರಕಾರದ ಭೇಟಿ?',
    visit_ask_observations: 'ಭೇಟಿಯಲ್ಲಿ ಗಮನಿಸಿದ ಅಂಶಗಳು ಯಾವುವು?',
    visit_ask_actionTaken: 'ತೆಗೆದುಕೊಂಡ ಕ್ರಮ ಅಥವಾ ಆರೋಗ್ಯ ಶಿಕ್ಷಣ ಏನು?',
    visit_ask_status: 'ಭೇಟಿಯ ಸ್ಥಿತಿ ಏನು?',
    visit_readback:
      'ಭೇಟಿಯ ಸಾರಾಂಶ. ರೋಗಿ: {patientName}. ದಿನಾಂಕ: {visitDate}. ಪ್ರಕಾರ: {visitType}. ಸ್ಥಿತಿ: {status}. ಉಳಿಸಲು ದೃಢೀಕರಿಸಿ.',

    followup_initialPrompt: 'ಮೈಕ್ ಒತ್ತಿ ಫಾಲೋ-ಅಪ್ ವಿವರಗಳನ್ನು (ರೋಗಿ, ಕಾರಣ ಮತ್ತು ದಿನಾಂಕ) ಹೇಳಿ.',
    followup_ask_patientId: 'ಯಾವ ರೋಗಿಗೆ ಫಾಲೋ-ಅಪ್ ಬೇಕು?',
    followup_ask_scheduledDate: 'ಫಾಲೋ-ಅಪ್ ದಿನಾಂಕ ಯಾವುದು?',
    followup_ask_reason: 'ಫಾಲೋ-ಅಪ್‌ಗೆ ಕಾರಣವೇನು?',
    followup_ask_status: 'ಫಾಲೋ-ಅಪ್ ಸ್ಥಿತಿ ಏನು?',
    followup_readback:
      'ಫಾಲೋ-ಅಪ್ ಸಾರಾಂಶ. ರೋಗಿ: {patientName}. ದಿನಾಂಕ: {scheduledDate}. ಕಾರಣ: {reason}. ಸ್ಥಿತಿ: {status}. ಉಳಿಸಲು ದೃಢೀಕರಿಸಿ.',
  },
  ml: {
    patient_initialPrompt: 'മൈക്ക് അമർത്തി രോഗിയുടെ പേര്, പ്രായം, ലിംഗഭേദം, ആരോഗ്യ വിഭാഗം, കുടുംബം എന്നിവ പറയുക.',
    patient_ask_fullName: 'രോഗിയുടെ മുഴുവൻ പേര് എന്താണ്?',
    patient_ask_age: 'രോഗിയുടെ പ്രായം എത്രയാണ്?',
    patient_ask_gender: 'രോഗിയുടെ ലിംഗഭേദം എന്താണ്?',
    patient_ask_healthCategory: 'രോഗിയുടെ ആരോഗ്യ വിഭാഗം ഏതാണ്?',
    patient_ask_householdId: 'ഈ രോഗി ഏത് കുടുംബത്തിലാണ് ഉൾപ്പെടുന്നത്?',
    patient_readback: 'രോഗിയുടെ വിവരങ്ങൾ: {fullName}, {age} വയസ്സ്, {gender}, {healthCategory}. സേവ് ചെയ്യാൻ സ്ഥിരീകരിക്കുക.',

    visit_initialPrompt: 'മൈക്ക് അമർത്തി സന്ദർശന വിവരങ്ങൾ (രോഗി, തരം, നിരീക്ഷണങ്ങൾ, നടപടി) പറയുക.',
    visit_ask_patientId: 'ഏത് രോഗിയെയാണ് സന്ദർശിച്ചത്?',
    visit_ask_visitDate: 'സന്ദർശന തീയതി ഏതാണ്?',
    visit_ask_visitType: 'സന്ദർശനത്തിന്റെ തരം ഏതാണ്?',
    visit_ask_observations: 'സന്ദർശനത്തിലെ നിരീക്ഷണങ്ങൾ എന്തൊക്കെയാണ്?',
    visit_ask_actionTaken: 'എന്താണ് ചെയ്ത നടപടി അല്ലെങ്കിൽ ആരോഗ്യ നിർദ്ദേശം?',
    visit_ask_status: 'സന്ദർശന നില എന്താണ്?',
    visit_readback: 'സന്ദർശന വിവരങ്ങൾ: {patientName}, {visitDate}, {visitType}, {status}. സേവ് ചെയ്യാൻ സ്ഥിരീകരിക്കുക.',

    followup_initialPrompt: 'മൈക്ക് അമർത്തി ഫോളോ-അപ്പ് വിവരങ്ങൾ (രോഗി, കാരണം, തീയതി) പറയുക.',
    followup_ask_patientId: 'ഏത് രോഗിക്കാണ് ഫോളോ-അപ്പ് വേണ്ടത്?',
    followup_ask_scheduledDate: 'ഫോളോ-അപ്പ് തീയതി ഏതാണ്?',
    followup_ask_reason: 'ഫോളോ-അപ്പിനുള്ള കാരണം എന്താണ്?',
    followup_ask_status: 'ഫോളോ-അപ്പ് നില എന്താണ്?',
    followup_readback: 'ഫോളോ-അപ്പ് വിവരങ്ങൾ: {patientName}, {scheduledDate}, {reason}. സേവ് ചെയ്യാൻ സ്ഥിരീകരിക്കുക.',
  },
  ta: {
    patient_initialPrompt: 'மைக்கைத் தட்டி நோயாளியின் பெயர், வயது, பாலினம், பிரிவு மற்றும் குடும்பத்தைக் கூறவும்.',
    patient_ask_fullName: 'நோயாளியின் முழுப் பெயர் என்ன?',
    patient_ask_age: 'நோயாளியின் வயது என்ன?',
    patient_ask_gender: 'நோயாளியின் பாலினம் என்ன?',
    patient_ask_healthCategory: 'நோயாளியின் சுகாதாரப் பிரிவு என்ன?',
    patient_ask_householdId: 'இந்த நோயாளி எந்தக் குடும்பத்தைச் சேர்ந்தவர்?',
    patient_readback: 'நோயாளி சுருக்கம்: {fullName}, {age} வயது, {gender}, {healthCategory}. சேமிக்க உறுதிப்படுத்தவும்.',

    visit_initialPrompt: 'மைக்கைத் தட்டி வருகை விவரங்களை (நோயாளி, வகை, கவனிப்புகள், நடவடிக்கை) கூறவும்.',
    visit_ask_patientId: 'எந்த நோயாளியைப் பார்வையிட்டீர்கள்?',
    visit_ask_visitDate: 'வருகை தேதி என்ன?',
    visit_ask_visitType: 'வருகை வகை என்ன?',
    visit_ask_observations: 'வருகையில் கவனித்தவை என்ன?',
    visit_ask_actionTaken: 'எடுத்த நடவடிக்கை அல்லது சுகாதார ஆலோசனை என்ன?',
    visit_ask_status: 'வருகை நிலை என்ன?',
    visit_readback: 'வருகை சுருக்கம்: {patientName}, {visitDate}, {visitType}, {status}. சேமிக்க உறுதிப்படுத்தவும்.',

    followup_initialPrompt: 'மைக்கைத் தட்டி தொடர் கண்காணிப்பு விவரங்களை (நோயாளி, காரணம், தேதி) கூறவும்.',
    followup_ask_patientId: 'எந்த நோயாளிக்கு தொடர் கண்காணிப்பு தேவை?',
    followup_ask_scheduledDate: 'தொடர் கண்காணிப்பு தேதி என்ன?',
    followup_ask_reason: 'தொடர் கண்காணிப்புக்கான காரணம் என்ன?',
    followup_ask_status: 'தொடர் கண்காணிப்பு நிலை என்ன?',
    followup_readback: 'தொடர் கண்காணிப்பு சுருக்கம்: {patientName}, {scheduledDate}, {reason}. சேமிக்க உறுதிப்படுத்தவும்.',
  },
  te: {
    patient_initialPrompt: 'మైక్ నొక్కి రోగి పేరు, వయస్సు, లింగం, ఆరోగ్య విభాగం మరియు కుటుంబాన్ని చెప్పండి.',
    patient_ask_fullName: 'రోగి పూర్తి పేరు ఏమిటి?',
    patient_ask_age: 'రోగి వయస్సు ఎంత?',
    patient_ask_gender: 'రోగి లింగం ఏమిటి?',
    patient_ask_healthCategory: 'రోగి ఆరోగ్య విభాగం ఏమిటి?',
    patient_ask_householdId: 'ఈ రోగి ఏ కుటుంబానికి చెందినవారు?',
    patient_readback: 'రోగి సారాంశం: {fullName}, {age} సంవత్సరాలు, {gender}, {healthCategory}. సేవ్ చేయడానికి నిర్ధారించండి.',

    visit_initialPrompt: 'మైక్ నొక్కి సందర్శన వివరాలను (రోగి, రకం, పరిశీలనలు, తీసుకున్న చర్య) చెప్పండి.',
    visit_ask_patientId: 'ఏ రోగిని సందర్శించారు?',
    visit_ask_visitDate: 'సందర్శన తేదీ ఏమిటి?',
    visit_ask_visitType: 'సందర్శన రకం ఏమిటి?',
    visit_ask_observations: 'సందర్శనలో గమనించినవి ఏమిటి?',
    visit_ask_actionTaken: 'తీసుకున్న చర్య లేదా ఆరోగ్య సలహా ఏమిటి?',
    visit_ask_status: 'సందర్శన స్థితి ఏమిటి?',
    visit_readback: 'సందర్శన సారాంశం: {patientName}, {visitDate}, {visitType}, {status}. సేవ్ చేయడానికి నిర్ధారించండి.',

    followup_initialPrompt: 'మైక్ నొక్కి ఫాలో-అప్ వివరాలను (రోగి, కారణం, తేదీ) చెప్పండి.',
    followup_ask_patientId: 'ఏ రోగికి ఫాలో-అప్ అవసరం?',
    followup_ask_scheduledDate: 'ఫాలో-అప్ తేదీ ఏమిటి?',
    followup_ask_reason: 'ఫాలో-అప్ కారణం ఏమిటి?',
    followup_ask_status: 'ఫాలో-అప్ స్థితి ఏమిటి?',
    followup_readback: 'ఫాలో-అప్ సారాంశం: {patientName}, {scheduledDate}, {reason}. సేవ్ చేయడానికి నిర్ధారించండి.',
  },
  tcy: {},
}

export function getEntityVoiceText(language, key, vars) {
  const dict = ENTITY_VOICE_UI[language] || ENTITY_VOICE_UI.en
  let text = dict[key] ?? ENTITY_VOICE_UI.en[key] ?? key
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      text = text.replaceAll(`{${k}}`, String(v))
    })
  }
  return text
}
