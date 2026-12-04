import { useCallback, useEffect, useRef, useState } from 'react'
import { getMitraText } from '../i18n/mitraTranslations.js'
import { LANGUAGES } from '../i18n/regions.js'

export const SPEECH_LOCALE_MAP = {
  en: 'en-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  // Tulu (tcy) is intentionally omitted: browser Web Speech API does not reliably support Tulu.
}

function formatDuration(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0')
  const secs = String(seconds % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

function mapSpeechError(errorCode, language) {
  const langName = LANGUAGES[language]?.nativeName || language
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return getMitraText(language, 'speechErrorNotAllowed')
    case 'no-speech':
      return getMitraText(language, 'speechErrorNoSpeech')
    case 'network':
      return getMitraText(language, 'speechErrorNetwork')
    case 'audio-capture':
      return getMitraText(language, 'speechErrorAudioCapture')
    case 'language-not-supported':
      return getMitraText(language, 'speechErrorUnsupported', { lang: langName })
    case 'aborted':
      return ''
    default:
      return getMitraText(language, 'speechErrorGeneric')
  }
}

export function useSpeechInput({ language = 'en', onTranscript }) {
  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null

  const secureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : true
  const speechLocale = SPEECH_LOCALE_MAP[language] || null
  const browserSupported = Boolean(SpeechRecognition)
  const languageSupported = Boolean(speechLocale)
  const supported = browserSupported && languageSupported && secureContext

  const [listening, setListening] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [stoppedNotice, setStoppedNotice] = useState('')

  const recognitionRef = useRef(null)
  const listeningRef = useRef(false)
  const timerRef = useRef(null)
  const onTranscriptRef = useRef(onTranscript)
  onTranscriptRef.current = onTranscript

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const stop = useCallback(
    (showStoppedMessage = false) => {
      const wasListening = listeningRef.current
      listeningRef.current = false
      clearTimer()
      setInterimTranscript('')
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // Ignore stop errors.
        }
        recognitionRef.current = null
      }
      setListening(false)
      if (showStoppedMessage && wasListening) {
        setStoppedNotice(getMitraText(language, 'micStopped'))
      }
    },
    [clearTimer, language]
  )

  const clearNotices = useCallback(() => {
    setSpeechError('')
    setStoppedNotice('')
  }, [])

  useEffect(() => {
    stop(false)
    clearNotices()
  }, [language, stop, clearNotices])

  useEffect(() => clearTimer, [clearTimer])

  const start = useCallback(async () => {
    if (!SpeechRecognition || !speechLocale || !secureContext) return
    if (listeningRef.current) return

    clearNotices()
    setInterimTranscript('')
    setElapsedSeconds(0)

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach((track) => track.stop())
      } catch (permErr) {
        const code = permErr?.name === 'NotFoundError' ? 'audio-capture' : 'not-allowed'
        setSpeechError(mapSpeechError(code, language))
        return
      }
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.lang = speechLocale
      recognition.interimResults = true
      recognition.continuous = true
      recognition.maxAlternatives = 1

      recognition.onresult = (event) => {
        let finalText = ''
        let interimText = ''
        for (let i = event.resultIndex || 0; i < event.results.length; i += 1) {
          const res = event.results[i]
          const text = res?.[0]?.transcript || ''
          if (res.isFinal) {
            finalText += `${text} `
          } else {
            interimText += `${text} `
          }
        }
        setInterimTranscript(interimText.trim())
        if (finalText.trim() && onTranscriptRef.current) {
          onTranscriptRef.current(finalText.trim())
          setInterimTranscript('')
        }
      }

      recognition.onerror = (event) => {
        const msg = mapSpeechError(event.error, language)
        stop(false)
        if (msg) setSpeechError(msg)
      }

      recognition.onend = () => {
        if (listeningRef.current) {
          stop(false)
        }
      }

      recognitionRef.current = recognition
      listeningRef.current = true
      setListening(true)
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1)
      }, 1000)
      recognition.start()
    } catch {
      stop(false)
      setSpeechError(getMitraText(language, 'speechErrorGeneric'))
    }
  }, [SpeechRecognition, speechLocale, secureContext, language, stop, clearNotices])

  const toggle = useCallback(() => {
    if (listeningRef.current) stop(true)
    else start()
  }, [start, stop])

  return {
    supported,
    browserSupported,
    languageSupported,
    secureContext,
    speechLocale,
    listening,
    elapsedSeconds,
    formattedDuration: formatDuration(elapsedSeconds),
    interimTranscript,
    listeningLabel: getMitraText(language, 'micListening'),
    recordingLabel: getMitraText(language, 'micRecording'),
    speechError,
    stoppedNotice,
    clearNotices,
    toggle,
    stop,
  }
}
