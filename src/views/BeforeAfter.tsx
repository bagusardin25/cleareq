// Landing: the barrier in ten seconds. Hear a flat reading, guess the equation, then hear ClearEq's version.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { flatReading, parse, speak } from '../engine'
import { useSettings } from '../settings'
import { QUIZ, choicesFor } from '../data/content'
import { MathView } from '../components/MathView'
import { IconArrowNext, IconCheck, IconInfo, IconPlay, IconX } from '../icons'

interface Props {
  onExplore: (raw: string) => void
}

export function BeforeAfter({ onExplore }: Props) {
  const { settings, say, voice } = useSettings()
  const en = settings.lang === 'en'
  const opts = { lang: settings.lang, verbosity: 'verbose' as const }
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState({ right: 0, done: 0 })
  const revealRef = useRef<HTMLHeadingElement>(null)
  const beforeRef = useRef<HTMLHeadingElement>(null)
  const justAdvanced = useRef(false)

  // After a guess, take keyboard and screen-reader users straight to the answer.
  useEffect(() => {
    if (submitted) revealRef.current?.focus()
  }, [submitted])

  // After advancing to the next question, move focus back to step 1 instead of dropping it when the button unmounts.
  useEffect(() => {
    if (!justAdvanced.current) return
    justAdvanced.current = false
    beforeRef.current?.focus()
  }, [index])

  const item = QUIZ[index]
  const choices = useMemo(() => choicesFor(item), [item])
  const correctAst = parse(item.correct).ast!
  const flat = flatReading(correctAst, settings.lang)
  const clear = speak(correctAst, opts)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!picked) {
      say(en ? 'Choose one of the three equations first, or show the answer.' : 'Pilih salah satu dari tiga persamaan dulu, atau tampilkan jawabannya.')
      return
    }
    const right = picked === item.correct
    setSubmitted(true)
    setScore((s) => ({ right: s.right + (right ? 1 : 0), done: s.done + 1 }))
    // Focus moves to the answer (announced by screen readers); the voice speaks only in self-voicing mode.
    voice(
      (right ? (en ? 'Correct — but it was a guess: ' : 'Benar — tapi itu tebakan: ') : en ? 'Not that one. ' : 'Bukan yang itu. ') +
        (en ? 'Read flat, all three sound the same. ClearEq reads the right one as: ' : 'Dibaca datar, ketiganya terdengar sama. ClearEq membaca yang benar sebagai: ') +
        clear,
    )
  }

  function reveal() {
    setSubmitted(true)
    voice((en ? 'ClearEq reads the right one as: ' : 'ClearEq membaca yang benar sebagai: ') + clear)
  }

  function next() {
    justAdvanced.current = true
    setIndex((i) => (i + 1) % QUIZ.length)
    setPicked(null)
    setSubmitted(false)
  }

  return (
    <>
      <h1 id="view-title" tabIndex={-1}>
        {en ? 'Listen, then guess: which equation is it?' : 'Dengarkan, lalu tebak: persamaan yang mana?'}
      </h1>
      <p className="lede">
        {en
          ? 'ClearEq reads algebra aloud with its structure, lets blind and low-vision students explore it part by part, and checks each step they write.'
          : 'ClearEq membacakan aljabar beserta strukturnya, membiarkan siswa tunanetra dan low vision menjelajahinya bagian demi bagian, dan mengecek setiap langkah yang mereka tulis.'}
      </p>
      <p className="proof-line">
        <IconCheck />
        <span>
          {en
            ? 'Tested: in 13 sets of look-alike equations, ClearEq never reads two the same way, in English or Indonesian.'
            : 'Teruji: di 13 kelompok persamaan mirip, ClearEq tak pernah membaca dua di antaranya dengan cara sama, dalam Bahasa Inggris maupun Indonesia.'}{' '}
          <a href="#/evidence">{en ? 'See the evidence' : 'Lihat buktinya'}</a>
        </span>
      </p>

      <div className="quiz">
        <section className="panel panel-flat" aria-labelledby="before-title">
          <div className="eyebrow">
            <span className="step-num" aria-hidden="true">1</span>
            {en ? 'Before · listen' : 'Sebelum · dengarkan'}
            <span className="badge">
              <IconInfo /> {en ? 'Simulated flat reading' : 'Simulasi bacaan datar'}
            </span>
          </div>
          <h2 id="before-title" ref={beforeRef} tabIndex={-1}>{en ? 'When structure is lost, a worksheet reads:' : 'Saat struktur hilang, lembar kerja terbaca:'}</h2>
          <blockquote className="flat-reading" lang={settings.lang} tabIndex={-1} id="flat-reading">
            “{flat}”
          </blockquote>
          <div className="btn-row" style={{ marginTop: 'var(--space-3)' }}>
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (settings.mode === 'self') say(flat)
                else document.getElementById('flat-reading')?.focus()
              }}
            >
              <IconPlay /> {en ? 'Play the flat reading' : 'Putar bacaan datar'}
            </button>
          </div>
          <p className="note" style={{ marginTop: 'var(--space-3)' }}>
            {en
              ? 'Simulated: fraction bars and superscripts go silent. Our real NVDA recording of a Word-made PDF will replace it.'
              : 'Simulasi: garis pecahan dan superskrip tak terucap. Rekaman NVDA nyata dari PDF buatan Word akan menggantikannya.'}
          </p>
        </section>

        <section className="panel panel-primary" aria-labelledby="guess-title">
          <div className="eyebrow">
            <span className="step-num" aria-hidden="true">2</span>
            {en ? 'Guess' : 'Tebak'}
          </div>
          <p className="quiz-count">{en ? `Question ${index + 1} of ${QUIZ.length}` : `Soal ${index + 1} dari ${QUIZ.length}`}</p>
          <ol className="progress-dots" aria-hidden="true">
            {QUIZ.map((q, i) => (
              <li key={q.id} aria-current={i === index ? 'step' : undefined} className={i < index ? 'done' : undefined} />
            ))}
          </ol>
          <form onSubmit={submit}>
            <fieldset>
              <legend>
                <h2 id="guess-title" style={{ marginBottom: 0 }}>
                  {en ? 'Your guess' : 'Tebakanmu'}
                </h2>
              </legend>
              <div className="choices">
                {choices.map((c, i) => {
                  const p = parse(c)
                  const isRight = c === item.correct
                  const cls = submitted ? (isRight ? 'choice is-correct' : c === picked ? 'choice is-wrong' : 'choice') : 'choice'
                  return (
                    <label key={c} className={cls}>
                      <input type="radio" name={`q-${item.id}`} value={c} checked={picked === c} disabled={submitted} onChange={() => setPicked(c)} />
                      <span className="visually-hidden">
                        {en ? `Option ${i + 1}: ` : `Pilihan ${i + 1}: `}
                        {speak(p.ast!, opts)}
                      </span>
                      <MathView className="math-inline" mathml={p.mathml!} hidden />
                      {submitted && isRight && (
                        <span className="choice-mark ok">
                          <IconCheck /> {en ? 'This one' : 'Yang ini'}
                        </span>
                      )}
                      {submitted && !isRight && c === picked && (
                        <span className="choice-mark bad">
                          <IconX /> {en ? 'Your pick' : 'Pilihanmu'}
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>
            </fieldset>
            {!submitted && (
              <div className="btn-row">
                <button type="submit" className="btn btn-primary">
                  {en ? 'Check my guess' : 'Cek tebakanku'}
                </button>
                <button type="button" className="link-btn" onClick={reveal}>
                  {en ? 'Just show me the answer' : 'Langsung tunjukkan jawabannya'}
                </button>
              </div>
            )}
          </form>

          {submitted && (
            <div className="reveal">
              <div className="eyebrow">
                <span className="step-num" aria-hidden="true">3</span>
                {en ? 'After · compare' : 'Sesudah · bandingkan'}
              </div>
              <h2 ref={revealRef} tabIndex={-1}>
                {picked ? (picked === item.correct ? (en ? 'Right — but it was a guess. ' : 'Benar — tapi itu tebakan. ') : en ? 'Not that one. ' : 'Bukan yang itu. ') : ''}
                {en ? 'After: how ClearEq reads it' : 'Sesudah: cara ClearEq membacanya'}
              </h2>
              <p>
                {en
                  ? 'Read flat, all three choices give the same words. ClearEq marks where each part starts and ends:'
                  : 'Dibaca datar, ketiga pilihan menghasilkan kata yang sama. ClearEq menandai awal dan akhir tiap bagian:'}
              </p>
              <div className="transcript" style={{ marginBottom: 'var(--space-3)' }}>
                <span className="said" lang={settings.lang}>
                  {clear}
                </span>
              </div>
              <div className="btn-row">
                <button type="button" className="btn" onClick={() => say(clear)}>
                  <IconPlay /> {en ? 'Hear ClearEq' : 'Dengar ClearEq'}
                </button>
                <button type="button" className="btn btn-primary" onClick={() => onExplore(item.correct)}>
                  {en ? 'Explore this equation' : 'Jelajahi persamaan ini'} <IconArrowNext />
                </button>
                <button type="button" className="btn btn-quiet" onClick={next}>
                  {en ? 'Next question' : 'Soal berikutnya'}
                </button>
              </div>
              <p className="note" style={{ marginTop: 'var(--space-3)' }}>
                {en ? `This session: ${score.right} of ${score.done} guessed right. Kept on this device only.` : `Sesi ini: ${score.right} dari ${score.done} benar. Hanya tersimpan di perangkat ini.`}
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
