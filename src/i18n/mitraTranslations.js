// Centralized localization for Swasthya Mitra (floating assistant).
// Tulu (tcy) intentionally falls back to English for untranslated strings and never invents Tulu translations.

export const MITRA_UI = {
  en: {
    welcomeTitle: 'Namaskara! I am Swasthya Mitra.',
    welcomeBody:
      'Ask me about using {page}, ASHA incentives, or government healthcare schemes. Do not enter patient personal details or rely on this for medical diagnoses.',
    offlineStatus: 'Offline Knowledge',
    onlineStatus: 'Online AI',
    suggestedTitle: 'Suggested for {page}',
    emptyPrompt: 'Tap a suggestion below or ask your own question.',
    inputPlaceholder: 'Ask Swasthya Mitra ({lang})…',
    sendLabel: 'Send question',
    clearLabel: 'Clear conversation',
    minimizeLabel: 'Minimize Swasthya Mitra',
    closeLabel: 'Close Swasthya Mitra',
    micTapToSpeak: 'Tap mic to speak in {lang}',
    micListening: 'Listening... Speak now',
    micRecording: 'Recording',
    micStopped: 'Recording stopped. Review or edit your message, then tap Send.',
    micUnsupportedBrowser: 'Voice input is unavailable in this browser. Please type below.',
    micUnsupportedInsecure: 'Voice input requires HTTPS or localhost. Please type below.',
    micUnsupportedTulu: 'Tulu voice input is not supported in browsers. Text input is ready.',
    listen: 'Listen',
    stop: 'Stop',
    replay: 'Replay',
    speaking: 'Speaking ({lang})…',
    loadingAudio: 'Preparing audio…',
    noVoiceAvailable:
      'No {lang} voice is installed on this device/browser. Text answers remain available.',
    tuluNotice:
      'Tulu voice input and speech output are not supported in browsers; text answers are shown in English.',
    englishLabel: 'English (verified official reference)',
    schemeSummaryFound:
      'Found {count} verified government scheme(s) for your question: {names}. Please review the official details below and confirm with your PHC or ASHA supervisor.',
    schemeSummaryDoc:
      'For {name}, required documents typically include: {docs} Please confirm local requirements with your PHC or ASHA supervisor.',
    schemeSummaryApply: 'To apply for {name}: {process}',
    schemeSummaryElig:
      'Eligibility for {name}: {eligibility} Final confirmation is made by the concerned government office.',
    unverifiedFallback:
      'I could not verify this information from an official government source. Please contact your nearest government health office or ASHA supervisor for confirmation.',
    offlineNotice: 'You are offline. Showing saved verified government information.',
    cloudUnavailableStatus: 'Cloud AI unavailable',
    speechErrorNotAllowed:
      'Microphone access is blocked. Allow microphone permission in your browser settings or type your question.',
    speechErrorNoSpeech: 'No speech detected. Tap the microphone again or type your question.',
    speechErrorNetwork:
      'Voice recognition requires an active internet connection in this browser. Please type your question.',
    speechErrorAudioCapture: 'No microphone was found on this device. Please type your question.',
    speechErrorUnsupported:
      'Voice recognition for {lang} is not supported in this browser. Please type your question.',
    speechErrorGeneric: 'Voice recognition could not complete. Please type your question.',
    ttsErrorNoVoice: 'No {lang} voice is installed on this device/browser. Text answers remain available.',
    ttsErrorFailed: 'Audio playback failed in this browser. Text answers remain available.',
  },
  kn: {
    welcomeTitle: 'ನಮಸ್ಕಾರ! ನಾನು ಸ್ವಾಸ್ಥ್ಯ ಮಿತ್ರ.',
    welcomeBody:
      '{page} ಬಳಸುವುದು, ಆಶಾ ಪ್ರೋತ್ಸಾಹಧನ ಅಥವಾ ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಯೋಜನೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ. ರೋಗಿಗಳ ವೈಯಕ್ತಿಕ ವಿವರಗಳನ್ನು ನಮೂದಿಸಬೇಡಿ.',
    offlineStatus: 'ಆಫ್‌ಲೈನ್ ಜ್ಞಾನ',
    onlineStatus: 'ಆನ್‌ಲೈನ್ AI',
    suggestedTitle: '{page} ಗಾಗಿ ಸಲಹೆ ಪ್ರಶ್ನೆಗಳು',
    emptyPrompt: 'ಕೆಳಗಿನ ಪ್ರಶ್ನೆಯನ್ನು ಒತ್ತಿ ಅಥವಾ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ.',
    inputPlaceholder: 'ಸ್ವಾಸ್ಥ್ಯ ಮಿತ್ರರನ್ನು ಕೇಳಿ ({lang})…',
    sendLabel: 'ಪ್ರಶ್ನೆ ಕಳುಹಿಸಿ',
    clearLabel: 'ಸಂಭಾಷಣೆ ತೆರವುಗೊಳಿಸಿ',
    minimizeLabel: 'ಕಡಿಮೆ ಮಾಡಿ',
    closeLabel: 'ಮುಚ್ಚಿ',
    micTapToSpeak: '{lang} ನಲ್ಲಿ ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿ',
    micListening: 'ಕೇಳಲಾಗುತ್ತಿದೆ... ಈಗ ಮಾತನಾಡಿ',
    micRecording: 'ರೆಕಾರ್ಡಿಂಗ್',
    micStopped: 'ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ. ಸಂದೇಶವನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ತಿದ್ದುಪಡಿ ಮಾಡಿ ಕಳುಹಿಸಿ.',
    micUnsupportedBrowser: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
    micUnsupportedInsecure: 'ಧ್ವನಿ ಇನ್‌ಪುಟ್‌ಗೆ HTTPS ಅಥವಾ localhost ಅಗತ್ಯವಿದೆ.',
    micUnsupportedTulu: 'ತುಳು ಧ್ವನಿ ಬೆಂಬಲ ಲಭ್ಯವಿಲ್ಲ. ಟೈಪ್ ಮಾಡಿ ಕೇಳಬಹುದು.',
    listen: 'ಕೇಳಿ',
    stop: 'ನಿಲ್ಲಿಸಿ',
    replay: 'ಮತ್ತೆ ಕೇಳಿ',
    speaking: 'ಮಾತನಾಡುತ್ತಿದೆ ({lang})…',
    loadingAudio: 'ಧ್ವನಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…',
    noVoiceAvailable:
      'ಈ ಸಾಧನ/ಬ್ರೌಸರ್‌ನಲ್ಲಿ {lang} ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಪಠ್ಯ ಉತ್ತರಗಳು ಲಭ್ಯವಿವೆ.',
    englishLabel: 'ಇಂಗ್ಲಿಷ್ (ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಮಾಹಿತಿ)',
    schemeSummaryFound:
      'ನಿಮ್ಮ ಪ್ರಶ್ನೆಗೆ ಸಂಬಂಧಿಸಿದ {count} ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಯೋಜನೆ(ಗಳು) ಕಂಡುಬಂದಿವೆ: {names}. ಕೆಳಗಿನ ಅಧಿಕೃತ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ನಿಮ್ಮ PHC ಅಥವಾ ಆಶಾ ಮೇಲ್ವಿಚಾರಕರೊಂದಿಗೆ ದೃಢೀಕರಿಸಿ.',
    schemeSummaryDoc:
      '{name} ಯೋಜನೆಗೆ ಸಾಮಾನ್ಯವಾಗಿ ಬೇಕಾಗುವ ದಾಖಲೆಗಳು: {docs} ದಯವಿಟ್ಟು ನಿಮ್ಮ PHC ಅಥವಾ ಆಶಾ ಮೇಲ್ವಿಚಾರಕರೊಂದಿಗೆ ದೃಢೀಕರಿಸಿ.',
    schemeSummaryApply: '{name} ಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನ: {process}',
    schemeSummaryElig:
      '{name} ಅರ್ಹತೆ: {eligibility} ಅಂತಿಮ ಅರ್ಹತೆಯನ್ನು ಸಂಬಂಧಪಟ್ಟ ಸರ್ಕಾರಿ ಕಚೇರಿ ದೃಢೀಕರಿಸುತ್ತದೆ.',
    unverifiedFallback:
      'ಈ ಮಾಹಿತಿಯನ್ನು ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಮೂಲದಿಂದ ದೃಢೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹತ್ತಿರದ ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕೇಂದ್ರ (PHC) ಅಥವಾ ಆಶಾ ಮೇಲ್ವಿಚಾರಕರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    offlineNotice: 'ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಉಳಿಸಿದ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಮಾಹಿತಿಯನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
    cloudUnavailableStatus: 'ಕ್ಲೌಡ್ AI ಲಭ್ಯವಿಲ್ಲ',
    speechErrorNotAllowed:
      'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ.',
    speechErrorNoSpeech: 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    speechErrorNetwork:
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಗೆ ಇಂಟರ್ನೆಟ್ ಅಗತ್ಯವಿದೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ.',
    speechErrorAudioCapture: 'ಈ ಸಾಧನದಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
    speechErrorUnsupported:
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ {lang} ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
    speechErrorGeneric: 'ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಪೂರ್ಣಗೊಳ್ಳಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
    ttsErrorNoVoice: 'ಈ ಸಾಧನದಲ್ಲಿ {lang} ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಪಠ್ಯ ಉತ್ತರಗಳು ಲಭ್ಯವಿವೆ.',
    ttsErrorFailed: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಪಠ್ಯ ಉತ್ತರಗಳು ಲಭ್ಯವಿವೆ.',
  },
  ml: {
    welcomeTitle: 'നമസ്കാരം! ഞാൻ സ്വാസ്ഥ്യ മിത്ര.',
    welcomeBody:
      '{page} ഉപയോഗിക്കുന്നത്, ആശാ ഇൻസെന്റീവുകൾ, സർക്കാർ ആരോഗ്യ പദ്ധതികൾ എന്നിവയെക്കുറിച്ച് ചോദിക്കാം. രോഗികളുടെ സ്വകാര്യ വിവരങ്ങൾ നൽകരുത്.',
    offlineStatus: 'ഓഫ്‌ലൈൻ വിവരങ്ങൾ',
    onlineStatus: 'ഓൺലൈൻ AI',
    suggestedTitle: '{page} - നിർദ്ദേശിച്ച ചോദ്യങ്ങൾ',
    emptyPrompt: 'താഴെയുള്ള ഒരു ചോദ്യം തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
    inputPlaceholder: 'സ്വാസ്ഥ്യ മിത്രയോട് ചോദിക്കുക ({lang})…',
    sendLabel: 'ചോദ്യം അയയ്ക്കുക',
    clearLabel: 'സംഭാഷണം മായ്ക്കുക',
    minimizeLabel: 'ചെറുതാക്കുക',
    closeLabel: 'അടയ്ക്കുക',
    micTapToSpeak: '{lang} ഭാഷയിൽ സംസാരിക്കാൻ മൈക്ക് അമർത്തുക',
    micListening: 'കേൾക്കുന്നു... ഇപ്പോൾ സംസാരിക്കുക',
    micRecording: 'റെക്കോർഡിംഗ്',
    micStopped: 'റെക്കോർഡിംഗ് നിർത്തി. സന്ദേശം പരിശോധിച്ച് അയയ്ക്കുക.',
    micUnsupportedBrowser: 'ഈ ബ്രൗസറിൽ വോയ്സ് ഇൻപുട്ട് ലഭ്യമല്ല. ദയവായി ടൈപ്പ് ചെയ്യുക.',
    micUnsupportedInsecure: 'വോയ്സ് ഇൻപുട്ടിന് HTTPS അല്ലെങ്കിൽ localhost ആവശ്യമാണ്.',
    listen: 'കേൾക്കുക',
    stop: 'നിർത്തുക',
    replay: 'വീണ്ടും കേൾക്കുക',
    speaking: 'സംസാരിക്കുന്നു ({lang})…',
    loadingAudio: 'ഓഡിയോ തയ്യാറാക്കുന്നു…',
    noVoiceAvailable:
      'ഈ ഉപകരണത്തിൽ/ബ്രൗസറിൽ {lang} ശബ്ദം ലഭ്യമല്ല. ടെക്സ്റ്റ് ഉത്തരങ്ങൾ വായിക്കാം.',
    englishLabel: 'ഇംഗ്ലീഷ് (ഔദ്യോഗിക വിവരങ്ങൾ)',
    schemeSummaryFound:
      'നിങ്ങളുടെ ചോദ്യവുമായി ബന്ധപ്പെട്ട {count} ഔദ്യോഗിക സർക്കാർ പദ്ധതി(കൾ) കണ്ടെത്തി: {names}. ചുവടെയുള്ള വിശദാംശങ്ങൾ പരിശോധിച്ച് PHC അല്ലെങ്കിൽ ആശാ സൂപ്പർവൈസറുമായി ഉറപ്പുവരുത്തുക.',
    schemeSummaryDoc:
      '{name} പദ്ധതിക്ക് ആവശ്യമായ രേഖകൾ: {docs} കൃത്യമായ വിവരങ്ങൾക്ക് PHC-യുമായി ബന്ധപ്പെടുക.',
    schemeSummaryApply: '{name} അപേക്ഷാ നടപടി: {process}',
    schemeSummaryElig:
      '{name} യോഗ്യത: {eligibility} അന്തിമ യോഗ്യത ബന്ധപ്പെട്ട സർക്കാർ ഓഫീസ് തീരുമാനിക്കും.',
    unverifiedFallback:
      'ഔദ്യോഗിക സർക്കാർ സ്രോതസ്സിൽ നിന്ന് ഈ വിവരം സ്ഥിരീകരിക്കാൻ കഴിഞ്ഞില്ല. ദയവായി അടുത്തുള്ള സർക്കാർ ആരോഗ്യ കേന്ദ്രവുമായോ ആശാ സൂപ്പർവൈസറുമായോ ബന്ധപ്പെടുക.',
    offlineNotice: 'നിങ്ങൾ ഓഫ്‌ലൈനിലാണ്. സംരക്ഷിച്ച ഔദ്യോഗിക വിവരങ്ങൾ കാണിക്കുന്നു.',
    cloudUnavailableStatus: 'ക്ലൗഡ് AI ലഭ്യമല്ല',
    speechErrorNotAllowed:
      'മൈക്രോഫോൺ അനുമതി ലഭിച്ചില്ല. ബ്രൗസർ ക്രമീകരണങ്ങളിൽ അനുമതി നൽകുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
    speechErrorNoSpeech: 'ശബ്ദം കേട്ടില്ല. വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
    speechErrorNetwork:
      'ഈ ബ്രൗസറിൽ വോയ്‌സ് ഇൻപുട്ടിന് ഇന്റർനെറ്റ് ആവശ്യമാണ്. ദയവായി ടൈപ്പ് ചെയ്യുക.',
    speechErrorAudioCapture: 'മൈക്രോഫോൺ കണ്ടെത്താനായില്ല. ദയവായി ടൈപ്പ് ചെയ്യുക.',
    speechErrorUnsupported: 'ഈ ബ്രൗസറിൽ {lang} വോയ്‌സ് ഇൻപുട്ട് ലഭ്യമല്ല. ദയവായി ടൈപ്പ് ചെയ്യുക.',
    speechErrorGeneric: 'വോയ്‌സ് ഇൻപുട്ട് പൂർത്തിയാക്കാൻ കഴിഞ്ഞില്ല. ദയവായി ടൈപ്പ് ചെയ്യുക.',
    ttsErrorNoVoice: 'ഈ ഉപകരണത്തിൽ {lang} ശബ്ദം ലഭ്യമല്ല. ടെക്സ്റ്റ് ഉത്തരങ്ങൾ വായിക്കാം.',
    ttsErrorFailed: 'ഓഡിയോ പ്ലേ ചെയ്യാൻ കഴിഞ്ഞില്ല. ടെക്സ്റ്റ് ഉത്തരങ്ങൾ വായിക്കാം.',
  },
  ta: {
    welcomeTitle: 'நமஸ்காரம்! நான் ஸ்வாஸ்த்ய மித்ரா.',
    welcomeBody:
      '{page} பயன்பாடு, ஆஷா ஊக்கத்தொகை அல்லது அரசு சுகாதாரத் திட்டங்கள் பற்றி கேளுங்கள். நோயாளிகளின் தனிப்பட்ட விவரங்களை உள்ளிட வேண்டாம்.',
    offlineStatus: 'ஆஃப்லைன் தகவல்',
    onlineStatus: 'ஆன்லைன் AI',
    suggestedTitle: '{page} - பரிந்துரைக்கப்பட்ட கேள்விகள்',
    emptyPrompt: 'கீழே உள்ள கேள்வியைத் தட்டவும் அல்லது தட்டச்சு செய்யவும்.',
    inputPlaceholder: 'ஸ்வாஸ்த்ய மித்ராவிடம் கேளுங்கள் ({lang})…',
    sendLabel: 'கேள்வி அனுப்பு',
    clearLabel: 'உரையாடலை அழி',
    minimizeLabel: 'சுருக்கு',
    closeLabel: 'மூடு',
    micTapToSpeak: '{lang} மொழியில் பேச மைக்கைத் தட்டவும்',
    micListening: 'கேட்கிறது... இப்போது பேசுங்கள்',
    micRecording: 'பதிவு செய்கிறது',
    micStopped: 'பதிவு நிறுத்தப்பட்டது. செய்தியைச் சரிபார்த்து அனுப்பவும்.',
    micUnsupportedBrowser: 'இந்த உலாவியில் குரல் உள்ளீடு இல்லை. தட்டச்சு செய்யவும்.',
    micUnsupportedInsecure: 'குரல் உள்ளீட்டிற்கு HTTPS அல்லது localhost தேவை.',
    listen: 'கேள்',
    stop: 'நிறுத்து',
    replay: 'மீண்டும் கேள்',
    speaking: 'பேசுகிறது ({lang})…',
    loadingAudio: 'ஒலி தயாராகிறது…',
    noVoiceAvailable:
      'இந்தச் சாதனத்தில்/உலாவியில் {lang} குரல் இல்லை. எழுத்து பதில்கள் உள்ளன.',
    englishLabel: 'ஆங்கிலம் (அதிகாரப்பூர்வ தகவல்)',
    schemeSummaryFound:
      'உங்கள் கேள்விக்கு பொருந்தும் {count} அதிகாரப்பூர்வ அரசு திட்டம்(கள்) கண்டறியப்பட்டன: {names}. கீழே உள்ள விவரங்களைப் பார்த்து PHC அல்லது ஆஷா மேற்பார்வையாளரிடம் உறுதிப்படுத்தவும்.',
    schemeSummaryDoc:
      '{name} திட்டத்திற்கு தேவையான ஆவணங்கள்: {docs} உள்ளூர் விவரங்களுக்கு PHC உடன் சரிபார்க்கவும்.',
    schemeSummaryApply: '{name} விண்ணப்பிக்கும் முறை: {process}',
    schemeSummaryElig:
      '{name} தகுதி: {eligibility} இறுதித் தகுதியை சம்பந்தப்பட்ட அரசு அலுவலகம் உறுதி செய்யும்.',
    unverifiedFallback:
      'அதிகாரப்பூர்வ அரசு ஆதாரத்திலிருந்து இந்தத் தகவலை உறுதிப்படுத்த முடியவில்லை. தயவுசெய்து அருகிலுள்ள அரசு சுகாதார நிலையம் அல்லது ஆஷா மேற்பார்வையாளரைத் தொடர்பு கொள்ளவும்.',
    offlineNotice: 'நீங்கள் ஆஃப்லைனில் உள்ளீர்கள். சேமிக்கப்பட்ட அரசு தகவல்கள் காட்டப்படுகின்றன.',
    cloudUnavailableStatus: 'கிளவுட் AI இல்லை',
    speechErrorNotAllowed:
      'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் அனுமதி அளிக்கவும் அல்லது தட்டச்சு செய்யவும்.',
    speechErrorNoSpeech: 'குரல் கேட்கவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது தட்டச்சு செய்யவும்.',
    speechErrorNetwork:
      'இந்த உலாவியில் குரல் உள்ளீட்டிற்கு இணையம் தேவை. தயவுசெய்து தட்டச்சு செய்யவும்.',
    speechErrorAudioCapture: 'மைக்ரோஃபோன் கிடைக்கவில்லை. தயவுசெய்து தட்டச்சு செய்யவும்.',
    speechErrorUnsupported: 'இந்த உலாவியில் {lang} குரல் உள்ளீடு இல்லை. தயவுசெய்து தட்டச்சு செய்யவும்.',
    speechErrorGeneric: 'குரல் உள்ளீடு முடியவில்லை. தயவுசெய்து தட்டச்சு செய்யவும்.',
    ttsErrorNoVoice: 'இந்தச் சாதனத்தில் {lang} குரல் இல்லை. எழுத்து பதில்கள் உள்ளன.',
    ttsErrorFailed: 'ஒலி இயக்க முடியவில்லை. எழுத்து பதில்கள் உள்ளன.',
  },
  te: {
    welcomeTitle: 'నమస్కారం! నేను స్వాస్థ్య మిత్ర.',
    welcomeBody:
      '{page} ఉపయోగించడం, ఆశా ప్రోత్సాహకాలు లేదా ప్రభుత్వ ఆరోగ్య పథకాల గురించి అడగండి. రోగుల వ్యక్తిగత వివరాలు నమోదు చేయవద్దు.',
    offlineStatus: 'ఆఫ్‌లైన్ సమాచారం',
    onlineStatus: 'ఆన్‌లైన్ AI',
    suggestedTitle: '{page} కోసం సూచించిన ప్రశ్నలు',
    emptyPrompt: 'క్రింది ప్రశ్నను నొక్కండి లేదా మీ ప్రశ్నను టైప్ చేయండి.',
    inputPlaceholder: 'స్వాస్థ్య మిత్రను అడగండి ({lang})…',
    sendLabel: 'ప్రశ్న పంపండి',
    clearLabel: 'సంభాషణను క్లియర్ చేయండి',
    minimizeLabel: 'చిన్నదిగా చేయండి',
    closeLabel: 'మూసివేయండి',
    micTapToSpeak: '{lang} లో మాట్లాడటానికి మైక్ నొక్కండి',
    micListening: 'వింటోంది... ఇప్పుడు మాట్లాడండి',
    micRecording: 'రికార్డింగ్',
    micStopped: 'రికార్డింగ్ ఆపబడింది. సందేశాన్ని సరిచూసి పంపండి.',
    micUnsupportedBrowser: 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ అందుబాటులో లేదు. దయచేసి టైప్ చేయండి.',
    micUnsupportedInsecure: 'వాయిస్ ఇన్‌పుట్‌కు HTTPS లేదా localhost అవసరం.',
    listen: 'వినండి',
    stop: 'ఆపండి',
    replay: 'మళ్ళీ వినండి',
    speaking: 'మాట్లాడుతోంది ({lang})…',
    loadingAudio: 'ఆడియో సిద్ధమవుతోంది…',
    noVoiceAvailable:
      'ఈ పరికరం/బ్రౌజర్‌లో {lang} వాయిస్ లేదు. టెక్స్ట్ సమాధానాలు అందుబాటులో ఉన్నాయి.',
    englishLabel: 'ఇంగ్లీష్ (అధికారిక సమాచారం)',
    schemeSummaryFound:
      'మీ ప్రశ్నకు సరిపోయే {count} అధికారిక ప్రభుత్వ పథకం(లు) కనుగొనబడ్డాయి: {names}. క్రింది వివరాలను పరిశీలించి మీ PHC లేదా ఆశా సూపర్‌వైజర్‌తో నిర్ధారించండి.',
    schemeSummaryDoc:
      '{name} పథకానికి అవసరమైన పత్రాలు: {docs} దయచేసి మీ PHC వద్ద నిర్ధారించండి.',
    schemeSummaryApply: '{name} దరఖాస్తు విధానం: {process}',
    schemeSummaryElig:
      '{name} అర్హత: {eligibility} తుది అర్హతను సంబంధిత ప్రభుత్వ కార్యాలయం నిర్ధారిస్తుంది.',
    unverifiedFallback:
      'అధికారిక ప్రభుత్వ మూలం నుండి ఈ సమాచారాన్ని నిర్ధారించలేకపోయాము. దయచేసి సమీపంలోని ప్రభుత్వ ఆరోగ్య కేంద్రం లేదా ఆశా సూపర్‌వైజర్‌ను సంప్రదించండి.',
    offlineNotice: 'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు. సేవ్ చేసిన ప్రభుత్వ సమాచారాన్ని చూపుతోంది.',
    cloudUnavailableStatus: 'క్లౌడ్ AI అందుబాటులో లేదు',
    speechErrorNotAllowed:
      'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్‌లలో అనుమతి ఇవ్వండి లేదా టైప్ చేయండి.',
    speechErrorNoSpeech: 'మాట వినిపించలేదు. మళ్ళీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
    speechErrorNetwork:
      'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్‌కు ఇంటర్నెట్ అవసరం. దయచేసి టైప్ చేయండి.',
    speechErrorAudioCapture: 'మైక్రోఫోన్ కనుగొనబడలేదు. దయచేసి టైప్ చేయండి.',
    speechErrorUnsupported: 'ఈ బ్రౌజర్‌లో {lang} వాయిస్ ఇన్‌పుట్ లేదు. దయచేసి టైప్ చేయండి.',
    speechErrorGeneric: 'వాయిస్ ఇన్‌పుట్ పూర్తికాలేదు. దయచేసి టైప్ చేయండి.',
    ttsErrorNoVoice: 'ఈ పరికరంలో {lang} వాయిస్ లేదు. టెక్స్ట్ సమాధానాలు అందుబాటులో ఉన్నాయి.',
    ttsErrorFailed: 'ఆడియో ప్లే కాలేదు. టెక్స్ట్ సమాధానాలు అందుబాటులో ఉన్నాయి.',
  },
  tcy: {},
}

