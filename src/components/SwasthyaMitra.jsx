import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  HeartHandshake,
  X,
  Minus,
  Send,
  Mic,
  Volume2,
  Square,
  RotateCcw,
  Trash2,
  ExternalLink,
  WifiOff,
  Sparkles,
  Loader2,
} from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import { LANGUAGES } from '../i18n/regions.js'
import { getMitraText } from '../i18n/mitraTranslations.js'
import { useOnline } from './ConnectionStatus.jsx'
import { useSpeechInput } from '../hooks/useSpeechInput.js'
import { useTextToSpeech } from '../hooks/useTextToSpeech.js'
import {
  askSwasthyaMitra,
  getMitraAiStatus,
  getPageContextConfig,
} from '../services/swasthyaMitraService.js'

const SAHAYAK_LANG_KEY = 'sc_sahayak_lang'
const LANGUAGE_OPTIONS = ['en', 'kn', 'ml', 'ta', 'te', 'tcy']

function readMitraLanguage(localeLang) {
  try {
    return localStorage.getItem(SAHAYAK_LANG_KEY) || localeLang || 'en'
  } catch {
    return localeLang || 'en'
  }
}

export default function SwasthyaMitra() {
  const { pathname } = useLocation()
  const { locale } = useLocale()
  const online = useOnline()

  const [open, setOpen] = useState(false)
  const [selectedLang, setSelectedLang] = useState(() => readMitraLanguage(locale.language))
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [statusInfo, setStatusInfo] = useState({
    online: true,
    cloudReady: false,
    label: 'Offline Knowledge',
  })

  useEffect(() => {
    if (open) {
      setSelectedLang(readMitraLanguage(locale.language))
    }
  }, [open, locale.language])

  const langMeta = LANGUAGES[selectedLang] || LANGUAGES.en
  const tr = useCallback(
    (key, vars) => getMitraText(selectedLang, key, vars),
    [selectedLang]
  )
  const pageContext = useMemo(
    () => getPageContextConfig(pathname, selectedLang),
    [pathname, selectedLang]
  )

  const tts = useTextToSpeech(selectedLang)
  const listEndRef = useRef(null)

  useEffect(() => {
    getMitraAiStatus().then(setStatusInfo).catch(() => {})
  }, [online, open])

  useEffect(() => {
    if (open && listEndRef.current) {
      listEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const handleLanguageChange = (e) => {
    const next = e.target.value
    setSelectedLang(next)
    tts.stop()
    try {
      localStorage.setItem(SAHAYAK_LANG_KEY, next)
    } catch {
      // Ignore storage write failures.
    }
  }

  const handleTranscript = useCallback((transcript) => {
    setInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript))
  }, [])

  const speech = useSpeechInput({
    language: selectedLang,
    onTranscript: handleTranscript,
  })

  const lastSchemes = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant' && messages[i].schemes?.length) {
        return messages[i].schemes
      }
    }
    return []
  }, [messages])

  const sendQuestion = async (overrideText) => {
    const q = (typeof overrideText === 'string' ? overrideText : input).trim()
    if (!q || loading) return
    setError('')
    speech.clearNotices()
    setLoading(true)
    if (speech.listening) speech.stop(false)

    const userMsg = { id: crypto.randomUUID(), role: 'user', text: q }
    setMessages((prev) => [...prev, userMsg])
    if (typeof overrideText !== 'string') setInput('')

    try {
      const res = await askSwasthyaMitra({
        question: q,
        language: selectedLang,
        history: messages,
        lastSchemes,
      })
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: res.answer,
          answerLanguage: res.answerLanguage || 'en',
          sourceLabel: res.sourceLabel,
          notice: res.notice,
          verifyWith: res.verifyWith,
          schemes: res.schemes || [],
        },
      ])
    } catch (err) {
      setError(err?.message || 'Could not process your question.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion()
  }

  const hasNativeVoice = tts.hasVoiceForLanguage(selectedLang)
  const localizedStatus = statusInfo.cloudReady ? tr('onlineStatus') : tr('offlineStatus')

  const micHint = !speech.secureContext
    ? tr('micUnsupportedInsecure')
    : !speech.browserSupported
      ? tr('micUnsupportedBrowser')
      : selectedLang === 'tcy'
        ? tr('micUnsupportedTulu')
        : tr('micTapToSpeak', { lang: langMeta.nativeName })

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="Swasthya Mitra assistant"
          className="card fixed bottom-20 right-4 z-40 flex max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden border border-slate-200 sm:bottom-24 sm:right-6"
        >
          {/* Header */}
          <div className="bg-brand-900 px-4 py-3 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <HeartHandshake size={18} className="shrink-0 text-accent-500" aria-hidden />
                <h2 className="truncate text-sm font-bold">Swasthya Mitra</h2>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setMessages([]); tts.stop() }}
                    aria-label={tr('clearLabel')}
                    title={tr('clearLabel')}
                    className="rounded-lg p-1.5 text-brand-100 transition hover:bg-white/15 hover:text-white"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={tr('minimizeLabel')}
                  title={tr('minimizeLabel')}
                  className="rounded-lg p-1.5 text-brand-100 transition hover:bg-white/15 hover:text-white"
                >
                  <Minus size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={tr('closeLabel')}
                  title={tr('closeLabel')}
                  className="rounded-lg p-1.5 text-brand-100 transition hover:bg-white/15 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-100">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 font-medium">
                  {!online && <WifiOff size={10} aria-hidden />}
                  {localizedStatus}
                </span>
                <span>· {pageContext.label}</span>
              </div>

              <select
                value={selectedLang}
                onChange={handleLanguageChange}
                aria-label="Select Swasthya Mitra language"
                className="rounded-lg border border-white/20 bg-brand-800 px-2 py-0.5 text-[11px] font-medium text-white focus:outline-none focus:ring-1 focus:ring-accent-500"
              >
                {LANGUAGE_OPTIONS.map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGES[code]?.nativeName || code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-surface p-3.5">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-white p-3 text-xs text-slate-600 shadow-sm">
                  <p className="font-semibold text-slate-900">{tr('welcomeTitle')}</p>
                  <p className="mt-1">{tr('welcomeBody', { page: pageContext.label })}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">{tr('emptyPrompt')}</p>
                  {selectedLang !== 'en' && selectedLang !== 'tcy' && !hasNativeVoice && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                      {tr('noVoiceAvailable', { lang: langMeta.nativeName })}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {tr('suggestedTitle', { page: pageContext.label })}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {pageContext.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => sendQuestion(s)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-brand-600 hover:bg-brand-50"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((msg) => {
                  const isPlaying = tts.speakingId === msg.id
                  const isLoadingAudio = tts.loadingId === msg.id
                  const wasPlayed = tts.playedIds.has(msg.id)
                  const answerLangName = LANGUAGES[msg.answerLanguage]?.nativeName || msg.answerLanguage

                  return msg.role === 'user' ? (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl bg-brand-700 px-3.5 py-2 text-xs text-white shadow-sm">
                        {msg.text}
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-semibold text-accent-600">
                          <Sparkles size={10} aria-hidden />
                          {msg.sourceLabel}
                        </span>

                        {tts.supported && (
                          <button
                            type="button"
                            onClick={() => tts.speak(msg.text, msg.id, msg.answerLanguage)}
                            aria-label={
                              isPlaying
                                ? tr('stop')
                                : wasPlayed
                                  ? `${tr('replay')} (${answerLangName})`
                                  : `${tr('listen')} (${answerLangName})`
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                              isPlaying
                                ? 'border-red-200 bg-red-50 text-red-700'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {isLoadingAudio ? (
                              <Loader2 size={10} className="animate-spin" aria-hidden />
                            ) : isPlaying ? (
                              <Square size={10} aria-hidden />
                            ) : wasPlayed ? (
                              <RotateCcw size={11} aria-hidden />
                            ) : (
                              <Volume2 size={11} aria-hidden />
                            )}
                            <span>
                              {isLoadingAudio
                                ? tr('loadingAudio')
                                : isPlaying
                                  ? tr('stop')
                                  : wasPlayed
                                    ? tr('replay')
                                    : tr('listen')}
                            </span>
                          </button>
                        )}
                      </div>

                      {isPlaying && (
                        <p className="text-[10px] font-medium text-brand-700" role="status">
                          {tr('speaking', { lang: answerLangName })}
                        </p>
                      )}

                      {msg.notice && (
                        <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                          {msg.notice}
                        </p>
                      )}

                      <p className="leading-relaxed text-slate-800">{msg.text}</p>

                      {msg.schemes?.length > 0 && (
                        <ul className="space-y-2 border-t border-slate-100 pt-2">
                          {msg.schemes.map((sch) => (
                            <li key={sch.id} className="rounded-xl bg-slate-50 p-2.5">
                              <p className="font-semibold text-slate-900">{sch.schemeName}</p>
                              <p className="mt-0.5 text-[11px] text-slate-600">{sch.benefits}</p>
                              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500">
                                <a
                                  href={sch.officialSourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                                >
                                  <span>{sch.officialSourceName}</span>
                                  <ExternalLink size={10} aria-hidden />
                                </a>
                                <span>Verified: {sch.lastVerifiedDate}</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                })}
                <div ref={listEndRef} />
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-3">
            {speech.listening && (
              <div
                role="status"
                aria-live="polite"
                className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 animate-ping rounded-full bg-red-600" aria-hidden />
                  <span className="truncate font-semibold">{speech.listeningLabel}</span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="flex h-4 items-end gap-0.5" aria-hidden>
                    <span className="h-2 w-0.5 animate-pulse rounded-full bg-red-500" />
                    <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-red-600" />
                    <span className="h-4 w-0.5 animate-pulse rounded-full bg-red-500" />
                    <span className="h-3 w-0.5 animate-pulse rounded-full bg-red-600" />
                    <span className="h-2 w-0.5 animate-pulse rounded-full bg-red-500" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-red-700">
                    {speech.formattedDuration}
                  </span>
                </div>
              </div>
            )}

            {!speech.listening && speech.stoppedNotice && (
              <p role="status" className="mb-2 rounded-lg bg-brand-50 px-2.5 py-1.5 text-[11px] font-medium text-brand-800">
                {speech.stoppedNotice}
              </p>
            )}

            {(error || speech.speechError || tts.ttsError) && (
              <p role="alert" className="mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                {error || speech.speechError || tts.ttsError}
              </p>
            )}

            {selectedLang === 'tcy' && (
              <p className="mb-1.5 text-[11px] text-slate-500">{tr('tuluNotice')}</p>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={speech.supported ? speech.toggle : undefined}
                disabled={!speech.supported}
                aria-label={speech.listening ? tr('stop') : micHint}
                title={micHint}
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition ${
                  !speech.supported
                    ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300'
                    : speech.listening
                      ? 'border-red-600 bg-red-600 text-white ring-4 ring-red-200 hover:bg-red-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {speech.listening ? <Square size={15} aria-hidden /> : <Mic size={17} aria-hidden />}
              </button>

              <input
                type="text"
                className="input py-2 text-xs"
                value={
                  speech.listening && speech.interimTranscript
                    ? input
                      ? `${input} ${speech.interimTranscript}`
                      : speech.interimTranscript
                    : input
                }
                onChange={(e) => {
                  if (speech.stoppedNotice) speech.clearNotices()
                  setInput(e.target.value)
                }}
                placeholder={tr('inputPlaceholder', { lang: langMeta.nativeName })}
                aria-label={tr('inputPlaceholder', { lang: langMeta.nativeName })}
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label={tr('sendLabel')}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Send size={15} aria-hidden />}
              </button>
            </div>

            {!speech.listening && (
              <p className="mt-1.5 text-[10px] text-slate-400">{micHint}</p>
            )}
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? tr('minimizeLabel') : 'Open Swasthya Mitra assistant'}
        aria-expanded={open}
        title="Swasthya Mitra"
        className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-brand-700 p-3.5 text-white shadow-lg transition hover:scale-105 hover:bg-brand-800 sm:bottom-6 sm:right-6 sm:px-4 sm:py-3"
      >
        <HeartHandshake size={22} aria-hidden />
        <span className="hidden text-xs font-semibold sm:inline">Swasthya Mitra</span>
        {!open && messages.length > 0 && (
          <span className="h-2 w-2 rounded-full bg-accent-500" aria-hidden />
        )}
      </button>
    </>
  )
}
