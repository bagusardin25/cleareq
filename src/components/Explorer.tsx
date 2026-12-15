// The structure explorer: MathML slate + reading band + transcript + ARIA tree + on-screen buttons.
// Keyboard (on the slate in self-voicing mode, or inside the tree): ↓ in · ↑ out · → next · ← previous · Home whole · Space repeat · O overview · V verbosity.
// Focus moves through tree items, so a screen reader announces each part itself; buttons and slate keys announce via say().
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { breadcrumb, describe, getNode, move, overview, parse, speak, type Lang, type MathNode, type MoveAction } from '../engine'
import { useSettings } from '../settings'
import { MathView } from './MathView'
import { IconDown, IconHome, IconLeft, IconMap, IconRepeat, IconRight, IconUp } from '../icons'

const EDGE = {
  en: { top: 'Top: the whole equation.', bottom: 'No smaller part here.', start: 'This is the first part.', end: 'This is the last part.' },
  id: { top: 'Puncak: seluruh persamaan.', bottom: 'Tidak ada bagian yang lebih kecil.', start: 'Ini bagian pertama.', end: 'Ini bagian terakhir.' },
}

const ROLE_SHORT: Record<Lang, Record<string, string>> = {
  en: {
    lhs: 'Left side', rhs: 'Right side', side: 'Side', term: 'Term', factor: 'Factor', numerator: 'Numerator',
    denominator: 'Denominator', base: 'Base', exponent: 'Exponent', radicand: 'Inside root', inner: 'In parens',
    operand: 'Negated', dividend: 'Dividend', divisor: 'Divisor', whole: 'Whole',
  },
  id: {
    lhs: 'Ruas kiri', rhs: 'Ruas kanan', side: 'Ruas', term: 'Suku', factor: 'Faktor', numerator: 'Pembilang',
    denominator: 'Penyebut', base: 'Basis', exponent: 'Eksponen', radicand: 'Dalam akar', inner: 'Dalam kurung',
    operand: 'Setelah negatif', dividend: 'Yang dibagi', divisor: 'Pembagi', whole: 'Seluruhnya',
  },
}

interface Props {
  raw: string
  /** Visible heading, e.g. "Explore the equation". */
  title: string
  /** Where this equation comes from, e.g. "Task 1 · start line". */
  source?: string
}

const wide = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 64rem)').matches

