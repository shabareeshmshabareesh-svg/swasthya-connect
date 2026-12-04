import { useCallback, useMemo, useState } from 'react'
import {
  Mic,
  MicOff,
  Send,
  Trash2,
  Globe,
  WifiOff,
  ShieldAlert,
  Loader2,
  Volume2,
  Square,
  BookOpen,
} from 'lucide-react'
import { LANGUAGES } from '../i18n/regions.js'
import { SUGGESTED_QUESTIONS } from '../data/governmentKnowledgeBase.js'
import { getVerifiedKnowledgeBase } from '../services/governmentKnowledgeService.js'
import { askGovernmentAssistant } from '../services/governmentBenefitsService.js'
import { useOnline } from './ConnectionStatus.jsx'
import { useSpeechInput } from '../hooks/useSpeechInput.js'
import { useTextToSpeech } from '../hooks/useTextToSpeech.js'
import LanguagePreferenceDialog from './LanguagePreferenceDialog.jsx'
import SchemeInformationCard from './SchemeInformationCard.jsx'

const SAHAYAK_LANG_KEY = 'sc_sahayak_lang'

function readSavedSahayakLang() {
  try {
    return localStorage.getItem(SAHAYAK_LANG_KEY) || ''
  } catch {
    return ''
  }
}

export default function GovernmentBenefitsChat() {
  const online = useOnline()
  const [language, setLanguage] = useState(readSavedSahayakLang)
  const [changingLanguage, setChangingLanguage] = useState(false)
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showSavedBrowse, setShowSavedBrowse] = useState(false)
  const [browseCategory, setBrowseCategory] = useState('all')

  const tts = useTextToSpeech(language || 'en')

  const handleTranscript = useCallback((transcript) => {
    setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript))
  }, [])

  const speech = useSpeechInput({
    language: language || 'en',
    onTranscript: handleTranscript,
  })

  const saveLanguage = (code) => {
    setLanguage(code)
    setChangingLanguage(false)
    try {
      localStorage.setItem(SAHAYAK_LANG_KEY, code)
    } catch {
      // Ignore storage errors.
    }
  }

  const allSchemes = useMemo(() => getVerifiedKnowledgeBase(), [])
  const browsedSchemes = useMemo(
    () => (browseCategory === 'all' ? allSchemes : allSchemes.filter((s) => s.category === browseCategory)),
    [allSchemes, browseCategory]
  )

  const lastSchemes = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant' && messages[i].schemes?.length) {
        return messages[i].schemes
      }
    }
    return []
  }, [messages])

  const submitQuestion = async (textOverride) => {
    const q = (typeof textOverride === 'string' ? textOverride : question).trim()
    if (!q || loading) return
    setError('')
    setLoading(true)
    if (speech.listening) speech.stop()

    const userMsg = { id: crypto.randomUUID(), role: 'user', text: q }
    setMessages((prev) => [...prev, userMsg])
    if (typeof textOverride !== 'string') setQuestion('')

    try {
      const result = await askGovernmentAssistant({
        question: q,
        language: language || 'en',
        history: messages,
        lastSchemes,
      })
      const assistantMsg = {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: result.answer,
        notice: result.notice,
        verifyWith: result.verifyWith,
        schemes: result.schemes || [],
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (err) {
      setError(err?.message || 'Could not process your question.')
    } finally {
      setLoading(false)
    }
  }

  const handleFormSubmit = (e) => {
    e.preventDefault()
    submitQuestion()
  }

  // First-time language selection screen
  if (!language || changingLanguage) {
    return (
      <LanguagePreferenceDialog
        initialLanguage={language || 'kn'}
        onSelect={saveLanguage}
        onCancel={language ? () => setChangingLanguage(false) : undefined}
      />
    )
  }

  const activeLang = LANGUAGES[language] || LANGUAGES.en
  const suggestedList = SUGGESTED_QUESTIONS[language] || SUGGESTED_QUESTIONS.en

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Swasthya Sahayak</h2>
          <p className="text-sm text-slate-500">Your Government Benefits Assistant</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setChangingLanguage(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Globe size={14} className="text-accent-600" aria-hidden />
            <span>{activeLang.nativeName}</span>
            <span className="text-brand-700 underline">Change</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSavedBrowse((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BookOpen size={14} className="text-brand-700" aria-hidden />
            <span>{showSavedBrowse ? 'Hide Saved Guide' : 'Browse Saved Guide'}</span>
          </button>
        </div>
      </div>

      {/* Offline status banner */}
      {!online && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <WifiOff size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            You are offline. You can still browse saved government information, but live AI answers and updates are unavailable.
          </p>
        </div>
      )}

      {/* Safety reminder */}
      <div className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs text-brand-900">
        <ShieldAlert size={18} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
        <p>
          <strong>Information support only:</strong> Do not share Aadhaar, bank account numbers, passwords, or patient-identifiable data here. Final eligibility and incentive approvals are confirmed by your PHC, ANM, or Block Health Officer.
        </p>
      </div>

      {/* Prominent Voice + Text Interaction Card */}
      <section className="card space-y-5 p-6">
        <div className="flex flex-col items-center text-center">
          <button
            type="button"
            onClick={speech.supported ? speech.toggle : undefined}
            disabled={!speech.supported}
            aria-label={speech.listening ? 'Stop voice recording' : 'Start voice question'}
            className={`grid h-20 w-20 place-items-center rounded-full shadow-md transition focus-visible:outline-2 focus-visible:outline-offset-4 ${
              !speech.supported
                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                : speech.listening
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-brand-700 text-white hover:bg-brand-800'
            }`}
          >
            {speech.listening ? <MicOff size={32} aria-hidden /> : <Mic size={32} aria-hidden />}
          </button>

          <p className="mt-3 text-sm font-semibold text-slate-800">
            {speech.listening
              ? 'Listening… tap to stop'
              : speech.supported
                ? `Tap microphone to ask in ${activeLang.name}`
                : language === 'tcy'
                  ? 'Voice recognition is not supported for Tulu in this browser. Please type below.'
                  : 'Voice recognition is unavailable in this browser. Please type below.'}
          </p>

          {speech.speechError && (
            <p className="mt-1.5 text-xs text-amber-700">{speech.speechError}</p>
          )}
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              className="input flex-1"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about ASHA incentives, insurance, pension, JSY, JSSK, PM-JAY…"
              aria-label="Ask a question about government benefits"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />}
                <span>Send</span>
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setMessages([]); tts.stop() }}
                  aria-label="Clear conversation"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Trash2 size={16} aria-hidden />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              )}
            </div>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </form>

        {/* Suggested questions */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Suggested questions
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedList.map((sq) => (
              <button
                key={sq}
                type="button"
                onClick={() => submitQuestion(sq)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-brand-600 hover:bg-brand-50"
              >
                {sq}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Conversation history */}
      {messages.length > 0 && (
        <section className="space-y-4" aria-label="Conversation history">
          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-xl rounded-2xl bg-brand-700 px-4 py-3 text-sm text-white shadow-sm">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                {msg.notice && (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">{msg.notice}</p>
                )}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm leading-relaxed text-slate-800">{msg.text}</p>
                  {tts.supported && (
                    <button
                      type="button"
                      onClick={() => tts.speak(msg.text, msg.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {tts.speakingId === msg.id ? <Square size={13} aria-hidden /> : <Volume2 size={14} aria-hidden />}
                      <span>{tts.speakingId === msg.id ? 'Stop' : 'Listen'}</span>
                    </button>
                  )}
                </div>
                {msg.verifyWith && (
                  <p className="text-xs text-slate-500">
                    <strong>Where to verify:</strong> {msg.verifyWith}
                  </p>
                )}
                {msg.schemes?.length > 0 && (
                  <div className="grid gap-3 pt-1">
                    {msg.schemes.map((scheme) => (
                      <SchemeInformationCard key={scheme.id} scheme={scheme} tts={tts} />
                    ))}
                  </div>
                )}
              </div>
            )
          )}
        </section>
      )}

      {/* Offline / Saved Scheme Browser */}
      {showSavedBrowse && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">Saved Government Reference Guide</h3>
            <div className="flex gap-2">
              {[
                ['all', 'All'],
                ['asha', 'ASHA Workers'],
                ['community', 'Community'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBrowseCategory(id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    browseCategory === id
                      ? 'bg-brand-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4">
            {browsedSchemes.map((scheme) => (
              <SchemeInformationCard key={scheme.id} scheme={scheme} tts={tts} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
