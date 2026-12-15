// ClearEq app shell: skip link, header with output settings, four views on hash routes.
// On every view change, focus moves to the view's heading so screen-reader users know where they are.
import { useEffect, useRef, useState } from 'react'
import { LiveRegion, SettingsProvider, SpeakingBar, useSettings, type OutputMode, type Theme } from './settings'
import { BeforeAfter } from './views/BeforeAfter'
import { Practice } from './views/Practice'
import { Offline } from './views/Offline'
import { Evidence } from './views/Evidence'
import type { Lang, Verbosity } from './engine'

type Route = 'start' | 'practice' | 'offline' | 'evidence'
const ROUTES: { id: Route; hash: string; en: string; id_: string }[] = [
  { id: 'start', hash: '#/', en: 'Before / After', id_: 'Sebelum / Sesudah' },
  { id: 'practice', hash: '#/practice', en: 'Practice', id_: 'Latihan' },
  { id: 'offline', hash: '#/offline', en: 'Offline', id_: 'Offline' },
  { id: 'evidence', hash: '#/evidence', en: 'Evidence', id_: 'Bukti' },
]

function routeFromHash(): Route {
  const h = window.location.hash.replace(/\/$/, '')
  return ROUTES.find((r) => r.hash.replace(/\/$/, '') === h && h !== '#')?.id ?? 'start'
}

