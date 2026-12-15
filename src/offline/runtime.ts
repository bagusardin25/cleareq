// ClearEq offline runtime (PRD v2 M5): a dependency-free page embedded in one downloadable HTML file.
// Same engine as the website; same output rules: "Speak for me" uses the device voice, "I use a screen reader"
// stays silent and announces through one live region. No network requests.
import { checkStep, describe, getNode, move, nextHint, overview, parse, speak } from '../engine'
import type { Lang, MathNode, MoveAction, StepCheck, Task, Verbosity } from '../engine'
import { OFFLINE_CSS } from './style'

export interface OfflineData {
  title: string
  lang: Lang
  createdOn: string
  tasks: Task[]
}

declare global {
  interface Window {
    __CLEAREQ__?: OfflineData
  }
}

type Mode = 'self' | 'screenreader'
interface Line {
  raw: string
  status: 'start' | 'equivalent' | 'solved'
}

const T = {
  en: {
    sub: 'Works without internet. Nothing you type leaves this device.',
    output: 'Output', self: 'Speak for me', sr: 'I use a screen reader', speech: 'Speech', detail: 'Detail', verbose: 'Verbose', brief: 'Brief',
    tasks: 'Tasks', task: 'Task', structure: 'Structure', lines: 'Your lines', start: 'Start', line: 'Line',
    out: 'Out', in: 'In', prev: 'Previous', next: 'Next', whole: 'Whole', repeat: 'Repeat', overview: 'Overview',
    readBack: 'Read back', hint: 'Hint', hintTitle: 'Hint for the next step', check: 'Check step', youWrote: 'You wrote', empty: 'Type the next line first.', move: 'Move through the equation',
    top: 'Top: the whole equation.', bottom: 'No smaller part here.', first: 'This is the first part.', last: 'This is the last part.',
    keys: 'In the structure: ↓ in · ↑ out · → next · ← previous · Home · Space repeat · O overview · Esc stop voice',
    help: 'Type like a calculator: x^2, (x+3)/(x-1), sqrt(x), 2.5', skip: 'Skip to the task', equation: 'Equation',
    footer: 'Made with ClearEq — rule-based, no AI, no account, no tracking.', solved: 'Solved', equivalent: 'Equivalent',
    saveWork: 'Save my work (.txt)', saved: 'Your work was saved as a text file.',
  },
  id: {
    sub: 'Berfungsi tanpa internet. Apa pun yang kamu ketik tidak keluar dari perangkat ini.',
    output: 'Keluaran', self: 'Bacakan untukku', sr: 'Saya pakai screen reader', speech: 'Bahasa ucapan', detail: 'Detail', verbose: 'Lengkap', brief: 'Ringkas',
    tasks: 'Soal', task: 'Soal', structure: 'Struktur', lines: 'Baris-barismu', start: 'Awal', line: 'Baris',
    out: 'Keluar', in: 'Masuk', prev: 'Sebelumnya', next: 'Berikutnya', whole: 'Seluruhnya', repeat: 'Ulangi', overview: 'Ringkasan',
    readBack: 'Bacakan', hint: 'Petunjuk', hintTitle: 'Petunjuk langkah berikutnya', check: 'Cek langkah', youWrote: 'Kamu menulis', empty: 'Ketik baris berikutnya dulu.', move: 'Jelajahi persamaan',
    top: 'Puncak: seluruh persamaan.', bottom: 'Tidak ada bagian yang lebih kecil.', first: 'Ini bagian pertama.', last: 'Ini bagian terakhir.',
    keys: 'Di dalam struktur: ↓ masuk · ↑ keluar · → berikutnya · ← sebelumnya · Home · Space ulangi · O ringkasan · Esc hentikan suara',
    help: 'Ketik seperti di kalkulator: x^2, (x+3)/(x-1), sqrt(x), 2,5', skip: 'Langsung ke soal', equation: 'Persamaan',
    footer: 'Dibuat dengan ClearEq — berbasis aturan, tanpa AI, tanpa akun, tanpa pelacakan.', solved: 'Selesai', equivalent: 'Setara',
    saveWork: 'Simpan hasil kerja (.txt)', saved: 'Hasil kerjamu disimpan sebagai file teks.',
  },
}

