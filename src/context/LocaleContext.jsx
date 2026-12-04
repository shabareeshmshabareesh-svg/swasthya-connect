import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { translations } from '../i18n/translations.js'

const KEY = 'sc_locale'

const DEFAULT_LOCALE = {
  state: 'Karnataka',
  district: 'Dakshina Kannada',
  language: 'en',
  setupCompleted: false,
}

const LocaleContext = createContext(null)

function readStoredLocale() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_LOCALE
    return { ...DEFAULT_LOCALE, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_LOCALE
  }
}

export function LocaleProvider({ children }) {
  const [locale, setLocale] = useState(readStoredLocale)

  useEffect(() => {
    document.documentElement.lang = locale.language || 'en'
  }, [locale.language])

  const updateLocale = useCallback((patch) => {
    setLocale((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // Ignore storage write failures.
      }
      return next
    })
  }, [])

  const t = useCallback(
    (key, vars) => {
      const langMap = translations[locale.language] || translations.en
      let text = langMap[key] ?? translations.en[key] ?? key
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          text = text.replaceAll(`{${k}}`, String(v))
        })
      }
      return text
    },
    [locale.language]
  )

  return (
    <LocaleContext.Provider value={{ locale, updateLocale, t }}>
      {children}
    </LocaleContext.Provider>
  )
}

export const useLocale = () => useContext(LocaleContext)