function SettingsBar({ open, setOpen }: { open: boolean; setOpen: (fn: (o: boolean) => boolean) => void }) {
  const { settings, update, say } = useSettings()
  const en = settings.lang === 'en'
  return (
    <>
      <div className="settings">
        <fieldset>
          <legend className="segmented-legend">{en ? 'Output' : 'Keluaran'}</legend>
          <div className="segmented">
            {(
              [
                ['self', en ? 'Speak for me' : 'Bacakan untukku'],
                ['screenreader', en ? 'I use a screen reader' : 'Saya pakai screen reader'],
              ] as [OutputMode, string][]
            ).map(([value, text]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="mode"
                  value={value}
                  checked={settings.mode === value}
                  onChange={() => {
                    update({ mode: value })
                    if (value === 'screenreader') say(en ? 'ClearEq will stay quiet and let your screen reader speak.' : 'ClearEq akan diam dan membiarkan screen reader-mu berbicara.')
                  }}
                />
                {text}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="speech-lang">{en ? 'Speech' : 'Bahasa ucapan'}</label>
          <select id="speech-lang" value={settings.lang} onChange={(e) => update({ lang: e.target.value as Lang })}>
            <option value="en">English</option>
            <option value="id">Bahasa Indonesia</option>
          </select>
        </div>
        <button
          type="button"
          className="btn btn-quiet settings-toggle"
          aria-expanded={open}
          aria-controls="more-settings"
          onClick={() => setOpen((o) => !o)}
        >
          {en ? 'More settings' : 'Pengaturan lain'}
        </button>
      </div>
    </>
  )
}

/** Secondary settings, shown below the header so opening them never reflows the header row. */
function SettingsPanel({ open }: { open: boolean }) {
  const { settings, update, hasVoice } = useSettings()
  const en = settings.lang === 'en'
  const noVoice = settings.mode === 'self' && !hasVoice(settings.lang)
  return (
    <>
      <div id="more-settings" className="settings-panel" hidden={!open}>
        <div className="field">
          <label htmlFor="verbosity">{en ? 'Detail' : 'Detail'}</label>
          <select id="verbosity" value={settings.verbosity} onChange={(e) => update({ verbosity: e.target.value as Verbosity })}>
            <option value="verbose">{en ? 'Verbose (every boundary)' : 'Lengkap (semua batas)'}</option>
            <option value="brief">{en ? 'Brief' : 'Ringkas'}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="rate">{en ? 'Voice speed' : 'Kecepatan suara'}</label>
          <select id="rate" value={String(settings.rate)} onChange={(e) => update({ rate: Number(e.target.value) })}>
            {[0.75, 1, 1.25, 1.5].map((r) => (
              <option key={r} value={String(r)}>
                {r}×
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="text-size">{en ? 'Text size' : 'Ukuran teks'}</label>
          <select id="text-size" value={String(settings.textScale)} onChange={(e) => update({ textScale: Number(e.target.value) })}>
            <option value="1">100%</option>
            <option value="1.25">125%</option>
            <option value="1.5">150%</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="theme">{en ? 'Colours' : 'Warna'}</label>
          <select id="theme" value={settings.theme} onChange={(e) => update({ theme: e.target.value as Theme })}>
            <option value="auto">{en ? 'Match my device' : 'Ikuti perangkat'}</option>
            <option value="light">{en ? 'Light' : 'Terang'}</option>
            <option value="dark">{en ? 'Dark' : 'Gelap'}</option>
          </select>
        </div>
        <p className="note" style={{ margin: 0, flexBasis: '100%' }}>
          {en ? 'Saved on this device only. Press Esc to stop the voice at any time.' : 'Hanya tersimpan di perangkat ini. Tekan Esc untuk menghentikan suara kapan saja.'}
        </p>
      </div>
      {noVoice && (
        <p className="note" role="status" style={{ margin: 'var(--space-2) 0 0' }}>
          {en
            ? 'No English voice found on this device: the transcript shows what would be spoken.'
            : 'Suara Bahasa Indonesia tidak ditemukan di perangkat ini: transkrip menampilkan apa yang akan diucapkan.'}
        </p>
      )}
    </>
  )
}

function Shell() {
  const { settings, stop } = useSettings()
  const en = settings.lang === 'en'
  const [route, setRoute] = useState<Route>(routeFromHash)
  const [incoming, setIncoming] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const first = useRef(true)

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.documentElement.lang = settings.lang
  }, [settings.lang])

  useEffect(() => {
    const r = ROUTES.find((x) => x.id === route)!
    document.title = `${en ? r.en : r.id_} — ClearEq`
    stop()
    if (first.current) {
      first.current = false
      return
    }
    document.getElementById('view-title')?.focus()
    window.scrollTo({ top: 0 })
  }, [route]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => {
        e.preventDefault()
        document.getElementById('view-title')?.focus()
      }}>
        {en ? 'Skip to main content' : 'Langsung ke konten utama'}
      </a>
      <div className="shell">
        <header className="topbar">
          <div className="brand">
            <a className="brand-link" href="#/">
              <span className="brand-mark">
                Clear<span>Eq</span>
              </span>
            </a>
            <span className="brand-tag">{en ? 'Hear the structure of an equation.' : 'Dengar struktur sebuah persamaan.'}</span>
          </div>
          <div className="topbar-settings">
            <SettingsBar open={settingsOpen} setOpen={setSettingsOpen} />
          </div>
        </header>
        <SettingsPanel open={settingsOpen} />
        <nav aria-label={en ? 'Main' : 'Utama'}>
          <ul className="mainnav">
            {ROUTES.map((r) => (
              <li key={r.id}>
                <a href={r.hash} aria-current={route === r.id ? 'page' : undefined}>
                  {en ? r.en : r.id_}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main">
          {route === 'start' && (
            <BeforeAfter
              onExplore={(raw) => {
                setIncoming(raw)
                window.location.hash = '#/practice'
              }}
            />
          )}
          {route === 'practice' && <Practice incoming={incoming} />}
          {route === 'offline' && <Offline />}
          {route === 'evidence' && <Evidence />}
        </main>
        <footer className="site-footer">
          <p>
            {en
              ? 'ClearEq — AccessED Hacks 2026. Rule-based, no account, no tracking. Practice content is synthetic.'
              : 'ClearEq — AccessED Hacks 2026. Berbasis aturan, tanpa akun, tanpa pelacakan. Konten latihan sintetis.'}{' '}
            <a href="#/evidence">{en ? 'How we test' : 'Cara kami menguji'}</a> ·{' '}
            <a href="https://github.com/bagusardin25/cleareq">{en ? 'Source code' : 'Kode sumber'}</a>
          </p>
        </footer>
      </div>
      <LiveRegion />
      <SpeakingBar />
    </>
  )
}

export function App() {
  return (
    <SettingsProvider>
      <Shell />
    </SettingsProvider>
  )
}
