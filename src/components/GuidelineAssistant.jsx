import { useState } from 'react'
import {
  BookOpen,
  Send,
  Mic,
  MicOff,
  Wifi,
  WifiOff,
  ShieldAlert,
  AlertTriangle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import { useOnline } from './ConnectionStatus.jsx'
import { useSpeechInput } from '../hooks/useSpeechInput.js'
import { GUIDELINE_SUGGESTED_QUESTIONS } from '../data/healthcareGuidelines.js'
import { askGuidelineAssistant } from '../services/guidelineRagService.js'

const SOURCE_LABELS = {
  'cloud-ai': {
    en: 'Cloud AI + Verified Guideline Citations',
    kn: 'ಕ್ಲೌಡ್ AI + ದೃಢೀಕೃತ ಮಾರ್ಗಸೂಚಿ ಉಲ್ಲೇಖಗಳು',
  },
  'local-rag': {
    en: 'Retrieved from Local Approved Guidelines',
    kn: 'ಸ್ಥಳೀಯ ಅನುಮೋದಿತ ಮಾರ್ಗಸೂಚಿಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ',
  },
  'offline-rag': {
    en: 'Offline — Retrieved from Cached Local Guidelines',
    kn: 'ಆಫ್‌ಲೈನ್ — ಸಾಧನದಲ್ಲಿರುವ ಮಾರ್ಗಸೂಚಿಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ',
  },
  'insufficient-evidence': {
    en: 'Insufficient Guideline Evidence',
    kn: 'ಪೂರಕ ಮಾರ್ಗಸೂಚಿ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ',
  },
}

export default function GuidelineAssistant() {
  const { locale, updateLocale } = useLocale()
  const online = useOnline()
  const lang = locale.language === 'kn' ? 'kn' : 'en'

  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [expandedCitations, setExpandedCitations] = useState({})

  const speech = useSpeechInput({
    language: lang,
    onTranscript: (text) =>
      setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text)),
  })

  const runQuery = async (textToAsk) => {
    const q = (textToAsk ?? question).trim()
    if (!q) return
    setError('')
    setLoading(true)
    setExpandedCitations({})
    try {
      const res = await askGuidelineAssistant({
        question: q,
        preferredLanguage: lang,
        online,
      })
      setResult(res)
    } catch (err) {
      setError(err?.message || 'Unable to retrieve guideline information.')
    } finally {
      setLoading(false)
    }
  }

  const toggleCitation = (id) => {
    setExpandedCitations((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const suggestions = GUIDELINE_SUGGESTED_QUESTIONS[lang] || GUIDELINE_SUGGESTED_QUESTIONS.en

  return (
    <div className="space-y-5">
      {/* Safety & Offline status banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs text-brand-900">
        <div className="flex items-start gap-2.5">
          <ShieldAlert size={18} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
          <p>
            {lang === 'kn'
              ? 'ಅನುಮೋದಿತ MoHFW / NHM ಆರೋಗ್ಯ ಮಾರ್ಗಸೂಚಿಗಳಿಂದ ಮಾತ್ರ ಉತ್ತರಿಸಲಾಗುತ್ತದೆ. ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ಅಥವಾ ಚಿಕಿತ್ಸಾ ಸೂಚನೆ ಅಲ್ಲ.'
              : 'Answers are grounded in approved MoHFW / NHM guidelines with source citations. Educational reference only — not a medical diagnosis or prescription.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              online ? 'bg-white text-brand-800' : 'bg-amber-100 text-amber-900'
            }`}
          >
            {online ? <Wifi size={12} aria-hidden /> : <WifiOff size={12} aria-hidden />}
            <span>{online ? 'Online' : 'Offline RAG'}</span>
          </span>

          <select
            className="rounded-lg border border-brand-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
            value={lang}
            onChange={(e) => updateLocale({ language: e.target.value })}
            aria-label="Guideline assistant language"
          >
            <option value="en">English</option>
            <option value="kn">ಕನ್ನಡ (Kannada)</option>
          </select>
        </div>
      </div>

      {/* Question input */}
      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BookOpen size={17} className="text-brand-700" aria-hidden />
            <span>
              {lang === 'kn'
                ? 'ಆರೋಗ್ಯ ಮಾರ್ಗಸೂಚಿ ಪ್ರಶ್ನೆ ಕೇಳಿ (ಕನ್ನಡ / English)'
                : 'Ask a Healthcare Guideline Question (English / ಕನ್ನಡ)'}
            </span>
          </h2>
          {speech.supported && (
            <button
              type="button"
              onClick={speech.toggle}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                speech.listening
                  ? 'bg-red-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {speech.listening ? <MicOff size={14} aria-hidden /> : <Mic size={14} aria-hidden />}
              <span>{speech.listening ? 'Stop' : 'Speak'}</span>
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            runQuery()
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            className="input flex-1"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              lang === 'kn'
                ? 'ಉದಾ: ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ಅಪಾಯದ ಚಿಹ್ನೆಗಳು ಯಾವುವು?'
                : 'e.g., What are the HBNC newborn danger signs?'
            }
            aria-label="Guideline question"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />}
            <span>{lang === 'kn' ? 'ಹುಡುಕಿ' : 'Ask'}</span>
          </button>
        </form>

        {/* Suggested questions */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'kn' ? 'ಸೂಚಿಸಲಾದ ಪ್ರಶ್ನೆಗಳು' : 'Suggested Guideline Questions'}
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((sq) => (
              <button
                key={sq}
                type="button"
                onClick={() => {
                  setQuestion(sq)
                  runQuery(sq)
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-left text-xs text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
              >
                {sq}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </p>
        )}
      </section>

      {/* Result & Verified Citations */}
      {result && (
        <section className="card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                result.source === 'insufficient-evidence'
                  ? 'bg-amber-100 text-amber-900'
                  : result.source === 'offline-rag'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-brand-50 text-brand-800'
              }`}
            >
              {(SOURCE_LABELS[result.source] && SOURCE_LABELS[result.source][result.language]) ||
                result.source}
            </span>
            <span className="text-[11px] text-slate-500">{result.safetyNotice}</span>
          </div>

          {result.emergencyAlert && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
              <span>{result.emergencyAlert}</span>
            </div>
          )}

          {result.dosageWarning && (
            <div role="status" className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
              <span>{result.dosageWarning}</span>
            </div>
          )}

          <div className="whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
            {result.answer}
          </div>

          {result.citations.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                {result.language === 'kn'
                  ? `ದೃಢೀಕೃತ ಮೂಲ ಉಲ್ಲೇಖಗಳು (${result.citations.length})`
                  : `Verified Source Citations (${result.citations.length})`}
              </h3>

              {result.citations.map((cit, idx) => {
                const passage = result.passages[idx]
                const isOpen = Boolean(expandedCitations[cit.id])
                const localizedPassage = passage ? passage[result.language] || passage.en : null
                return (
                  <div key={cit.id} className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{cit.title}</p>
                        <p className="mt-0.5 text-slate-600">
                          {cit.section}
                          {cit.pageRef ? ` · ${cit.pageRef}` : ''}
                          {cit.versionDate ? ` · v${cit.versionDate}` : ''}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{cit.authority}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        {cit.sourceUrl && (
                          <a
                            href={cit.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-800 hover:bg-brand-100"
                          >
                            <span>Official Source</span>
                            <ExternalLink size={11} aria-hidden />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleCitation(cit.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <span>{isOpen ? 'Hide passage' : 'View passage'}</span>
                          {isOpen ? <ChevronUp size={12} aria-hidden /> : <ChevronDown size={12} aria-hidden />}
                        </button>
                      </div>
                    </div>

                    {isOpen && localizedPassage && (
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 text-slate-700">
                        <p>{localizedPassage.summary}</p>
                        {localizedPassage.referralTrigger && (
                          <p className="font-medium text-amber-900">{localizedPassage.referralTrigger}</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
