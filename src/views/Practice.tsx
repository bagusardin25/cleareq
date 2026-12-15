// Practice: explore the equation's structure, then solve it step by step in the workpad.
import { useEffect, useState } from 'react'
import { TASKS } from '../data/content'
import { useSettings } from '../settings'
import { Explorer } from '../components/Explorer'
import { Workpad } from '../components/Workpad'

interface Props {
  /** An equation sent from the Before/After quiz, explored before any task. */
  incoming?: string | null
}

type ExploreSource = { kind: 'start' } | { kind: 'quiz' } | { kind: 'line'; lineNo: number }

const norm = (s: string) => s.replace(/\s+/g, '')

function findMatchingTask(raw?: string | null): number {
  if (!raw) return -1
  const target = norm(raw)
  return TASKS.findIndex((t) => norm(t.startRaw) === target)
}

export function Practice({ incoming }: Props) {
  const { settings, say } = useSettings()
  const en = settings.lang === 'en'
  const [taskIndex, setTaskIndex] = useState(() => {
    const match = findMatchingTask(incoming)
    return match >= 0 ? match : 0
  })
  const task = TASKS[taskIndex]
  const [explore, setExplore] = useState<{ raw: string; source: ExploreSource }>(() => {
    const match = findMatchingTask(incoming)
    if (match >= 0) return { raw: TASKS[match].startRaw, source: { kind: 'start' } }
    if (incoming) return { raw: incoming, source: { kind: 'quiz' } }
    return { raw: TASKS[0].startRaw, source: { kind: 'start' } }
  })

  useEffect(() => {
    if (!incoming) return
    const match = findMatchingTask(incoming)
    if (match >= 0) {
      setTaskIndex(match)
      setExplore({ raw: TASKS[match].startRaw, source: { kind: 'start' } })
    } else {
      setExplore({ raw: incoming, source: { kind: 'quiz' } })
    }
  }, [incoming])

  const sourceLabel =
    explore.source.kind === 'quiz'
      ? en
        ? 'From the quiz'
        : 'Dari kuis'
      : explore.source.kind === 'start'
        ? `${en ? 'Task' : 'Soal'} ${taskIndex + 1} · ${en ? 'start line' : 'baris awal'}`
        : `${en ? 'Task' : 'Soal'} ${taskIndex + 1} · ${en ? 'Line' : 'Baris'} ${explore.source.lineNo}`

  function pickTask(i: number) {
    setTaskIndex(i)
    setExplore({ raw: TASKS[i].startRaw, source: { kind: 'start' } })
    say(`${en ? 'Task' : 'Soal'} ${i + 1}: ${en ? TASKS[i].promptEn : TASKS[i].promptId}`)
  }

  return (
    <>
      <h1 id="view-title" tabIndex={-1}>
        {en ? 'Practice' : 'Latihan'}
      </h1>
      <p className="lede">
        {en
          ? 'Explore the equation part by part, then write your steps. Each line is read back and checked against the one before.'
          : 'Jelajahi persamaan bagian demi bagian, lalu tulis langkahmu. Setiap baris dibacakan ulang dan dicek terhadap baris sebelumnya.'}
      </p>

      <nav aria-label={en ? 'Practice tasks' : 'Soal latihan'}>
        <ul className="task-picker">
          {TASKS.map((t, i) => (
            <li key={t.id}>
              <button type="button" aria-pressed={i === taskIndex} onClick={() => pickTask(i)}>
                <span className="chip-kind">
                  {i + 1} · {t.kind === 'solve-linear' ? (en ? 'Solve' : 'Selesaikan') : en ? 'Simplify' : 'Sederhanakan'}
                </span>
                <code>{t.startRaw}</code>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="jump-row">
        <button
          type="button"
          className="link-btn"
          onClick={() => {
            const el = document.getElementById('next-line') ?? document.getElementById('workpad-title')
            el?.scrollIntoView({ block: 'center' })
            el?.focus()
          }}
        >
          {en ? 'Go to the workpad' : 'Ke lembar kerja'} ↓
        </button>
      </div>
      <div className="practice">
        <div>
          {explore.source.kind !== 'start' && (
            <div className="explore-banner note">
              <span>
                {explore.source.kind === 'quiz'
                  ? en
                    ? `Exploring the quiz equation (${explore.raw}). The workpad on the right is ready with Task ${taskIndex + 1}.`
                    : `Menjelajahi persamaan kuis (${explore.raw}). Lembar kerja di kanan siap untuk Soal ${taskIndex + 1}.`
                  : en
                    ? `Exploring Line ${explore.source.lineNo}: ${explore.raw}`
                    : `Menjelajahi Baris ${explore.source.lineNo}: ${explore.raw}`}
              </span>
              <button type="button" className="btn btn-quiet btn-small" onClick={() => setExplore({ raw: task.startRaw, source: { kind: 'start' } })}>
                {en ? `Switch explorer to task ${taskIndex + 1}` : `Pindah penjelajah ke soal ${taskIndex + 1}`}
              </button>
            </div>
          )}
          <Explorer raw={explore.raw} title={en ? 'Explore the equation' : 'Jelajahi persamaan'} source={sourceLabel} />
        </div>
        <Workpad
          task={task}
          onExplore={(raw, lineNo) => {
            setExplore({ raw, source: lineNo === 0 ? { kind: 'start' } : { kind: 'line', lineNo } })
            document.getElementById('explorer-title')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
            const label = lineNo === 0 ? (en ? 'Start' : 'Awal') : `${en ? 'Line' : 'Baris'} ${lineNo}`
            say(en ? `Exploring ${label}.` : `Menjelajahi ${label}.`)
          }}
          onNextTask={taskIndex < TASKS.length - 1 ? () => pickTask(taskIndex + 1) : undefined}
        />
      </div>
      <p className="note" style={{ marginTop: 'var(--space-4)' }}>
        {en ? 'Practice tasks are synthetic, written by the ClearEq team. Nothing you type leaves this device.' : 'Soal latihan buatan tim ClearEq (sintetis). Apa pun yang kamu ketik tidak keluar dari perangkat ini.'}
      </p>
    </>
  )
}