export const PAGE_LABELS = {
  '/dashboard': {
    en: 'Dashboard',
    kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    ml: 'ഡാഷ്ബോർഡ്',
    ta: 'டாஷ்போர்டு',
    te: 'డ్యాష్‌బోర్డ్',
  },
  '/households': {
    en: 'Households',
    kn: 'ಕುಟುಂಬಗಳು',
    ml: 'കുടുംബങ്ങൾ',
    ta: 'குடும்பங்கள்',
    te: 'కుటుంబాలు',
  },
  '/patients': {
    en: 'Patients',
    kn: 'ರೋಗಿಗಳು',
    ml: 'രോഗികൾ',
    ta: 'நோயாளிகள்',
    te: 'రోగులు',
  },
  '/visits': {
    en: 'Visit Management',
    kn: 'ಭೇಟಿ ನಿರ್ವಹಣೆ',
    ml: 'സന്ദർശന മാനേജ്മെന്റ്',
    ta: 'வருகை மேலாண்மை',
    te: 'సందర్శన నిర్వహణ',
  },
  '/follow-ups': {
    en: 'Follow-ups',
    kn: 'ಫಾಲೋ-ಅಪ್‌ಗಳು',
    ml: 'ഫോളോ-അപ്പുകൾ',
    ta: 'தொடர் கண்காணிப்பு',
    te: 'ఫాలో-అప్‌లు',
  },
  '/swasthya-ai': {
    en: 'Swasthya AI',
    kn: 'ಸ್ವಾಸ್ಥ್ಯ AI',
    ml: 'സ്വാസ്ഥ്യ AI',
    ta: 'ஸ்வாஸ்த்ய AI',
    te: 'స్వాస్థ్య AI',
  },
  '/settings': {
    en: 'Settings',
    kn: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    ml: 'ക്രമീകരണങ്ങൾ',
    ta: 'அமைப்புகள்',
    te: 'సెట్టింగ్‌లు',
  },
}