export function Explorer({ raw, title, source }: Props) {
  const { settings, update, say, voice } = useSettings()
  const en = settings.lang === 'en'
  const opts = useMemo(() => ({ lang: settings.lang, verbosity: settings.verbosity }), [settings.lang, settings.verbosity])
  const parsed = useMemo(() => parse(raw), [raw])
  const root = parsed.ok ? parsed.ast! : undefined
  const [current, setCurrent] = useState('r')
  const [transcript, setTranscript] = useState<{ where: string; said: string }>({ where: '', said: '' })
  const treeRef = useRef<HTMLUListElement>(null)
  const focusAfterMove = useRef(false)
  // The outline is long on small screens: collapsed there by default, always open for screen-reader users.
  const [outlineOpen, setOutlineOpen] = useState(() => wide() || settings.mode === 'screenreader')
  useEffect(() => {
    if (settings.mode === 'screenreader') setOutlineOpen(true)
  }, [settings.mode])

  // A new equation starts at the top.
  useEffect(() => {
    setCurrent('r')
    if (root) setTranscript({ where: breadcrumb(root, 'r', opts), said: speak(root, opts) })
  }, [raw]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the transcript in the chosen language/verbosity.
  useEffect(() => {
    if (root && getNode(root, current)) setTranscript({ where: breadcrumb(root, current, opts), said: speak(getNode(root, current)!, opts) })
  }, [opts]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!focusAfterMove.current) return
    focusAfterMove.current = false
    treeRef.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(current)}"]`)?.focus()
  }, [current])

  if (!root) {
    return (
      <section className="panel" aria-label={title}>
        <h2>{title}</h2>
        <p className="notice">{settings.lang === 'id' ? parsed.errorId : parsed.error}</p>
      </section>
    )
  }

  function show(id: string, viaFocus: boolean) {
    const d = describe(root!, id, opts)
    setTranscript({ where: d.breadcrumb, said: d.text })
    // In the tree, focus already makes a screen reader announce the item: only self-voicing speaks.
    if (viaFocus) voice(`${d.breadcrumb}. ${d.text}`)
    else say(`${d.breadcrumb}. ${d.text}`)
  }

  function act(action: MoveAction | 'repeat' | 'overview', fromTree: boolean) {
    if (action === 'repeat') return show(current, false)
    if (action === 'overview') {
      const text = overview(getNode(root!, current)!, opts)
      setTranscript({ where: en ? 'Overview' : 'Ringkasan', said: text })
      return say(text)
    }
    const res = move(root!, current, action)
    if (!res.moved) {
      const msg = EDGE[settings.lang][res.boundary ?? 'top']
      setTranscript((t) => ({ ...t, where: msg }))
      return say(msg)
    }
    focusAfterMove.current = fromTree
    setCurrent(res.nextId)
    show(res.nextId, fromTree)
  }

  function handleKeys(e: KeyboardEvent, fromTree: boolean) {
    const map: Record<string, MoveAction | 'repeat' | 'overview'> = {
      ArrowDown: 'in', ArrowUp: 'out', ArrowRight: 'next', ArrowLeft: 'prev', Home: 'root', ' ': 'repeat', o: 'overview', O: 'overview',
    }
    if (e.key === 'v' || e.key === 'V') {
      e.preventDefault()
      const verbosity = settings.verbosity === 'verbose' ? 'brief' : 'verbose'
      update({ verbosity })
      say(verbosity === 'verbose' ? (en ? 'Verbose' : 'Lengkap') : en ? 'Brief' : 'Ringkas')
      return
    }
    const a = map[e.key]
    if (!a) return
    e.preventDefault()
    act(a, fromTree)
  }

  function selectFromSlate(id: string) {
    if (!getNode(root!, id)) return
    setCurrent(id)
    show(id, false)
  }

  function renderItem(n: MathNode, level: number, setsize: number, pos: number) {
    const isCurrent = n.id === current
    const roles = ROLE_SHORT[settings.lang]
    const d = describe(root!, n.id, opts)
    return (
      <li key={n.id} role="none">
        <div
          role="treeitem"
          data-node-id={n.id}
          aria-level={level}
          aria-setsize={setsize}
          aria-posinset={pos}
          aria-expanded={n.children.length ? true : undefined}
          tabIndex={isCurrent ? 0 : -1}
          className={`row${isCurrent ? ' is-current' : ''}`}
          onFocus={(e) => {
            if (e.target !== e.currentTarget) return
            if (n.id !== current) {
              setCurrent(n.id)
              setTranscript({ where: d.breadcrumb, said: d.text })
            }
          }}
          onClick={(e) => {
            e.stopPropagation()
            setCurrent(n.id)
            show(n.id, false)
          }}
        >
          <span className="visually-hidden">{d.breadcrumb}: </span>
          <span className="role-chip" aria-hidden="true">
            {n.role ? roles[n.role] ?? n.role : roles.whole}
          </span>{' '}
          <span>{d.text}</span>
        </div>
        {n.children.length > 0 && <ul role="group">{n.children.map((c, i) => renderItem(c, level + 1, n.children.length, i + 1))}</ul>}
      </li>
    )
  }

  const selfMode = settings.mode === 'self'
  return (
    <section className="panel" aria-labelledby="explorer-title">
      <div className="panel-head">
        <h2 id="explorer-title">{title}</h2>
        {source && <span className="source-chip">{source}</span>}
      </div>
      {/* At the top level the band would cover everything and say nothing: it appears once you move in.
          In self-voicing mode, clicking any part selects it and arrow keys work directly on the slate;
          in screen-reader mode the MathML stays native without trapping browse-mode arrows. */}
      <MathView
        className={`slate${selfMode ? ' is-interactive' : ''}`}
        mathml={parsed.mathml!}
        currentId={current === 'r' ? undefined : current}
        label={
          selfMode
            ? en
              ? 'Equation — click a part or use arrow keys to explore'
              : 'Persamaan — klik bagian atau gunakan tombol panah untuk menjelajah'
            : en
              ? 'Equation'
              : 'Persamaan'
        }
        describedBy={selfMode ? 'explorer-keys' : undefined}
        tabIndex={selfMode ? 0 : undefined}
        onSelectNode={selectFromSlate}
        onKeyDown={selfMode ? (e) => handleKeys(e, false) : undefined}
      />
      <div className="transcript">
        <span className="where">{transcript.where}</span>
        <span className="said">{transcript.said}</span>
      </div>

      <div className="navpad" role="group" aria-label={en ? 'Move through the equation' : 'Jelajahi persamaan'}>
        <button type="button" className="btn btn-quiet" onClick={() => act('out', false)}>
          <IconUp /> {en ? 'Out' : 'Keluar'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => act('in', false)}>
          <IconDown /> {en ? 'In' : 'Masuk'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => act('prev', false)}>
          <IconLeft /> {en ? 'Previous' : 'Sebelumnya'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => act('next', false)}>
          <IconRight /> {en ? 'Next' : 'Berikutnya'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => act('root', false)}>
          <IconHome /> {en ? 'Whole' : 'Seluruhnya'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => act('repeat', false)}>
          <IconRepeat /> {en ? 'Repeat' : 'Ulangi'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => act('overview', false)}>
          <IconMap /> {en ? 'Overview' : 'Ringkasan'}
        </button>
      </div>

      <p id="explorer-keys" className="keys">
        {selfMode
          ? en
            ? 'Click any part or focus the equation:'
            : 'Klik bagian mana pun atau fokuskan persamaan:'
          : en
            ? 'In the structure outline:'
            : 'Di dalam kerangka struktur:'}{' '}
        <kbd>↓</kbd> {en ? 'in' : 'masuk'} · <kbd>↑</kbd> {en ? 'out' : 'keluar'} · <kbd>→</kbd> {en ? 'next' : 'berikutnya'} · <kbd>←</kbd>{' '}
        {en ? 'previous' : 'sebelumnya'} · <kbd>Home</kbd> · <kbd>Space</kbd> {en ? 'repeat' : 'ulangi'} · <kbd>O</kbd> {en ? 'overview' : 'ringkasan'} ·{' '}
        <kbd>V</kbd> {en ? 'verbose/brief' : 'lengkap/ringkas'}
      </p>

      <div className="outline">
        <div className="outline-head">
          <h3 id="outline-title">{en ? 'Structure outline' : 'Kerangka struktur'}</h3>
          <button
            type="button"
            className="btn btn-quiet btn-small"
            aria-expanded={outlineOpen}
            aria-controls="outline-body"
            onClick={() => setOutlineOpen((o) => !o)}
          >
            {outlineOpen ? (en ? 'Hide' : 'Sembunyikan') : en ? 'Show' : 'Tampilkan'}
            <span className="visually-hidden"> {en ? 'structure outline' : 'kerangka struktur'}</span>
          </button>
        </div>
        <div id="outline-body" hidden={!outlineOpen}>
          <ul ref={treeRef} role="tree" aria-labelledby="outline-title" onKeyDown={(e) => handleKeys(e, true)}>
            {renderItem(root, 1, 1, 1)}
          </ul>
        </div>
      </div>
    </section>
  )
}
