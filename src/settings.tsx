// App-wide settings (persisted locally only) and the single output channel:
// - "self": ClearEq speaks with the Web Speech API; the live region stays silent (no double speech).
// - "screenreader": ClearEq never speaks; announcements go through one polite live region.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Lang, Verbosity } from './engine'

export type OutputMode = 'self' | 'screenreader'
export type Theme = 'auto' | 'light' | 'dark'

export interface Settings {
  mode: OutputMode
  lang: Lang
  verbosity: Verbosity
  rate: number
  theme: Theme
  /** Interface text scale for low-vision readers: 1, 1.25 or 1.5. */
  textScale: number
}

const DEFAULTS: Settings = { mode: 'self', lang: 'en', verbosity: 'verbose', rate: 1, theme: 'auto', textScale: 1 }
const KEY = 'cleareq.settings.v1'

function load(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return DEFAULTS
  }
}

interface Ctx {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  /** Route a message to the active output: synthetic voice or the screen reader's live region. */
  say: (text: string, langOverride?: Lang) => void
  /** Speak only in self-voicing mode (used when focus already makes the screen reader announce). */
  voice: (text: string, langOverride?: Lang) => void
  stop: () => void
  hasVoice: (lang: Lang) => boolean
  liveText: string
  /** True while the synthetic voice is talking (self-voicing mode). */
  speaking: boolean
}

const SettingsContext = createContext<Ctx | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)
  const [liveText, setLiveText] = useState('')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [speaking, setSpeaking] = useState(false)
  const tick = useRef(0)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings))
    document.documentElement.dataset.mode = settings.mode
    document.documentElement.dataset.theme = settings.theme
    document.documentElement.style.fontSize = `${settings.textScale * 100}%`
  }, [settings])

  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const read = () => setVoices(speechSynthesis.getVoices())
    read()
    speechSynthesis.addEventListener('voiceschanged', read)
    return () => speechSynthesis.removeEventListener('voiceschanged', read)
  }, [])

  const hasVoice = useCallback((lang: Lang) => voices.some((v) => v.lang.toLowerCase().startsWith(lang)), [voices])

  const stop = useCallback(() => {
    if ('speechSynthesis' in window) speechSynthesis.cancel()
    setSpeaking(false)
  }, [])

  // Escape always stops the voice, wherever focus is.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && 'speechSynthesis' in window && speechSynthesis.speaking) stop()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [stop])

  const voice = useCallback(
    (text: string, langOverride?: Lang) => {
      if (settings.mode !== 'self' || !('speechSynthesis' in window) || !text) return
      const lang = langOverride ?? settings.lang
      speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'id' ? 'id-ID' : 'en-US'
      const match = voices.find((v) => v.lang.toLowerCase().startsWith(lang))
      if (match) u.voice = match
      u.rate = settings.rate
      u.onstart = () => setSpeaking(true)
      u.onend = () => setSpeaking(speechSynthesis.speaking)
      u.onerror = () => setSpeaking(false)
      setSpeaking(true)
      speechSynthesis.speak(u)
    },
    [settings.mode, settings.lang, settings.rate, voices],
  )

  const say = useCallback(
    (text: string, langOverride?: Lang) => {
      if (settings.mode === 'self') return voice(text, langOverride)
      // Clear first so that repeating the same text is announced again.
      const id = ++tick.current
      setLiveText('')
      window.setTimeout(() => {
        if (tick.current === id) setLiveText(text)
      }, 60)
    },
    [settings.mode, voice],
  )

  const update = useCallback((patch: Partial<Settings>) => {
    if ('speechSynthesis' in window) speechSynthesis.cancel()
    setSettings((s) => ({ ...s, ...patch }))
  }, [])

  const value = useMemo(
    () => ({ settings, update, say, voice, stop, hasVoice, liveText, speaking }),
    [settings, update, say, voice, stop, hasVoice, liveText, speaking],
  )
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings outside SettingsProvider')
  return ctx
}

/** The one live region of the app. Silent in self-voicing mode. */
export function LiveRegion() {
  const { settings, liveText } = useSettings()
  return (
    <div className="visually-hidden" aria-live={settings.mode === 'screenreader' ? 'polite' : 'off'} aria-atomic="true">
      {liveText}
    </div>
  )
}

/** Visible while the voice talks, so it can always be stopped (button or Escape). */
export function SpeakingBar() {
  const { settings, speaking, stop } = useSettings()
  if (settings.mode !== 'self' || !speaking) return null
  const en = settings.lang === 'en'
  return (
    <div className="speaking-bar">
      <span className="speaking-dot" aria-hidden="true" />
      <span>{en ? 'Speaking' : 'Sedang berbicara'}</span>
      <button type="button" className="btn btn-quiet" onClick={stop}>
        {en ? 'Stop' : 'Berhenti'} <kbd>Esc</kbd>
      </button>
    </div>
  )
}