export const LOCALIZED_SUGGESTIONS = {
  '/dashboard': {
    en: [
      'Explain dashboard statistics.',
      'How do I understand follow-up reminders?',
      'What benefits are available for ASHA workers?',
    ],
    kn: [
      'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಅಂಕಿಅಂಶಗಳನ್ನು ವಿವರಿಸಿ.',
      'ಫಾಲೋ-ಅಪ್ ಜ್ಞಾಪನೆಗಳನ್ನು ಹೇಗೆ ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವುದು?',
      'ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರಿಗೆ ಯಾವ ಸೌಲಭ್ಯಗಳು ಲಭ್ಯವಿವೆ?',
    ],
    ml: [
      'ഡാഷ്ബോർഡ് കണക്കുകൾ വിശദീകരിക്കുക.',
      'ഫോളോ-അപ്പ് ഓർമ്മപ്പെടുത്തലുകൾ എങ്ങനെ മനസ്സിലാക്കാം?',
      'ആശാ പ്രവർത്തകർക്ക് ലഭ്യമായ ആനുകൂല്യങ്ങൾ എന്തൊക്കെയാണ്?',
    ],
    ta: [
      'டாஷ்போர்டு புள்ளிவிவரங்களை விளக்கவும்.',
      'தொடர் கண்காணிப்பு நினைவூட்டல்களை எவ்வாறு புரிந்துகொள்வது?',
      'ஆஷா பணியாளர்களுக்கு என்ன நன்மைகள் உள்ளன?',
    ],
    te: [
      'డ్యాష్‌బోర్డ్ గణాంకాలను వివరించండి.',
      'ఫాలో-అప్ రిమైండర్‌లను ఎలా అర్థం చేసుకోవాలి?',
      'ఆశా కార్యకర్తలకు అందుబాటులో ఉన్న ప్రయోజనాలు ఏమిటి?',
    ],
  },
  '/households': {
    en: [
      'How do I register a household?',
      'How do I register a patient?',
      'What benefits are available for ASHA workers?',
    ],
    kn: [
      'ಕುಟುಂಬವನ್ನು ಹೇಗೆ ನೋಂದಾಯಿಸುವುದು?',
      'ರೋಗಿಯನ್ನು ಹೇಗೆ ನೋಂದಾಯಿಸುವುದು?',
      'ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರಿಗೆ ಯಾವ ಸೌಲಭ್ಯಗಳು ಲಭ್ಯವಿವೆ?',
    ],
    ml: [
      'ഒരു കുടുംബം എങ്ങനെ രജിസ്റ്റർ ചെയ്യാം?',
      'ഒരു രോഗിയെ എങ്ങനെ രജിസ്റ്റർ ചെയ്യാം?',
      'ആശാ പ്രവർത്തകർക്ക് ലഭ്യമായ ആനുകൂല്യങ്ങൾ എന്തൊക്കെയാണ്?',
    ],
    ta: [
      'குடும்பத்தை எவ்வாறு பதிவு செய்வது?',
      'நோயாளியை எவ்வாறு பதிவு செய்வது?',
      'ஆஷா பணியாளர்களுக்கு என்ன நன்மைகள் உள்ளன?',
    ],
    te: [
      'కుటుంబాన్ని ఎలా నమోదు చేయాలి?',
      'రోగిని ఎలా నమోదు చేయాలి?',
      'ఆశా కార్యకర్తలకు అందుబాటులో ఉన్న ప్రయోజనాలు ఏమిటి?',
    ],
  },
  '/patients': {
    en: [
      'How do I register a patient?',
      'What government schemes support pregnant women?',
      'What facilities are available for newborn babies?',
    ],
    kn: [
      'ರೋಗಿಯನ್ನು ಹೇಗೆ ನೋಂದಾಯಿಸುವುದು?',
      'ಗರ್ಭಿಣಿಯರಿಗೆ ಬೆಂಬಲ ನೀಡುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಯಾವುವು?',
      'ನವಜಾತ ಶಿಶುಗಳಿಗೆ ಯಾವ ಸೌಲಭ್ಯಗಳು ಲಭ್ಯವಿವೆ?',
    ],
    ml: [
      'ഒരു രോഗിയെ എങ്ങനെ രജിസ്റ്റർ ചെയ്യാം?',
      'ഗർഭിണികൾക്കുള്ള സർക്കാർ പദ്ധതികൾ എന്തൊക്കെയാണ്?',
      'നവജാത ശിശുക്കൾക്ക് ലഭ്യമായ സൗകര്യങ്ങൾ എന്തൊക്കെയാണ്?',
    ],
    ta: [
      'நோயாளியை எவ்வாறு பதிவு செய்வது?',
      'கர்ப்பிணிப் பெண்களுக்கான அரசுத் திட்டங்கள் என்ன?',
      'பிறந்த குழந்தைகளுக்கு என்ன வசதிகள் உள்ளன?',
    ],
    te: [
      'రోగిని ఎలా నమోదు చేయాలి?',
      'గర్భిణీ స్త్రీలకు మద్దతు ఇచ్చే ప్రభుత్వ పథకాలు ఏమిటి?',
      'నవజాత శిశువులకు అందుబాటులో ఉన్న సౌకర్యాలు ఏమిటి?',
    ],
  },
  '/visits': {
    en: [
      'How do I record a household visit?',
      'How do I use Swasthya AI for visit notes?',
      'What government schemes support pregnant women?',
    ],
    kn: [
      'ಮನೆ ಭೇಟಿಯನ್ನು ಹೇಗೆ ದಾಖಲಿಸುವುದು?',
      'ಭೇಟಿ ಟಿಪ್ಪಣಿಗಳಿಗೆ ಸ್ವಾಸ್ಥ್ಯ AI ಅನ್ನು ಹೇಗೆ ಬಳಸುವುದು?',
      'ಗರ್ಭಿಣಿಯರಿಗೆ ಬೆಂಬಲ ನೀಡುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಯಾವುವು?',
    ],
    ml: [
      'ഒരു വീട് സന്ദർശനം എങ്ങനെ രേഖപ്പെടുത്താം?',
      'സന്ദർശന കുറിപ്പുകൾക്കായി സ്വാസ്ഥ്യ AI എങ്ങനെ ഉപയോഗിക്കാം?',
      'ഗർഭിണികൾക്കുള്ള സർക്കാർ പദ്ധതികൾ എന്തൊക്കെയാണ്?',
    ],
    ta: [
      'வீட்டு வருகையை எவ்வாறு பதிவு செய்வது?',
      'வருகை குறிப்புகளுக்கு ஸ்வாஸ்த்ய AI ஐ எவ்வாறு பயன்படுத்துவது?',
      'கர்ப்பிணிப் பெண்களுக்கான அரசுத் திட்டங்கள் என்ன?',
    ],
    te: [
      'ఇంటి సందర్శనను ఎలా నమోదు చేయాలి?',
      'సందర్శన గమనికల కోసం స్వాస్థ్య AI ను ఎలా ఉపయోగించాలి?',
      'గర్భిణీ స్త్రీలకు మద్దతు ఇచ్చే ప్రభుత్వ పథకాలు ఏమిటి?',
    ],
  },
  '/follow-ups': {
    en: [
      'How do I manage overdue follow-ups?',
      'How do I schedule a follow-up?',
      'What facilities are available for newborn babies?',
    ],
    kn: [
      'ವಿಳಂಬಿತ ಫಾಲೋ-ಅಪ್‌ಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸುವುದು?',
      'ಫಾಲೋ-ಅಪ್ ಅನ್ನು ಹೇಗೆ ನಿಗದಿಪಡಿಸುವುದು?',
      'ನವಜಾತ ಶಿಶುಗಳಿಗೆ ಯಾವ ಸೌಲಭ್ಯಗಳು ಲಭ್ಯವಿವೆ?',
    ],
    ml: [
      'തീയതി കഴിഞ്ഞ ഫോളോ-അപ്പുകൾ എങ്ങനെ കൈകാര്യം ചെയ്യാം?',
      'ഒരു ഫോളോ-അപ്പ് എങ്ങനെ ഷെഡ്യൂൾ ചെയ്യാം?',
      'നവജാത ശിശുക്കൾക്ക് ലഭ്യമായ സൗകര്യങ്ങൾ എന്തൊക്കെയാണ്?',
    ],
    ta: [
      'காலாவதியான தொடர் கண்காணிப்புகளை எவ்வாறு நிர்வகிப்பது?',
      'தொடர் கண்காணிப்பை எவ்வாறு திட்டமிடுவது?',
      'பிறந்த குழந்தைகளுக்கு என்ன வசதிகள் உள்ளன?',
    ],
    te: [
      'గడువు దాటిన ఫాలో-అప్‌లను ఎలా నిర్వహించాలి?',
      'ఫాలో-అప్‌ను ఎలా షెడ్యూల్ చేయాలి?',
      'నవజాత శిశువులకు అందుబాటులో ఉన్న సౌకర్యాలు ఏమిటి?',
    ],
  },
  '/swasthya-ai': {
    en: [
      'What benefits are available for ASHA workers?',
      'What government schemes support pregnant women?',
      'How does Ayushman Bharat PM-JAY work?',
    ],
    kn: [
      'ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರಿಗೆ ಯಾವ ಸೌಲಭ್ಯಗಳು ಲಭ್ಯವಿವೆ?',
      'ಗರ್ಭಿಣಿಯರಿಗೆ ಬೆಂಬಲ ನೀಡುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಯಾವುವು?',
      'Ayushman Bharat PM-JAY ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?',
    ],
    ml: [
      'ആശാ പ്രവർത്തകർക്ക് ലഭ്യമായ ആനുകൂല്യങ്ങൾ എന്തൊക്കെയാണ്?',
      'ഗർഭിണികൾക്കുള്ള സർക്കാർ പദ്ധതികൾ എന്തൊക്കെയാണ്?',
      'Ayushman Bharat PM-JAY എങ്ങനെയാണ് പ്രവർത്തിക്കുന്നത്?',
    ],
    ta: [
      'ஆஷா பணியாளர்களுக்கு என்ன நன்மைகள் உள்ளன?',
      'கர்ப்பிணிப் பெண்களுக்கான அரசுத் திட்டங்கள் என்ன?',
      'Ayushman Bharat PM-JAY எவ்வாறு செயல்படுகிறது?',
    ],
    te: [
      'ఆశా కార్యకర్తలకు అందుబాటులో ఉన్న ప్రయోజనాలు ఏమిటి?',
      'గర్భిణీ స్త్రీలకు మద్దతు ఇచ్చే ప్రభుత్వ పథకాలు ఏమిటి?',
      'Ayushman Bharat PM-JAY ఎలా పనిచేస్తుంది?',
    ],
  },
}

export function getMitraText(language, key, vars) {
  const dict = MITRA_UI[language] || MITRA_UI.en
  let text = dict[key] ?? MITRA_UI.en[key] ?? key
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      text = text.replaceAll(`{${k}}`, String(v))
    })
  }
  return text
}

export function getLocalizedPageLabel(pathname, language) {
  const entry = PAGE_LABELS[pathname]
  if (!entry) return 'Swasthya Connect'
  return entry[language] || entry.en
}

export function getLocalizedSuggestions(pathname, language) {
  const page = LOCALIZED_SUGGESTIONS[pathname] || LOCALIZED_SUGGESTIONS['/dashboard']
  return page[language] || page.en
}
