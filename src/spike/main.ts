// Day-1 assistive-technology spike (PRD v2 M0). Plain TypeScript on purpose: it tests the engine's
// MathML, an ARIA tree and live announcements in NVDA and TalkBack before the real UI is designed.
import { breadcrumb, describe as describeNode, getNode, move, overview, parse, speak } from '../engine'
import type { Lang, MathNode, MoveAction, SpeechOptions, Verbosity } from '../engine'

const SAMPLES = ['(x^2+3x)/(x-1) = 2', 'x+3/x-1', '2(x+3) - 4 = 10', 'sqrt(x+1) + x^(n+1)', '-x^2 + 5x <= 6']

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const eqSel = $<HTMLSelectElement>('eq')
const langSel = $<HTMLSelectElement>('lang')
const verbSel = $<HTMLSelectElement>('verb')
const modeSel = $<HTMLSelectElement>('mode')
const mathEl = $<HTMLDivElement>('mathml')
const treeEl = $<HTMLUListElement>('tree')
const liveEl = $<HTMLDivElement>('live')
const txEl = $<HTMLDivElement>('tx')

let root: MathNode
let current = 'r'

const opts = (): SpeechOptions => ({ lang: langSel.value as Lang, verbosity: verbSel.value as Verbosity })
const selfVoicing = () => modeSel.value === 'self'

function voice(text: string) {
  if (!selfVoicing() || !('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = opts().lang === 'id' ? 'id-ID' : 'en-US'
  speechSynthesis.speak(u)
}

/** Announce through the live region (screen-reader mode) or the synthetic voice (self-voicing mode). */
function say(text: string) {
  liveEl.textContent = text
  txEl.textContent = text
  voice(text)
}

function highlight(id: string) {
  mathEl.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl'))
  mathEl.querySelector(`[data-node-id="${CSS.escape(id)}"]`)?.classList.add('hl')
}

function itemLabel(id: string) {
  const d = describeNode(root, id, opts())
  return `${d.breadcrumb}: ${d.text}`
}

function buildTree(n: MathNode, level: number, siblings: number, pos: number): HTMLLIElement {
  const li = document.createElement('li')
  li.setAttribute('role', 'treeitem')
  li.id = `t-${n.id}`
  li.dataset.nodeId = n.id
  li.setAttribute('aria-level', String(level))
  li.setAttribute('aria-setsize', String(siblings))
  li.setAttribute('aria-posinset', String(pos))
  li.setAttribute('aria-label', itemLabel(n.id))
  li.tabIndex = n.id === current ? 0 : -1
  const text = document.createElement('span')
  text.textContent = speak(n, opts())
  text.setAttribute('aria-hidden', 'true')
  li.append(text)
  if (n.children.length) {
    li.setAttribute('aria-expanded', 'true')
    const ul = document.createElement('ul')
    ul.setAttribute('role', 'group')
    n.children.forEach((c, i) => ul.append(buildTree(c, level + 1, n.children.length, i + 1)))
    li.append(ul)
  }
  return li
}

function render() {
  const r = parse(eqSel.value)
  if (!r.ok) {
    mathEl.textContent = r.error ?? ''
    return
  }
  root = r.ast!
  if (!getNode(root, current)) current = 'r'
  mathEl.innerHTML = r.mathml!
  treeEl.replaceChildren(buildTree(root, 1, 1, 1))
  highlight(current)
}

const BOUNDARY: Record<Lang, Record<string, string>> = {
  en: { top: 'Top: whole equation.', bottom: 'No smaller part.', start: 'First part.', end: 'Last part.' },
  id: { top: 'Puncak: seluruh persamaan.', bottom: 'Tidak ada bagian lebih kecil.', start: 'Bagian pertama.', end: 'Bagian terakhir.' },
}

function act(action: MoveAction | 'repeat' | 'overview', focusTree: boolean) {
  if (action === 'repeat') return say(itemLabel(current))
  if (action === 'overview') return say(overview(getNode(root, current)!, opts()))
  const res = move(root, current, action)
  if (!res.moved) return say(BOUNDARY[opts().lang][res.boundary ?? 'top'] + ' ' + breadcrumb(root, current, opts()))
  current = res.nextId
  treeEl.querySelectorAll('[role="treeitem"]').forEach((e) => ((e as HTMLElement).tabIndex = -1))
  const item = document.getElementById(`t-${current}`)!
  item.tabIndex = 0
  highlight(current)
  if (focusTree) {
    // Moving focus makes the screen reader announce the item's label; don't also use the live region.
    item.focus()
    txEl.textContent = itemLabel(current)
    voice(itemLabel(current))
  } else say(itemLabel(current))
}

const KEYS: Record<string, MoveAction | 'repeat' | 'overview'> = {
  ArrowDown: 'in', ArrowUp: 'out', ArrowRight: 'next', ArrowLeft: 'prev', Home: 'root', ' ': 'repeat', o: 'overview', O: 'overview',
}

treeEl.addEventListener('keydown', (e) => {
  if (e.key === 'v' || e.key === 'V') {
    verbSel.value = verbSel.value === 'verbose' ? 'brief' : 'verbose'
    render()
    document.getElementById(`t-${current}`)?.focus()
    say(verbSel.value)
    e.preventDefault()
    return
  }
  const a = KEYS[e.key]
  if (!a) return
  e.preventDefault()
  act(a, true)
})
treeEl.addEventListener('focusin', (e) => {
  const id = (e.target as HTMLElement).dataset.nodeId
  if (id) {
    current = id
    highlight(id)
  }
})

document.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) =>
  b.addEventListener('click', () => act(b.dataset.act as MoveAction | 'repeat' | 'overview', false)),
)

// In screen-reader mode the live region announces; in self-voicing mode it stays visual only (no double speech).
function syncLiveRegion() {
  liveEl.setAttribute('aria-live', selfVoicing() ? 'off' : 'polite')
}

for (const s of SAMPLES) eqSel.append(new Option(s, s))
eqSel.addEventListener('change', () => {
  current = 'r'
  render()
})
langSel.addEventListener('change', render)
verbSel.addEventListener('change', render)
modeSel.addEventListener('change', syncLiveRegion)
syncLiveRegion()
render()
