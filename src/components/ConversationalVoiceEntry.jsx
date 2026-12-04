import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Square, Volume2, CheckCircle2, ArrowRight, Pencil, Check } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import { LANGUAGES } from '../i18n/regions.js'
import { useSpeechInput } from '../hooks/useSpeechInput.js'
import { useTextToSpeech } from '../hooks/useTextToSpeech.js'
import { getHouseholdVoiceText } from '../i18n/householdVoiceTranslations.js'

export default function ConversationalVoiceEntry({
  form,
  setForm,
  requiredFields, // [{ key, label }]
  getMissingFields,
  getQuestion, // (currentField, hasCapturedAny) => string
  getReadback, // (form) => string
  parseTranscript, // (raw, currentField) => { updates, error? }
  renderFieldHelper, // optional (currentField, form, setForm) => ReactNode
  renderSummary, // (form) => ReactNode
  onConfirmSave,
  onEditManually,
  onCancel,
}) {
  const { locale, t } = useLocale()
  const lang = locale.language || 'en'
  const langMeta = LANGUAGES[lang] || LANGUAGES.en
  const vt = useCallback((key, vars) => getHouseholdVoiceText(lang, key, vars), [lang])

  const [transcript, setTranscript] = useState('')
  const [hasCapturedAny, setHasCapturedAny] = useState(false)
  const [stepError, setStepError] = useState('')
  const [saving, setSaving] = useState(false)
  const spokenConfirmRef = useRef(false)

  const tts = useTextToSpeech(lang)

  const missingFields = useMemo(() => getMissingFields(form), [getMissingFields, form])
  const allRequiredComplete = missingFields.length === 0
  const currentField = missingFields[0] || null

  const currentQuestion = useMemo(
    () => (allRequiredComplete ? getReadback(form) : getQuestion(currentField, hasCapturedAny)),
    [allRequiredComplete, getReadback, getQuestion, form, currentField, hasCapturedAny]
  )

  useEffect(() => {
    if (allRequiredComplete && !spokenConfirmRef.current && currentQuestion) {
      spokenConfirmRef.current = true
      if (tts.hasVoiceForLanguage(lang)) {
        tts.speak(currentQuestion, 'voice-entry-readback', lang)
      }
    } else if (!allRequiredComplete) {
      spokenConfirmRef.current = false
    }
  }, [allRequiredComplete, currentQuestion, lang, tts])

  const handleSpeechResult = useCallback((text) => {
    setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
  }, [])

  const speech = useSpeechInput({
    language: lang,
    onTranscript: handleSpeechResult,
  })

  const handleApplyAndContinue = () => {
    const raw = transcript.trim()
    if (!raw) return
    setStepError('')
    speech.clearNotices()
    if (speech.listening) speech.stop(false)

    const { updates = {}, error } = parseTranscript(raw, currentField)
    if (error) {
      setStepError(error)
      return
    }

    // Never overwrite previously captured non-empty values with empty values
    const nextForm = { ...form }
    Object.entries(updates).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        nextForm[k] = v
      }
    })

    setForm(nextForm)
    setHasCapturedAny(true)
    setTranscript('')

    const nextMissing = getMissingFields(nextForm)
    if (nextMissing.length > 0 && tts.hasVoiceForLanguage(lang)) {
      tts.speak(getQuestion(nextMissing[0], true), 'voice-entry-question', lang)
    }
  }

  const handleSaveClick = async () => {
    if (saving || !allRequiredComplete) return
    setSaving(true)
    tts.stop()
    try {
      await onConfirmSave(form)
    } finally {
      setSaving(false)
    }
  }

  const missingSet = new Set(missingFields)
  const completedCount = requiredFields.filter((f) => !missingSet.has(f.key)).length
  const hasVoiceOut = tts.hasVoiceForLanguage(lang)

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {vt('progressLabel')} ({completedCount}/{requiredFields.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {requiredFields.map((f) => {
            const done = !missingSet.has(f.key)
            return (
              <span
                key={f.key}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  done
                    ? 'bg-brand-50 text-brand-800'
                    : 'border border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                {done && <Check size={12} aria-hidden />}
                <span>{f.label}</span>
              </span>
            )
          })}
        </div>
      </div>

      {/* Question / Readback Card */}
      <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-brand-900">{currentQuestion}</p>
          {tts.supported && (
            <button
              type="button"
              onClick={() => tts.speak(currentQuestion, 'voice-entry-question', lang)}
              aria-label={vt('repeatQuestion')}
              title={vt('repeatQuestion')}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
            >
              <Volume2 size={14} aria-hidden />
              <span className="hidden sm:inline">{vt('repeatQuestion')}</span>
            </button>
          )}
        </div>
        {lang === 'tcy' && <p className="mt-2 text-xs text-amber-800">{vt('tuluFallback')}</p>}
        {lang !== 'tcy' && !hasVoiceOut && (
          <p className="mt-2 text-xs text-amber-800">
            {vt('noVoiceFallback', { lang: langMeta.nativeName })}
          </p>
        )}
      </div>

      {!allRequiredComplete ? (
        <>
          {/* Optional inline selector for relational fields (patientId / householdId / date) */}
          {renderFieldHelper && renderFieldHelper(currentField, form, setForm)}

          {/* Microphone Controls */}
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center">
            <button
              type="button"
              onClick={speech.supported ? speech.toggle : undefined}
              disabled={!speech.supported}
              aria-label={speech.listening ? t('common.cancel') : speech.listeningLabel}
              className={`grid h-16 w-16 place-items-center rounded-full shadow-md transition ${
                !speech.supported
                  ? 'cursor-not-allowed bg-slate-200 text-slate-400'
                  : speech.listening
                    ? 'bg-red-600 text-white ring-4 ring-red-200 hover:bg-red-700'
                    : 'bg-brand-700 text-white hover:bg-brand-800'
              }`}
            >
              {speech.listening ? <Square size={24} aria-hidden /> : <Mic size={26} aria-hidden />}
            </button>

            {speech.listening ? (
              <div role="status" className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-red-600">
                <span className="h-2 w-2 animate-ping rounded-full bg-red-600" aria-hidden />
                <span>{speech.listeningLabel}</span>
                <span className="flex h-4 items-end gap-0.5" aria-hidden>
                  <span className="h-2 w-0.5 animate-pulse rounded-full bg-red-500" />
                  <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-red-600" />
                  <span className="h-4 w-0.5 animate-pulse rounded-full bg-red-500" />
                  <span className="h-3 w-0.5 animate-pulse rounded-full bg-red-600" />
                </span>
                <span className="font-mono tabular-nums">{speech.formattedDuration}</span>
              </div>
            ) : (
              <p className="mt-2.5 text-xs text-slate-500">
                {speech.supported
                  ? `${langMeta.nativeName} (${speech.speechLocale})`
                  : lang === 'tcy'
                    ? vt('tuluFallback')
                    : speech.speechError || vt('transcriptPlaceholder')}
              </p>
            )}

            {(speech.speechError || speech.stoppedNotice || tts.ttsError || stepError) && (
              <p role="alert" className="mt-2 text-xs text-amber-700">
                {stepError || speech.speechError || tts.ttsError || speech.stoppedNotice}
              </p>
            )}
          </div>

          <label className="block text-sm font-medium text-slate-700">
            {vt('transcriptLabel')}
            <textarea
              rows={3}
              className="input mt-1.5"
              value={
                speech.listening && speech.interimTranscript
                  ? transcript
                    ? `${transcript} ${speech.interimTranscript}`
                    : speech.interimTranscript
                  : transcript
              }
              onChange={(e) => {
                setStepError('')
                setTranscript(e.target.value)
              }}
              placeholder={vt('transcriptPlaceholder')}
            />
          </label>

          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onEditManually}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <Pencil size={14} aria-hidden />
              <span>{vt('editDetails')}</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleApplyAndContinue}
                disabled={!transcript.trim()}
                className="btn-primary disabled:opacity-50"
              >
                <span>{vt('continueBtn')}</span>
                <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          </div>
        </>
      ) : (
        /* Confirmation View */
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
            {renderSummary(form)}
          </div>

          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onEditManually}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={15} aria-hidden />
              <span>{vt('editDetails')}</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveClick}
                className="btn-primary disabled:opacity-60"
              >
                <CheckCircle2 size={16} aria-hidden />
                <span>{vt('confirmSave')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