const data: OfflineData = window.__CLEAREQ__ ?? { title: 'ClearEq', lang: 'en', createdOn: '', tasks: [] }
const store = (() => {
  try {
    return JSON.parse(localStorage.getItem('cleareq.offline') ?? '{}') as Partial<{ mode: Mode; lang: Lang; verbosity: Verbosity }>
  } catch {
    return {}
  }
})()
const state = {
  mode: (store.mode ?? 'self') as Mode,
  lang: (store.lang ?? data.lang) as Lang,
  verbosity: (store.verbosity ?? 'verbose') as Verbosity,
  task: 0,
  current: 'r',
  lines: [] as Line[],
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const $ = <E extends HTMLElement>(sel: string) => document.querySelector(sel) as E
const opts = () => ({ lang: state.lang, verbosity: state.verbosity })
const t = () => T[state.lang]

function save() {
  try {
    localStorage.setItem('cleareq.offline', JSON.stringify({ mode: state.mode, lang: state.lang, verbosity: state.verbosity }))
  } catch {
    /* storage blocked: settings just won't persist */
  }
}

function voice(text: string) {
  if (state.mode !== 'self' || !('speechSynthesis' in window) || !text) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = state.lang === 'id' ? 'id-ID' : 'en-US'
  speechSynthesis.speak(u)
}
let liveTick = 0
function say(text: string) {
  if (state.mode === 'self') return voice(text)
  const live = $('#live')
  const id = ++liveTick
  live.textContent = ''
  setTimeout(() => {
    if (id === liveTick) live.textContent = text
  }, 60)
}

function currentTask(): Task {
  return data.tasks[state.task]
}
function root(): MathNode | undefined {
  return parse(currentTask().startRaw).ast
}

function treeHtml(n: MathNode, level: number, size: number, pos: number): string {
  const d = describe(root()!, n.id, opts())
  const kids = n.children.length
    ? `<ul role="group">${n.children.map((c, i) => treeHtml(c, level + 1, n.children.length, i + 1)).join('')}</ul>`
    : ''
  return `<li role="none"><div class="row${n.id === state.current ? ' on' : ''}" role="treeitem" data-id="${n.id}" aria-level="${level}" aria-setsize="${size}" aria-posinset="${pos}"${
    kids ? ' aria-expanded="true"' : ''
  } tabindex="${n.id === state.current ? 0 : -1}"><span class="sr-only">${esc(d.breadcrumb)}: </span><span>${esc(d.text)}</span></div>${kids}</li>`
}

function linesHtml() {
  return state.lines
    .map((l, i) => {
      const p = parse(l.raw)
      const name = i === 0 ? t().start : `${t().line} ${i}`
      const tag = l.status === 'solved' ? ` · <strong class="ok">✓ ${t().solved}</strong>` : l.status === 'equivalent' ? ` · <strong class="ok">✓ ${t().equivalent}</strong>` : ''
      return `<li><span class="name">${name}${tag}</span><span aria-hidden="true">${p.mathml ?? esc(l.raw)}</span><span class="sr-only">${esc(
        p.ok ? speak(p.ast!, opts()) : l.raw,
      )}</span></li>`
    })
    .join('')
}

function render() {
  document.documentElement.lang = state.lang
  const task = currentTask()
  const r = parse(task.startRaw)
  const solved = state.lines[state.lines.length - 1]?.status === 'solved'
  $('#app').innerHTML = `
  <a class="skip" href="#task">${t().skip}</a>
  <header>
    <p class="brand">Clear<span>Eq</span> · offline</p>
    <h1>${esc(data.title)}</h1>
    <p class="sub">${t().sub}</p>
    <div class="settings">
      <fieldset><legend>${t().output}</legend>
        <label><input type="radio" name="mode" value="self"${state.mode === 'self' ? ' checked' : ''}> ${t().self}</label>
        <label><input type="radio" name="mode" value="screenreader"${state.mode === 'screenreader' ? ' checked' : ''}> ${t().sr}</label>
      </fieldset>
      <label>${t().speech} <select id="lang"><option value="en"${state.lang === 'en' ? ' selected' : ''}>English</option><option value="id"${
        state.lang === 'id' ? ' selected' : ''
      }>Bahasa Indonesia</option></select></label>
      <label>${t().detail} <select id="verb"><option value="verbose"${state.verbosity === 'verbose' ? ' selected' : ''}>${t().verbose}</option><option value="brief"${
        state.verbosity === 'brief' ? ' selected' : ''
      }>${t().brief}</option></select></label>
    </div>
  </header>
  <nav aria-label="${t().tasks}"><ol class="tasks">${data.tasks
    .map((x, i) => `<li><button type="button" data-task="${i}" aria-pressed="${i === state.task}">${t().task} ${i + 1}: <code>${esc(x.startRaw)}</code></button></li>`)
    .join('')}</ol></nav>
  <main id="task" tabindex="-1">
    <h2 id="task-title">${t().task} ${state.task + 1}: ${esc(state.lang === 'en' ? task.promptEn : task.promptId)}</h2>
    ${
      r.ok
        ? `<div class="slate${state.mode === 'self' ? ' interactive' : ''}" role="group" aria-label="${t().equation}"${state.mode === 'self' ? ' tabindex="0"' : ''}>${r.mathml}</div>
    <div class="transcript"><span class="where" id="where"></span><span class="said" id="said"></span></div>
    <div class="navpad" role="group" aria-label="${t().move}">
      ${(['out', 'in', 'prev', 'next', 'root', 'repeat', 'overview'] as const)
        .map((a) => `<button type="button" data-act="${a}">${a === 'root' ? t().whole : t()[a]}</button>`)
        .join('')}
    </div>
    <h3 id="tree-title">${t().structure}</h3>
    <ul role="tree" aria-labelledby="tree-title" id="tree">${treeHtml(r.ast!, 1, 1, 1)}</ul>
    <p class="note">${t().keys}</p>
    <h3>${t().lines}</h3>
    <ol class="lines" id="lines">${linesHtml()}</ol>
    ${
      solved
        ? ''
        : `<form id="form" novalidate>
      <label for="next-line">${t().line} ${state.lines.length}</label>
      <div class="row-in"><input id="next-line" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="help echo">
      <button type="button" id="readback">${t().readBack}</button><button type="button" id="hint">${t().hint}</button><button type="submit" class="primary">${t().check}</button></div>
      <p class="note" id="help">${t().help}</p>
      <p class="note" id="echo"></p>
    </form>`
    }
    <div id="feedback"></div>
    <div class="row-in" style="margin-top:.75rem"><button type="button" id="savework">${t().saveWork}</button></div>`
        : `<p class="bad">${esc(state.lang === 'id' ? r.errorId ?? '' : r.error ?? '')}</p>`
    }
  </main>
  <footer><p>${t().footer}${data.createdOn ? ` ${esc(data.createdOn)}` : ''}</p></footer>
  <div id="live" class="sr-only" aria-live="${state.mode === 'screenreader' ? 'polite' : 'off'}" aria-atomic="true"></div>`
  showNode(state.current, false, true)
}

function showNode(id: string, announce: boolean, quiet = false) {
  const rt = root()
  if (!rt) return
  const d = describe(rt, id, opts())
  $('#where').textContent = d.breadcrumb
  $('#said').textContent = d.text
  document.querySelectorAll('.slate .on').forEach((e) => e.classList.remove('on'))
  document.querySelector(`.slate [data-node-id="${CSS.escape(id)}"]`)?.classList.add('on')
  document.querySelectorAll<HTMLElement>('#tree [role="treeitem"]').forEach((e) => {
    e.tabIndex = e.dataset.id === id ? 0 : -1
    e.classList.toggle('on', e.dataset.id === id)
  })
  if (quiet) return
  if (announce) say(`${d.breadcrumb}. ${d.text}`)
  else voice(`${d.breadcrumb}. ${d.text}`)
}

function act(a: MoveAction | 'repeat' | 'overview', fromTree: boolean) {
  const rt = root()
  if (!rt) return
  if (a === 'repeat') return showNode(state.current, true)
  if (a === 'overview') {
    const text = overview(getNode(rt, state.current)!, opts())
    $('#said').textContent = text
    return say(text)
  }
  const res = move(rt, state.current, a)
  if (!res.moved) {
    const msg = { top: t().top, bottom: t().bottom, start: t().first, end: t().last }[res.boundary ?? 'top']
    $('#where').textContent = msg
    return say(msg)
  }
  state.current = res.nextId
  showNode(state.current, !fromTree)
  if (fromTree) document.querySelector<HTMLElement>(`#tree [data-id="${CSS.escape(state.current)}"]`)?.focus()
}

function feedback(r: StepCheck) {
  const tone = r.status === 'equivalent' || r.status === 'solved' ? 'ok' : r.status === 'not-equivalent' ? 'bad' : 'warn'
  $('#feedback').innerHTML = `<div class="fb ${tone}" tabindex="-1">${esc(r.message[state.lang])}</div>`
}

function saveWork() {
  const task = currentTask()
  const date = new Date().toISOString().slice(0, 10)
  const body = [
    `ClearEq — ${data.title} (${date})`,
    state.lang === 'en' ? task.promptEn : task.promptId,
    '',
    ...state.lines.flatMap((l, i) => {
      const p = parse(l.raw)
      const spoken = p.ok ? speak(p.ast!, opts()) : ''
      const tag = l.status === 'start' ? t().start : l.status === 'solved' ? t().solved : t().equivalent
      return [`${i === 0 ? t().start : `${t().line} ${i}`}: ${l.raw}   [${tag}]`, `  ${spoken}`]
    }),
    '',
    t().footer,
  ].join('\n')
  const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `cleareq-${task.id}-${date}.txt`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  say(t().saved)
}

function selectTask(i: number) {
  state.task = i
  state.current = 'r'
  state.lines = [{ raw: data.tasks[i].startRaw, status: 'start' }]
  render()
}

document.addEventListener('click', (e) => {
  const slateNode = (e.target as HTMLElement).closest<HTMLElement>('.slate [data-node-id]')
  if (slateNode) {
    const id = slateNode.getAttribute('data-node-id')!
    if (root() && getNode(root()!, id)) {
      state.current = id
      showNode(id, true)
      if (state.mode === 'self') $('.slate')?.focus()
    }
    return
  }
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-task],[data-act],#readback,#hint,#savework,[role="treeitem"]')
  if (!el) return
  if (el.dataset.task) {
    selectTask(Number(el.dataset.task))
    $('#task-title').setAttribute('tabindex', '-1')
    $('#task-title').focus()
    return
  }
  if (el.dataset.act) return act(el.dataset.act as MoveAction | 'repeat' | 'overview', false)
  if (el.id === 'savework') return saveWork()
  if (el.id === 'hint') {
    // One strategy for the next step, never the answer.
    const h = nextHint(state.lines[state.lines.length - 1].raw, currentTask())
    if (!h) return
    $('#feedback').innerHTML = `<div class="fb hint"><strong>${t().hintTitle}:</strong> ${esc(h[state.lang])}</div>`
    return say(`${t().hint}: ${h[state.lang]}`)
  }
  if (el.id === 'readback') {
    const raw = $<HTMLInputElement>('#next-line').value
    const p = parse(raw)
    return say(!raw.trim() ? t().empty : p.ok ? `${t().youWrote}: ${speak(p.ast!, opts())}` : state.lang === 'id' ? p.errorId ?? '' : p.error ?? '')
  }
  if (el.getAttribute('role') === 'treeitem') {
    e.stopPropagation()
    state.current = el.dataset.id!
    showNode(state.current, true)
  }
})

