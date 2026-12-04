// Localized prompts and controls for conversational household voice registration.
// Tulu (tcy) falls back to English without inventing Tulu translations.

export const HOUSEHOLD_VOICE_UI = {
  en: {
    voiceMode: 'Voice registration',
    manualMode: 'Manual registration',
    initialPrompt:
      'Tap the microphone and describe the household (for example: head name, village, members, and address).',
    ask_headName: 'What is the name of the head of household?',
    ask_village: 'Which village or area is this household in?',
    ask_members: 'How many family members are in this household?',
    confirmPrompt: 'All required details are ready. Please review and confirm saving.',
    readback:
      'Household summary. Head of household: {headName}. Village: {village}. Family members: {members}.{addressPart}{phonePart} Please confirm to save.',
    addressPart: ' Address: {address}.',
    phonePart: ' Phone: {phone}.',
    repeatQuestion: 'Repeat question',
    continueBtn: 'Apply & Continue',
    confirmSave: 'Confirm & Save',
    editDetails: 'Edit Details',
    transcriptLabel: 'Recognized speech (editable)',
    transcriptPlaceholder: 'Spoken words will appear here, or type directly…',
    progressLabel: 'Required fields',
    noVoiceFallback:
      'No {lang} voice output is installed in this browser. Questions are shown on screen; you can still speak or type.',
    tuluFallback:
      'Tulu voice recognition and speech output are unavailable; text entry is ready.',
    couldNotExtractMembers: 'Please say or enter a number of family members (1 or more).',
  },
  kn: {
    voiceMode: 'ಧ್ವನಿ ನೋಂದಣಿ',
    manualMode: 'ಕೈಯಾರೆ ನೋಂದಣಿ',
    initialPrompt:
      'ಮೈಕ್ ಒತ್ತಿ ಮತ್ತು ಕುಟುಂಬದ ಮುಖ್ಯಸ್ಥರ ಹೆಸರು, ಗ್ರಾಮ, ಸದಸ್ಯರ ಸಂಖ್ಯೆ ಮತ್ತು ವಿಳಾಸವನ್ನು ಹೇಳಿ.',
    ask_headName: 'ಕುಟುಂಬದ ಮುಖ್ಯಸ್ಥರ ಹೆಸರು ಏನು?',
    ask_village: 'ಈ ಕುಟುಂಬ ಯಾವ ಗ್ರಾಮ ಅಥವಾ ಪ್ರದೇಶದಲ್ಲಿದೆ?',
    ask_members: 'ಈ ಕುಟುಂಬದಲ್ಲಿ ಎಷ್ಟು ಸದಸ್ಯರಿದ್ದಾರೆ?',
    confirmPrompt: 'ಎಲ್ಲಾ ಅಗತ್ಯ ವಿವರಗಳು ಸಿದ್ಧವಾಗಿವೆ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಉಳಿಸಿ.',
    readback:
      'ಕುಟುಂಬದ ಸಾರಾಂಶ. ಮುಖ್ಯಸ್ಥರು: {headName}. ಗ್ರಾಮ: {village}. ಸದಸ್ಯರು: {members}.{addressPart}{phonePart} ದಯವಿಟ್ಟು ಉಳಿಸಲು ದೃಢೀಕರಿಸಿ.',
    addressPart: ' ವಿಳಾಸ: {address}.',
    phonePart: ' ಫೋನ್: {phone}.',
    repeatQuestion: 'ಪ್ರಶ್ನೆ ಮತ್ತೆ ಕೇಳಿ',
    continueBtn: 'ಸೇರಿಸಿ ಮತ್ತು ಮುಂದುವರಿಸಿ',
    confirmSave: 'ದೃಢೀಕರಿಸಿ ಮತ್ತು ಉಳಿಸಿ',
    editDetails: 'ವಿವರಗಳನ್ನು ತಿದ್ದುಪಡಿ ಮಾಡಿ',
    transcriptLabel: 'ಗುರುತಿಸಲಾದ ಮಾತು (ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು)',
    transcriptPlaceholder: 'ಮಾತನಾಡಿದ ಪದಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ, ಅಥವಾ ಟೈಪ್ ಮಾಡಿ…',
    progressLabel: 'ಅಗತ್ಯ ಕ್ಷೇತ್ರಗಳು',
    noVoiceFallback:
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ {lang} ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಪ್ರಶ್ನೆಗಳು ಪರದೆಯ ಮೇಲೆ ಕಾಣಿಸುತ್ತವೆ.',
    couldNotExtractMembers: 'ದಯವಿಟ್ಟು ಕುಟುಂಬದ ಸದಸ್ಯರ ಸಂಖ್ಯೆಯನ್ನು (1 ಅಥವಾ ಹೆಚ್ಚು) ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
  },
  ml: {
    voiceMode: 'വോയ്‌സ് രജിസ്ട്രേഷൻ',
    manualMode: 'മാനുവൽ രജിസ്ട്രേഷൻ',
    initialPrompt:
      'മൈക്ക് അമർത്തി കുടുംബനാഥന്റെ പേര്, ഗ്രാമം, അംഗങ്ങളുടെ എണ്ണം, വിലാസം എന്നിവ പറയുക.',
    ask_headName: 'കുടുംബനാഥന്റെ പേര് എന്താണ്?',
    ask_village: 'ഈ കുടുംബം ഏത് ഗ്രാമത്തിൽ അല്ലെങ്കിൽ പ്രദേശത്താണ്?',
    ask_members: 'ഈ കുടുംബത്തിൽ എത്ര അംഗങ്ങളുണ്ട്?',
    confirmPrompt: 'ആവശ്യമായ എല്ലാ വിവരങ്ങളും തയ്യാറാണ്. ദയവായി പരിശോധിച്ച് സേവ് ചെയ്യുക.',
    readback:
      'കുടുംബ വിവരങ്ങൾ. കുടുംബനാഥൻ: {headName}. ഗ്രാമം: {village}. അംഗങ്ങൾ: {members}.{addressPart}{phonePart} സേവ് ചെയ്യാൻ സ്ഥിരീകരിക്കുക.',
    addressPart: ' വിലാസം: {address}.',
    phonePart: ' ഫോൺ: {phone}.',
    repeatQuestion: 'ചോദ്യം ആവർത്തിക്കുക',
    continueBtn: 'ഉൾപ്പെടുത്തി തുടരുക',
    confirmSave: 'സ്ഥിരീകരിച്ച് സേവ് ചെയ്യുക',
    editDetails: 'വിവരങ്ങൾ തിരുത്തുക',
    transcriptLabel: 'തിരിച്ചറിഞ്ഞ വാക്കുകൾ (തിരുത്താം)',
    transcriptPlaceholder: 'സംസാരിച്ച വാക്കുകൾ ഇവിടെ കാണാം, അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക…',
    progressLabel: 'ആവശ്യമായ വിവരങ്ങൾ',
    noVoiceFallback: 'ഈ ബ്രൗസറിൽ {lang} ശബ്ദം ലഭ്യമല്ല. ചോദ്യങ്ങൾ സ്ക്രീനിൽ കാണാം.',
    couldNotExtractMembers: 'ദയവായി കുടുംബാംഗങ്ങളുടെ എണ്ണം (1 അല്ലെങ്കിൽ കൂടുതൽ) പറയുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
  },
  ta: {
    voiceMode: 'குரல் பதிவு',
    manualMode: 'கைமுறை பதிவு',
    initialPrompt:
      'மைக்கைத் தட்டி குடும்பத் தலைவர் பெயர், கிராமம், உறுப்பினர்கள் எண்ணிக்கை மற்றும் முகவரியைக் கூறவும்.',
    ask_headName: 'குடும்பத் தலைவரின் பெயர் என்ன?',
    ask_village: 'இந்தக் குடும்பம் எந்த கிராமம் அல்லது பகுதியில் உள்ளது?',
    ask_members: 'இந்தக் குடும்பத்தில் எத்தனை உறுப்பினர்கள் உள்ளனர்?',
    confirmPrompt: 'அனைத்து தேவையான விவரங்களும் தயாராக உள்ளன. சரிபார்த்து சேமிக்கவும்.',
    readback:
      'குடும்பச் சுருக்கம். தலைவர்: {headName}. கிராமம்: {village}. உறுப்பினர்கள்: {members}.{addressPart}{phonePart} சேமிக்க உறுதிப்படுத்தவும்.',
    addressPart: ' முகவரி: {address}.',
    phonePart: ' தொலைபேசி: {phone}.',
    repeatQuestion: 'கேள்வியை மீண்டும் கேள்',
    continueBtn: 'சேர்த்து தொடரவும்',
    confirmSave: 'உறுதிப்படுத்தி சேமி',
    editDetails: 'விவரங்களைத் திருத்து',
    transcriptLabel: 'அடையாளம் காணப்பட்ட பேச்சு (திருத்தலாம்)',
    transcriptPlaceholder: 'பேசும் வார்த்தைகள் இங்கே தோன்றும், அல்லது தட்டச்சு செய்யவும்…',
    progressLabel: 'தேவையான விவரங்கள்',
    noVoiceFallback: 'இந்த உலாவியில் {lang} குரல் இல்லை. கேள்விகள் திரையில் காட்டப்படும்.',
    couldNotExtractMembers: 'குடும்ப உறுப்பினர்களின் எண்ணிக்கையை (1 அல்லது அதற்கு மேல்) கூறவும் அல்லது உள்ளிடவும்.',
  },
  te: {
    voiceMode: 'వాయిస్ నమోదు',
    manualMode: 'మాన్యువల్ నమోదు',
    initialPrompt:
      'మైక్ నొక్కి కుటుంబ పెద్ద పేరు, గ్రామం, సభ్యుల సంఖ్య మరియు చిరునామాను చెప్పండి.',
    ask_headName: 'కుటుంబ పెద్ద పేరు ఏమిటి?',
    ask_village: 'ఈ కుటుంబం ఏ గ్రామం లేదా ప్రాంతంలో ఉంది?',
    ask_members: 'ఈ కుటుంబంలో ఎంత మంది సభ్యులు ఉన్నారు?',
    confirmPrompt: 'అవసరమైన వివరాలన్నీ సిద్ధంగా ఉన్నాయి. దయచేసి సరిచూసి సేవ్ చేయండి.',
    readback:
      'కుటుంబ సారాంశం. పెద్ద: {headName}. గ్రామం: {village}. సభ్యులు: {members}.{addressPart}{phonePart} సేవ్ చేయడానికి నిర్ధారించండి.',
    addressPart: ' చిరునామా: {address}.',
    phonePart: ' ఫోన్: {phone}.',
    repeatQuestion: 'ప్రశ్నను మళ్ళీ వినండి',
    continueBtn: 'వర్తింపజేసి కొనసాగండి',
    confirmSave: 'నిర్ధారించి సేవ్ చేయండి',
    editDetails: 'వివరాలను సవరించండి',
    transcriptLabel: 'గుర్తించిన మాటలు (సవరించవచ్చు)',
    transcriptPlaceholder: 'మాట్లాడిన పదాలు ఇక్కడ కనిపిస్తాయి, లేదా టైప్ చేయండి…',
    progressLabel: 'అవసరమైన ఫీల్డ్‌లు',
    noVoiceFallback: 'ఈ బ్రౌజర్‌లో {lang} వాయిస్ లేదు. ప్రశ్నలు స్క్రీన్‌పై కనిపిస్తాయి.',
    couldNotExtractMembers: 'దయచేసి కుటుంబ సభ్యుల సంఖ్యను (1 లేదా అంతకంటే ఎక్కువ) చెప్పండి లేదా టైప్ చేయండి.',
  },
  tcy: {},
}

export function getHouseholdVoiceText(language, key, vars) {
  const dict = HOUSEHOLD_VOICE_UI[language] || HOUSEHOLD_VOICE_UI.en
  let text = dict[key] ?? HOUSEHOLD_VOICE_UI.en[key] ?? key
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      text = text.replaceAll(`{${k}}`, String(v))
    })
  }
  return text
}
