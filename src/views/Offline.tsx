// Offline: build one HTML worksheet file (PRD v2 M5) — the same reader, explorer and step checker, no internet.
import { useMemo, useState } from 'react'
import runtimeJs from '../offline/dist/runtime.js?raw'
import { useSettings } from '../settings'
import { TASKS } from '../data/content'
import { buildOfflineHtml, formatKB, tasksFromText } from '../offline/build'
import { IconAlert, IconCheck, IconDownload, IconInfo, IconPlay } from '../icons'
import { parse, speak, type Lang } from '../engine'
import { MathView } from '../components/MathView'

export function Offline() {
  const { settings, say } = useSettings()
  const en = settings.lang === 'en'
  const [title, setTitle] = useState(en ? 'Algebra practice' : 'Latihan aljabar')
  const [fileLang, setFileLang] = useState<Lang>(settings.lang)
  const [picked, setPicked] = useState<string[]>(TASKS.map((t) => t.id))
  const [custom, setCustom] = useState('')

  const customResult = useMemo(() => tasksFromText(custom), [custom])
  const tasks = useMemo(() => [...TASKS.filter((t) => picked.includes(t.id)), ...customResult.tasks], [picked, customResult])
  const built = useMemo(
    () =>
      buildOfflineHtml(
        { title: title.trim() || 'ClearEq', lang: fileLang, createdOn: new Date().toISOString().slice(0, 10), tasks },
        runtimeJs,
      ),
    [title, fileLang, tasks],
  )
  const fileName = `${(title.trim() || 'cleareq').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cleareq'}.html`

  function blobUrl() {
    return URL.createObjectURL(new Blob([built.html], { type: 'text/html;charset=utf-8' }))
  }
  function download() {
    const url = blobUrl()
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    say(en ? `Downloaded ${fileName}, ${formatKB(built.sizeBytes, 'en')}.` : `Mengunduh ${fileName}, ${formatKB(built.sizeBytes, 'id')}.`)
  }
  function preview() {
    window.open(blobUrl(), '_blank', 'noopener')
  }

  return (
    <div className="stack">
      <div>
        <h1 id="view-title" tabIndex={-1}>
          {en ? 'Take a worksheet offline' : 'Bawa lembar kerja secara offline'}
        </h1>
        <p className="lede">
          {en
            ? 'One small HTML file with the same reader, explorer and step checker. Send it by WhatsApp or email; it opens in any browser with no internet and no account.'
            : 'Satu file HTML kecil berisi pembaca, penjelajah, dan pemeriksa langkah yang sama. Kirim lewat WhatsApp atau email; terbuka di browser apa pun tanpa internet dan tanpa akun.'}
        </p>
        <p className="who-types">
          <strong>{en ? 'Who types the math?' : 'Siapa yang mengetik rumusnya?'}</strong>{' '}
          {en
            ? 'A teacher, parent or classmate types or pastes each equation once — like a calculator (x^2, (x+3)/(x-1)) or as LaTeX from an equation editor. From then on the student reads, explores and solves alone, with their own screen reader.'
            : 'Guru, orang tua, atau teman mengetik atau menempel tiap persamaan sekali saja — seperti di kalkulator (x^2, (x+3)/(x-1)) atau sebagai LaTeX dari editor persamaan. Setelah itu siswa membaca, menjelajah, dan mengerjakan sendiri dengan screen reader-nya.'}
        </p>
      </div>

      <section className="panel" aria-labelledby="ws-build">
        <h2 id="ws-build">{en ? '1. Build the worksheet' : '1. Susun lembar kerja'}</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="ws-title">{en ? 'Title' : 'Judul'}</label>
            <input id="ws-title" type="text" className="text-ui" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="ws-lang">{en ? 'Speech in the file' : 'Bahasa ucapan di file'}</label>
            <select id="ws-lang" value={fileLang} onChange={(e) => setFileLang(e.target.value as Lang)}>
              <option value="en">English</option>
              <option value="id">Bahasa Indonesia</option>
            </select>
          </div>
        </div>

        <fieldset className="task-checks">
          <legend>{en ? 'Practice tasks to include' : 'Soal latihan yang disertakan'}</legend>
          {TASKS.map((t, i) => (
            <label key={t.id} className="check">
              <input
                type="checkbox"
                checked={picked.includes(t.id)}
                onChange={(e) => setPicked((p) => (e.target.checked ? [...p, t.id] : p.filter((x) => x !== t.id)))}
              />
              <span>
                {i + 1}. {en ? t.promptEn : t.promptId} <code>{t.startRaw}</code>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="field" style={{ marginTop: 'var(--space-4)' }}>
          <label htmlFor="ws-custom">
            {en ? 'Add your own (one per line, optional)' : 'Tambahkan soal sendiri (satu per baris, opsional)'}
          </label>
          <textarea
            id="ws-custom"
            rows={4}
            value={custom}
            placeholder={'3x - 5 = 10\n2(x + 4) - x'}
            aria-describedby="ws-custom-help ws-custom-errors"
            onChange={(e) => setCustom(e.target.value)}
          />
          <p id="ws-custom-help" className="note" style={{ margin: 0 }}>
            {en
              ? 'With “=” and one variable it becomes a “solve” task; without “=” it becomes “simplify”. Typed text only — no photos, so no misread exponents.'
              : 'Dengan “=” dan satu variabel menjadi soal “tentukan nilai”; tanpa “=” menjadi “sederhanakan”. Hanya teks ketikan — tanpa foto, jadi tak ada pangkat yang salah baca.'}
          </p>
          <div id="ws-custom-errors">
            {customResult.errors.map((er) => (
              <p key={er.line} className="status bad" style={{ margin: 'var(--space-1) 0' }}>
                <IconAlert /> {en ? `Line ${er.line}: ${er.en}` : `Baris ${er.line}: ${er.id}`}
              </p>
            ))}
            {customResult.tasks.length > 0 && (
              <>
                <p className="status ok" style={{ margin: 'var(--space-1) 0' }}>
                  <IconCheck /> {en ? `${customResult.tasks.length} of your lines added.` : `${customResult.tasks.length} baris milikmu ditambahkan.`}
                </p>
                <ul className="custom-previews" aria-label={en ? 'Preview of your lines' : 'Pratinjau baris milikmu'}>
                  {customResult.tasks.map((t) => {
                    const p = parse(t.startRaw)
                    if (!p.ok) return null
                    const spoken = speak(p.ast!, { lang: fileLang, verbosity: settings.verbosity })
                    return (
                      <li key={t.id} className="custom-preview-item">
                        <MathView className="math-inline" mathml={p.mathml!} hidden />
                        <span className="custom-preview-speech" lang={fileLang}>
                          {spoken}
                        </span>
                        <button type="button" className="btn btn-quiet btn-small" onClick={() => say(spoken, fileLang)}>
                          <IconPlay /> {en ? 'Play' : 'Putar'}
                          <span className="visually-hidden"> {t.startRaw}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="panel" aria-labelledby="ws-get">
        <h2 id="ws-get">{en ? '2. Get the file' : '2. Ambil filenya'}</h2>
        <div className="kpi" aria-live="off">
          <div>
            <strong>{formatKB(built.sizeBytes, settings.lang)}</strong> {en ? 'file size (measured)' : 'ukuran file (terukur)'}
          </div>
          <div>
            <strong>{tasks.length}</strong> {en ? 'tasks' : 'soal'}
          </div>
          <div>
            <strong>0</strong> {en ? 'internet needed' : 'internet dibutuhkan'}
          </div>
        </div>
        <div className="btn-row" style={{ marginTop: 'var(--space-4)' }}>
          <button type="button" className="btn btn-primary" onClick={download} disabled={tasks.length === 0}>
            <IconDownload /> {en ? `Download ${fileName}` : `Unduh ${fileName}`}
          </button>
          <button type="button" className="btn btn-quiet" onClick={preview} disabled={tasks.length === 0}>
            {en ? 'Preview in a new tab' : 'Pratinjau di tab baru'}
          </button>
        </div>
        {tasks.length === 0 && (
          <p className="status bad" style={{ marginTop: 'var(--space-3)' }}>
            <IconAlert /> {en ? 'Choose at least one task.' : 'Pilih minimal satu soal.'}
          </p>
        )}
        <p className="notice" style={{ marginTop: 'var(--space-4)' }}>
          <IconInfo />
          <span>
            {en
              ? 'Inside: the worksheet, the ClearEq engine and the interface — no fonts, images or scripts from the internet. Settings and work stay on the device that opens it.'
              : 'Isinya: lembar kerja, engine ClearEq, dan antarmuka — tanpa font, gambar, atau skrip dari internet. Pengaturan dan hasil kerja tetap di perangkat yang membukanya.'}
          </span>
        </p>
      </section>
    </div>
  )
}
