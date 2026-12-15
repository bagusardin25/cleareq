// Step-by-step workpad: every typed line is read back with its structure, then checked against the previous line.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { checkStep, nextHint, parse, speak, type Hint, type StepCheck, type Task } from '../engine'
import { useSettings } from '../settings'
import { MathView } from './MathView'
import { IconAlert, IconBulb, IconCheck, IconDownload, IconPlay, IconX } from '../icons'

interface Line {
  raw: string
  note: string
  status: 'start' | 'equivalent' | 'solved'
}

interface Props {
  task: Task
  onExplore: (raw: string, lineNo: number) => void
  onNextTask?: () => void
}

export function Workpad({ task, onExplore, onNextTask }: Props) {
  const { settings, say } = useSettings()
  const en = settings.lang === 'en'
  const opts = { lang: settings.lang, verbosity: settings.verbosity }
  const [lines, setLines] = useState<Line[]>([{ raw: task.startRaw, note: '', status: 'start' }])
  const [input, setInput] = useState('')
  const [result, setResult] = useState<StepCheck | null>(null)
  // A hint names one strategy for the next step — never the answer. Counted for the learner's own record.
  const [hint, setHint] = useState<Hint | null>(null)
  const [hintsUsed, setHintsUsed] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const justSolved = useRef(false)

  useEffect(() => {
    setLines([{ raw: task.startRaw, note: '', status: 'start' }])
    setHint(null)
    setHintsUsed(0)
    setInput('')
    setResult(null)
    justSolved.current = false
  }, [task])

  const live = useMemo(() => (input.trim() ? parse(input) : null), [input])
  const solved = lines[lines.length - 1].status === 'solved'
  const last = lines[lines.length - 1].raw

  // When a problem is solved, the input form unmounts: move focus to the feedback box instead of dropping it to body.
  useEffect(() => {
    if (!solved || !justSolved.current) return
    justSolved.current = false
    feedbackRef.current?.focus()
  }, [solved])

  function check(e?: FormEvent) {
    e?.preventDefault()
    if (!input.trim()) {
      const msg = en ? 'Type the next line first.' : 'Ketik baris berikutnya dulu.'
      setResult({ status: 'invalid', message: { en: msg, id: msg } })
      say(msg)
      inputRef.current?.focus()
      return
    }
    const r = checkStep(last, input, task)
    setResult(r)
    setHint(null)
    const echo = live?.ok ? `${en ? 'You wrote' : 'Kamu menulis'}: ${speak(live.ast!, opts)}. ` : ''
    say(echo + r.message[settings.lang])
    if (r.status === 'equivalent' || r.status === 'solved') {
      if (r.status === 'solved') justSolved.current = true
      setLines((ls) => [...ls, { raw: input, note: '', status: r.status as Line['status'] }])
      setInput('')
    }
    if (r.status !== 'solved') inputRef.current?.focus()
  }

  function showHint() {
    const h = nextHint(lines[lines.length - 1].raw, task)
    if (!h) return
    setHint(h)
    setHintsUsed((n) => n + 1)
    say(`${en ? 'Hint' : 'Petunjuk'}: ${h[settings.lang]}`)
  }

  function readBack() {
    if (!input.trim()) return say(en ? 'The line is empty.' : 'Barisnya masih kosong.')
    if (live?.ok) say(`${en ? 'You wrote' : 'Kamu menulis'}: ${speak(live.ast!, opts)}`)
    else if (live) say(settings.lang === 'id' ? live.errorId ?? '' : live.error ?? '')
  }

  function useSuggestion() {
    if (!result?.suggestion) return
    setInput(result.suggestion)
    inputRef.current?.focus()
  }

  function exportWork() {
    const date = new Date().toISOString().slice(0, 10)
    const body = [
      `ClearEq — my work (${date})`,
      `${en ? task.promptEn : task.promptId}`,
      '',
      ...lines.flatMap((l, i) => {
        const p = parse(l.raw)
        const spoken = p.ok ? speak(p.ast!, opts) : ''
        const tag = l.status === 'start' ? (en ? 'start' : 'awal') : l.status === 'solved' ? (en ? 'solved' : 'selesai') : en ? 'equivalent' : 'setara'
        return [`${i === 0 ? (en ? 'Start' : 'Awal') : `${en ? 'Line' : 'Baris'} ${i}`}: ${l.raw}   [${tag}]`, `  ${spoken}`, ...(l.note ? [`  ${en ? 'Note' : 'Catatan'}: ${l.note}`] : [])]
      }),
      '',
      `${en ? 'Hints used' : 'Petunjuk dipakai'}: ${hintsUsed}`,
      en ? 'Made with ClearEq. No account; this file stays on your device.' : 'Dibuat dengan ClearEq. Tanpa akun; file ini tetap di perangkatmu.',
    ].join('\n')
    const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `cleareq-${task.id}-${date}.txt`
    a.click()
    URL.revokeObjectURL(url)
    say(en ? 'Your work was saved as a text file.' : 'Hasil kerjamu disimpan sebagai file teks.')
  }

  const tone = !result ? null : result.status === 'equivalent' || result.status === 'solved' ? 'ok' : result.status === 'not-equivalent' ? 'bad' : 'neutral'
  const title = !result
    ? ''
    : {
        equivalent: en ? 'Equivalent' : 'Setara',
        solved: en ? 'Solved' : 'Selesai',
        'not-equivalent': en ? 'Not equivalent' : 'Tidak setara',
        invalid: en ? 'Cannot read this line' : 'Baris tidak terbaca',
        'out-of-scope': en ? 'Outside ClearEq’s scope' : 'Di luar cakupan ClearEq',
      }[result.status]

  return (
    <section className="panel" aria-labelledby="workpad-title">
      <h2 id="workpad-title" tabIndex={-1}>
        {en ? 'Workpad' : 'Lembar kerja'}
      </h2>
      <p className="note">{en ? task.promptEn : task.promptId} {en ? 'Write one step per line.' : 'Tulis satu langkah per baris.'}</p>

      <ol className="lines" aria-label={en ? 'Your lines' : 'Baris-barismu'}>
        {lines.map((l, i) => {
          const p = parse(l.raw)
          const spoken = p.ok ? speak(p.ast!, opts) : l.raw
          const name = i === 0 ? (en ? 'Start' : 'Awal') : `${en ? 'Line' : 'Baris'} ${i}`
          return (
            <li key={i} className="line">
              <span className="line-no">{name}</span>
              <span className="line-math">
                {p.ok ? <MathView className="math-inline" mathml={p.mathml!} hidden /> : l.raw}
                <span className="visually-hidden">{spoken}</span>
              </span>
              <span className="btn-row">
                {l.status === 'solved' && (
                  <span className="status ok">
                    <IconCheck /> {en ? 'Solved' : 'Selesai'}
                  </span>
                )}
                {l.status === 'equivalent' && (
                  <span className="status ok">
                    <IconCheck /> {en ? 'Equivalent' : 'Setara'}
                  </span>
                )}
                <button type="button" className="btn btn-quiet" onClick={() => onExplore(l.raw, i)}>
                  {en ? 'Explore' : 'Jelajahi'} <span className="visually-hidden">{name}</span>
                </button>
              </span>
              {i > 0 && (
                <span className="line-note">
                  <label className="visually-hidden" htmlFor={`note-${i}`}>
                    {en ? `Note for ${name}` : `Catatan untuk ${name}`}
                  </label>
                  <input
                    id={`note-${i}`}
                    type="text"
                    placeholder={en ? 'Why this step? (optional)' : 'Kenapa langkah ini? (opsional)'}
                    value={l.note}
                    style={{ fontFamily: 'var(--font)', fontSize: 'var(--step--1)', minHeight: 44 }}
                    onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                  />
                </span>
              )}
            </li>
          )
        })}
      </ol>

      {!solved ? (
        <form onSubmit={check} noValidate>
          <label htmlFor="next-line" style={{ fontWeight: 700, display: 'block', marginBottom: 'var(--space-2)' }}>
            {en ? `Line ${lines.length}` : `Baris ${lines.length}`}
          </label>
          <div className="input-row">
            <input
              ref={inputRef}
              id="next-line"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={input}
              aria-describedby="next-line-help next-line-echo"
              aria-invalid={live && !live.ok ? true : undefined}
              placeholder={en ? 'Type your next step' : 'Ketik langkah berikutnya'}
              onChange={(e) => {
                setInput(e.target.value)
                if (result?.status !== 'equivalent' && result?.status !== 'solved') setResult(null)
              }}
            />
            <button type="button" className="btn" onClick={readBack}>
              <IconPlay /> {en ? 'Read back' : 'Bacakan'}
            </button>
            <button type="button" className="btn" onClick={showHint}>
              <IconBulb /> {en ? 'Hint' : 'Petunjuk'}
            </button>
            <button type="submit" className="btn btn-primary">
              <IconCheck /> {en ? 'Check step' : 'Cek langkah'}
            </button>
          </div>
          {live?.ok && (
            <div className="preview" aria-hidden="true">
              <span className="preview-label">{en ? 'Looks like' : 'Tampilannya'}</span>
              <MathView mathml={live.mathml!} />
            </div>
          )}
          <p id="next-line-help" className="note" style={{ marginTop: 'var(--space-2)' }}>
            {en ? 'Type like a calculator: ' : 'Ketik seperti di kalkulator: '}
            <code>x^2</code>, <code>(x+3)/(x-1)</code>, <code>sqrt(x)</code>, <code>2,5</code> {en ? 'or' : 'atau'} <code>2.5</code>.
          </p>
          <p id="next-line-echo" className="echo">
            {live?.ok && (
              <>
                {en ? 'Reads as: ' : 'Terbaca: '}
                <strong>{speak(live.ast!, opts)}</strong>
              </>
            )}
            {live && !live.ok && <span>{settings.lang === 'id' ? live.errorId : live.error}</span>}
          </p>
        </form>
      ) : (
        <div className="btn-row">
          {onNextTask && (
            <button type="button" className="btn btn-primary" onClick={onNextTask}>
              {en ? 'Next task' : 'Soal berikutnya'}
            </button>
          )}
        </div>
      )}

      {hint && !solved && (
        <div className="feedback hint">
          <div className="feedback-title">
            <IconBulb /> {en ? 'Hint for the next step' : 'Petunjuk langkah berikutnya'}
          </div>
          <div>{hint[settings.lang]}</div>
        </div>
      )}

      {result && tone && (
        <div ref={feedbackRef} tabIndex={-1} className={`feedback ${tone}`}>
          <div className="feedback-title">
            {tone === 'ok' ? <IconCheck /> : tone === 'bad' ? <IconX /> : <IconAlert />}
            {title}
          </div>
          <div>{result.message[settings.lang]}</div>
          {result.suggestion && (
            <div>
              <button type="button" className="btn btn-quiet" onClick={useSuggestion}>
                {en ? 'Use' : 'Pakai'} <code>{result.suggestion}</code>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="btn-row" style={{ marginTop: 'var(--space-4)' }}>
        <button type="button" className="btn btn-quiet" onClick={exportWork}>
          <IconDownload /> {en ? 'Save my work (.txt)' : 'Simpan hasil kerja (.txt)'}
        </button>
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            setLines([{ raw: task.startRaw, note: '', status: 'start' }])
            setHint(null)
            setHintsUsed(0)
            setInput('')
            setResult(null)
            say(en ? 'Workpad cleared.' : 'Lembar kerja dikosongkan.')
          }}
        >
          {en ? 'Start over' : 'Mulai lagi'}
        </button>
      </div>
    </section>
  )
}
