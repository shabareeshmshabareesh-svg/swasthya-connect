import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Square, Volume2, CheckCircle2, ArrowRight, Pencil, Check } from 'lucide-react'
import { useLocale } from '../context/LocaleContext.jsx'
import { LANGUAGES } from '../i18n/regions.js'
import { useSpeechInput } from '../hooks/useSpeechInput.js'
import { useTextToSpeech } from '../hooks/useTextToSpeech.js'
import {
  getMissingRequiredFields,
  parseHouseholdSpeech,
  parseSingleFieldAnswer,
} from '../services/householdVoiceParser.js'
import { getHouseholdVoiceText } from '../i18n/householdVoiceTranslations.js'

export default function HouseholdVoiceForm({
  form,
  setForm,
  onSave,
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

  const missingFields = useMemo(() => getMissingRequiredFields(form), [form])
  const allRequiredComplete = missingFields.length === 0
  const currentField = missingFields[0] || null

  const currentQuestion = useMemo(() => {
    if (allRequiredComplete) return vt('confirmPrompt')
    if (!hasCapturedAny && missingFields.length === 3) return vt('initialPrompt')
    return vt(`ask_${currentField}`)
  }, [allRequiredComplete, hasCapturedAny, missingFields.length, currentField, vt])

  const readbackText = useMemo(() => {
    if (!allRequiredComplete) return ''
    const addressPart = form.address?.trim()
      ? vt('addressPart', { address: form.address.trim() })
      : ''
    const phonePart = form.phone?.trim()
      ? vt('phonePart', { phone: form.phone.trim() })
      : ''
    return vt('readback', {
      headName: form.headName.trim(),
      village: form.village.trim(),
      members: form.members,
      addressPart,
      phonePart,
    })
  }, [allRequiredComplete, form, vt])

  // Speak readback summary once when all required fields become complete
  useEffect(() => {
    if (allRequiredComplete && !spokenConfirmRef.current && readbackText) {
      spokenConfirmRef.current = true
      if (tts.hasVoiceForLanguage(lang)) {
        tts.speak(readbackText, 'household-readback', lang)
      }
    } else if (!allRequiredComplete) {
      spokenConfirmRef.current = false
    }
  }, [allRequiredComplete, readbackText, lang, tts])

  const handleSpeechResult = useCallback((text) => {
    setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
  }, [])

  const speech = useSpeechInput({
    language: lang,
    onTranscript: handleSpeechResult,
  })

  const speakPrompt = (textToSpeak) => {
    tts.speak(textToSpeak || currentQuestion, 'household-question', lang)
  }

  const handleApplyAndContinue = () => {
    const raw = transcript.trim()
    if (!raw) return
    setStepError('')
    speech.clearNotices()
    if (speech.listening) speech.stop(false)

    // First try multi-field extraction; if answering a specific missing field and multi-field didn't catch it, parse single-field answer
    const multi = parseHouseholdSpeech(raw)
    let updates = { ...multi }

    if (currentField && !updates[currentField]) {
      const single = parseSingleFieldAnswer(currentField, raw)
      updates = { ...updates, ...single }
    }

    if (currentField === 'members' && !updates.members) {
      setStepError(vt('couldNotExtractMembers'))
      return
    }

    // Merge without overwriting previously captured non-empty fields with empty values
    const nextForm = { ...form }
    if (updates.headName) nextForm.headName = updates.headName
    if (updates.village) nextForm.village = updates.village
    if (updates.members) nextForm.members = updates.members
    if (updates.address) nextForm.address = updates.address
    if (updates.phone) nextForm.phone = updates.phone

    setForm(nextForm)
    setHasCapturedAny(true)
    setTranscript('')

    // Automatically speak the next missing-field question if a native voice is available
    const nextMissing = getMissingRequiredFields(nextForm)
    if (nextMissing.length > 0 && tts.hasVoiceForLanguage(lang)) {
      const nextQ = vt(`ask_${nextMissing[0]}`)
      tts.speak(nextQ, 'household-question', lang)
    }
  }

  const handleConfirmSave = async () => {
    if (saving || !allRequiredComplete) return
    setSaving(true)
    tts.stop()
    try {
      await onSave({
        ...form,
        headName: form.headName.trim(),
        village: form.village.trim(),
        members: Number(form.members),
        address: (form.address || '').trim(),
        phone: (form.phone || '').trim(),
        notes: (form.notes || '').trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  const requiredBadges = [
    { key: 'headName', label: t('households.form.headName'), done: Boolean(form.headName?.trim()) },
    { key: 'village', label: t('households.form.village'), done: Boolean(form.village?.trim()) },
    { key: 'members', label: t('households.form.members'), done: Number(form.members) >= 1 },
  ]

  const hasVoiceOut = tts.hasVoiceForLanguage(lang)

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {vt('progressLabel')} ({requiredBadges.filter((b) => b.done).length}/3)
        </p>
        <div className="flex flex-wrap gap-2">
          {requiredBadges.map((b) => (
            <span
              key={b.key}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                b.done
                  ? 'bg-brand-50 text-brand-800'
                  : 'border border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              {b.done && <Check size={12} aria-hidden />}
              <span>{b.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Current question */}
      <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-brand-900">
            {allRequiredComplete ? readbackText : currentQuestion}
          </p>
          {tts.supported && (
            <button
              type="button"
              onClick={() => speakPrompt(allRequiredComplete ? readbackText : currentQuestion)}
              aria-label={vt('repeatQuestion')}
              title={vt('repeatQuestion')}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
            >
              <Volume2 size={14} aria-hidden />
              <span className="hidden sm:inline">{vt('repeatQuestion')}</span>
            </button>
          )}
        </div>
        {lang === 'tcy' && (
          <p className="mt-2 text-xs text-amber-800">{vt('tuluFallback')}</p>
        )}
        {lang !== 'tcy' && !hasVoiceOut && (
          <p className="mt-2 text-xs text-amber-800">
            {vt('noVoiceFallback', { lang: langMeta.nativeName })}
          </p>
        )}
      </div>

      {!allRequiredComplete ? (
        <>
          {/* Prominent microphone controls */}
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

          {/* Recognized speech / editable text input */}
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

          {/* Captured preview so far */}
          {(form.headName || form.village || form.address || form.phone) && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Captured so far:</p>
              <p className="mt-1">
                {form.headName && <span className="mr-3"><strong>Head:</strong> {form.headName}</span>}
                {form.village && <span className="mr-3"><strong>Village:</strong> {form.village}</span>}
                {form.members >= 1 && <span className="mr-3"><strong>Members:</strong> {form.members}</span>}
                {form.address && <span className="mr-3"><strong>Address:</strong> {form.address}</span>}
                {form.phone && <span><strong>Phone:</strong> {form.phone}</span>}
              </p>
            </div>
          )}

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
        /* Confirmation view */
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
            <dl className="grid gap-2 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">{t('households.form.headName')}</dt>
                <dd className="font-semibold text-slate-900">{form.headName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('households.form.village')}</dt>
                <dd className="font-semibold text-slate-900">{form.village}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t('households.form.members')}</dt>
                <dd className="font-semibold text-slate-900">{form.members}</dd>
              </div>
              {form.phone && (
                <div>
                  <dt className="text-xs text-slate-500">{t('households.form.phone')}</dt>
                  <dd className="font-semibold text-slate-900">{form.phone}</dd>
                </div>
              )}
              {form.address && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">{t('households.form.address')}</dt>
                  <dd className="font-semibold text-slate-900">{form.address}</dd>
                </div>
              )}
            </dl>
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
                onClick={handleConfirmSave}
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