document.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement | HTMLSelectElement
  if (el.name === 'mode') state.mode = el.value as Mode
  else if (el.id === 'lang') state.lang = el.value as Lang
  else if (el.id === 'verb') state.verbosity = el.value as Verbosity
  else return
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  save()
  const focusId = el.id || `mode-${el.value}`
  render()
  ;(document.getElementById(focusId) ?? document.querySelector<HTMLElement>(`input[name="mode"][value="${state.mode}"]`))?.focus()
})

document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement
  if (el.id !== 'next-line') return
  const p = parse(el.value)
  $('#echo').textContent = !el.value.trim() ? '' : p.ok ? speak(p.ast!, opts()) : state.lang === 'id' ? p.errorId ?? '' : p.error ?? ''
})

document.addEventListener('submit', (e) => {
  e.preventDefault()
  const input = $<HTMLInputElement>('#next-line')
  const raw = input.value
  if (!raw.trim()) return say(t().empty)
  const r = checkStep(state.lines[state.lines.length - 1].raw, raw, currentTask())
  const p = parse(raw)
  say(`${p.ok ? `${t().youWrote}: ${speak(p.ast!, opts())}. ` : ''}${r.message[state.lang]}`)
  if (r.status === 'equivalent' || r.status === 'solved') {
    state.lines.push({ raw, status: r.status })
    render()
    feedback(r)
    if (r.status === 'solved') $('.fb')?.focus()
    else $<HTMLInputElement>('#next-line')?.focus()
  } else {
    feedback(r)
    input.focus()
  }
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && 'speechSynthesis' in window) speechSynthesis.cancel()
  const target = e.target as HTMLElement
  const item = target.closest?.('[role="treeitem"]')
  const onSlate = !item && state.mode === 'self' && target.classList?.contains('slate')
  if (!item && !onSlate) return
  const map: Record<string, MoveAction | 'repeat' | 'overview'> = {
    ArrowDown: 'in', ArrowUp: 'out', ArrowRight: 'next', ArrowLeft: 'prev', Home: 'root', ' ': 'repeat', o: 'overview', O: 'overview',
  }
  const a = map[e.key]
  if (!a) return
  e.preventDefault()
  act(a, Boolean(item))
})

document.addEventListener('focusin', (e) => {
  const el = (e.target as HTMLElement).closest?.('[role="treeitem"]') as HTMLElement | null
  if (el && el.dataset.id !== state.current) {
    state.current = el.dataset.id!
    showNode(state.current, false, true)
  }
})

document.head.insertAdjacentHTML('beforeend', `<style>${OFFLINE_CSS}</style>`)
if (data.tasks.length) selectTask(0)
else $('#app').textContent = 'This worksheet has no tasks.'
