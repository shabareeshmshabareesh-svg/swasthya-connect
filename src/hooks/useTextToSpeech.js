import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { getMitraText } from '../i18n/mitraTranslations.js'
import { LANGUAGES } from '../i18n/regions.js'

export const TTS_LOCALE_MAP = {
  en: 'en-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  // Tulu (tcy) is intentionally omitted unless an actual tcy voice is detected in speechSynthesis.
}

/**
 * Splits long answers into natural sentence chunks so browser speechSynthesis
 * plays smoothly without hitting Chrome's ~15s single-utterance cutoff.
 */
export function splitIntoSentences(text) {
  if (!text || typeof text !== 'string') return []
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []
  const parts = cleaned.split(/(?<=[.!?।])\s+/).filter(Boolean)
  return parts.length > 0 ? parts : [cleaned]
}

/**
 * Matches the best available browser voice for a language, preferring exact locale
 * and natural/neural voices without ever substituting an English voice for regional languages.
 */
export function findMatchingVoice(voices, language) {
  if (!Array.isArray(voices) || voices.length === 0 || !language) return null
  const targetLocale = (TTS_LOCALE_MAP[language] || language).toLowerCase().replace('_', '-')
  const baseLang = language.toLowerCase().split(/[-_]/)[0]

  const rank = (list) => {
    if (!list.length) return null
    return [...list].sort((a, b) => {
      const aNatural = /natural|neural|online/i.test(a.name || '') || a.localService === false ? 1 : 0
      const bNatural = /natural|neural|online/i.test(b.name || '') || b.localService === false ? 1 : 0
      return bNatural - aNatural
    })[0]
  }

  const exactMatches = voices.filter(
    (v) => v.lang?.toLowerCase().replace('_', '-') === targetLocale
  )
  if (exactMatches.length) return rank(exactMatches)

  const prefixMatches = voices.filter((v) => {
    const vLang = v.lang?.toLowerCase().replace('_', '-') || ''
    return vLang === baseLang || vLang.startsWith(`${baseLang}-`)
  })
  return rank(prefixMatches)
}

export function useTextToSpeech(defaultLanguage = 'en') {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
  const [voices, setVoices] = useState(() => (synth ? synth.getVoices() : []))
  const [speakingId, setSpeakingId] = useState(null)
  const [loadingId, setLoadingId] = useState(null)
  const [playedIds, setPlayedIds] = useState(() => new Set())
  const [ttsError, setTtsError] = useState('')
  const audioRef = useRef(null)
  const cancelledRef = useRef(false)

  useEffect(() => {
    if (!synth) return
    const syncVoices = () => setVoices(synth.getVoices())
    syncVoices()
    synth.addEventListener?.('voiceschanged', syncVoices)
    return () => synth.removeEventListener?.('voiceschanged', syncVoices)
  }, [synth])

  const stop = useCallback(() => {
    cancelledRef.current = true
    if (audioRef.current) {
      try {
        audioRef.current.pause()
        audioRef.current.src = ''
      } catch {
        // Ignore audio stop errors.
      }
      audioRef.current = null
    }
    if (synth) {
      try {
        synth.cancel()
      } catch {
        // Ignore cancel errors.
      }
    }
    setLoadingId(null)
    setSpeakingId(null)
  }, [synth])

  useEffect(() => stop, [stop])

  const hasVoiceForLanguage = useCallback(
    (lang = defaultLanguage) => {
      if (!synth) return false
      if (!TTS_LOCALE_MAP[lang] && lang !== 'en') {
        return Boolean(findMatchingVoice(voices, lang))
      }
      if (voices.length === 0) return Boolean(TTS_LOCALE_MAP[lang])
      return Boolean(findMatchingVoice(voices, lang))
    },
    [synth, voices, defaultLanguage]
  )

  const markPlayed = (id) => {
    setPlayedIds((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  const tryCloudTts = async (text, targetLang) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false
    if (!isSupabaseConfigured || !supabase) return false
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData?.session?.access_token) return false

      const { data, error } = await supabase.functions.invoke('text-to-speech', {
        body: { text: text.slice(0, 2000), language: targetLang },
      })
      if (error || !data?.audioBase64) return false

      const audio = new Audio(`data:${data.mimeType || 'audio/mpeg'};base64,${data.audioBase64}`)
      audioRef.current = audio
      audio.onended = () => {
        audioRef.current = null
        setSpeakingId(null)
      }
      audio.onerror = () => {
        audioRef.current = null
        setSpeakingId(null)
      }
      await audio.play()
      return true
    } catch {
      return false
    }
  }

  const speak = useCallback(
    async (text, id = 'default', languageOverride) => {
      const targetLang = languageOverride || defaultLanguage
      setTtsError('')

      if (speakingId === id || loadingId === id) {
        stop()
        return
      }

      stop()
      cancelledRef.current = false

      if (!text) return

      // Try optional server-side Cloud TTS only when online + authenticated with Supabase
      setLoadingId(id)
      const playedCloud = await tryCloudTts(text, targetLang)
      if (cancelledRef.current) {
        setLoadingId(null)
        return
      }
      setLoadingId(null)

      if (playedCloud) {
        setSpeakingId(id)
        markPlayed(id)
        return
      }

      // Fall back to best available native browser voice
      const langName = LANGUAGES[targetLang]?.nativeName || targetLang
      if (!synth) {
        setTtsError(getMitraText(targetLang, 'ttsErrorFailed'))
        return
      }

      const targetLocale = TTS_LOCALE_MAP[targetLang] || targetLang
      const matchedVoice = findMatchingVoice(voices, targetLang)

      if (voices.length > 0 && !matchedVoice) {
        setTtsError(getMitraText(targetLang, 'ttsErrorNoVoice', { lang: langName }))
        return
      }

      if (!TTS_LOCALE_MAP[targetLang] && !matchedVoice) {
        setTtsError(getMitraText(targetLang, 'ttsErrorNoVoice', { lang: langName }))
        return
      }

      const chunks = splitIntoSentences(text)
      if (!chunks.length) return

      setSpeakingId(id)
      markPlayed(id)

      const speakChunk = (index) => {
        if (cancelledRef.current || index >= chunks.length) {
          setSpeakingId(null)
          return
        }
        try {
          const utterance = new SpeechSynthesisUtterance(chunks[index])
          utterance.lang = matchedVoice?.lang || targetLocale
          if (matchedVoice) utterance.voice = matchedVoice
          utterance.rate = 0.95
          utterance.pitch = 1.0
          utterance.onend = () => speakChunk(index + 1)
          utterance.onerror = () => {
            setSpeakingId(null)
            setTtsError(getMitraText(targetLang, 'ttsErrorFailed'))
          }
          synth.speak(utterance)
        } catch {
          setSpeakingId(null)
          setTtsError(getMitraText(targetLang, 'ttsErrorFailed'))
        }
      }

      speakChunk(0)
    },
    [synth, voices, defaultLanguage, speakingId, loadingId, stop]
  )

  return {
    supported: Boolean(synth),
    voicesLoaded: voices.length > 0,
    hasVoiceForLanguage,
    speakingId,
    loadingId,
    playedIds,
    ttsError,
    speak,
    stop,
  }
}
