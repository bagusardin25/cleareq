// Step checker for two task kinds (PRD v2 §8):
//  - 'simplify': the new line must have the same value as the previous one at every test point.
//  - 'solve-linear': the new equation must have the same solution as the previous one.
// When a step is wrong, it says so with a number the learner can check ("At x = 2 …"),
// plus one of two specific diagnostics when the mistake matches a known pattern.
import type { Counterexample, DiagnosticCode, Lang, MathNode, StepCheck, Task } from './types'
import { parse } from './parser'
import { evaluate } from './evaluate'
import { collectVars, size } from './tree'

// Deterministic test values: friendly integers first, so the first counterexample is easy to hear.
const SAMPLE_VALUES = [2, 3, -1, 5, -2, 0.5, 7, -3.5, 1.25, 11]
const MIN_VALID_POINTS = 5

function close(a: number, b: number) {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
}

export function fmt(n: number, lang: Lang): string {
  const s = Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(4)))
  return lang === 'id' ? s.replace('.', ',') : s
}

interface Comparison {
  equal: boolean
  validPoints: number
  counterexample?: Counterexample
}

export function compareExpressions(a: MathNode, b: MathNode): Comparison {
  const vars = [...collectVars(a, collectVars(b))].sort()
  let valid = 0
  let counterexample: Counterexample | undefined
  for (let k = 0; k < SAMPLE_VALUES.length; k++) {
    const at: Record<string, number> = {}
    vars.forEach((v, i) => (at[v] = SAMPLE_VALUES[(k + i * 3) % SAMPLE_VALUES.length]))
    const va = evaluate(a, at)
    const vb = evaluate(b, at)
    if (va === undefined || vb === undefined) continue
    valid++
    if (!close(va, vb) && !counterexample) counterexample = { at, prev: va, curr: vb, kind: 'value' }
  }
  return { equal: !counterexample && valid >= MIN_VALID_POINTS, validPoints: valid, counterexample }
}

type Solution = { kind: 'one'; x: number } | { kind: 'all' } | { kind: 'none' } | { kind: 'nonlinear' } | { kind: 'undefined' }

/** Solves lhs = rhs when lhs − rhs is linear in the single variable `v`. */
export function solveLinear(rel: MathNode, v: string): Solution {
  if (rel.type !== 'relation' || rel.children.length !== 2 || rel.ops![0] !== '=') return { kind: 'nonlinear' }
  const [l, r] = rel.children
  const f = (x: number) => {
    const a = evaluate(l, { [v]: x })
    const b = evaluate(r, { [v]: x })
    return a === undefined || b === undefined ? undefined : a - b
  }
  const pts = [0, 1, 2, 3, 5, -1, 7]
  const vals: [number, number][] = []
  for (const x of pts) {
    const y = f(x)
    if (y !== undefined) vals.push([x, y])
    if (vals.length === 3) break
  }
  if (vals.length < 3) return { kind: 'undefined' }
  const [[x0, y0], [x1, y1], [x2, y2]] = vals
  const s1 = (y1 - y0) / (x1 - x0)
  const s2 = (y2 - y1) / (x2 - x1)
  if (!close(s1, s2)) return { kind: 'nonlinear' }
  if (close(s1, 0)) return close(y0, 0) ? { kind: 'all' } : { kind: 'none' }
  return { kind: 'one', x: x0 - y0 / s1 }
}

function sameSolution(a: Solution, b: Solution) {
  if (a.kind === 'one' && b.kind === 'one') return close(a.x, b.x)
  return a.kind === b.kind && (a.kind === 'all' || a.kind === 'none')
}

// ---------- Diagnostic 1: a slash without parentheses ----------

function topLevelIndexes(s: string, chars: string): number[] {
  const out: number[] = []
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if ('([{'.includes(c)) depth++
    else if (')]}'.includes(c)) depth--
    else if (depth === 0 && chars.includes(c)) out.push(i)
  }
  return out
}

function wrapSideFraction(side: string): string | null {
  const slashes = topLevelIndexes(side, '/')
  if (slashes.length !== 1) return null
  const left = side.slice(0, slashes[0]).trim()
  const right = side.slice(slashes[0] + 1).trim()
  const hasTopLevelSum = (s: string) => topLevelIndexes(s, '+-−').some((i) => i > 0)
  if (!hasTopLevelSum(left) && !hasTopLevelSum(right)) return null
  return `(${left})/(${right})`
}

/** "x+3/x-1" → "(x+3)/(x-1)"; works on each side of an equation. Returns null if nothing to wrap. */
export function addFractionParens(raw: string): string | null {
  const rels = topLevelIndexes(raw, '=<>≤≥')
  const cuts = [-1, ...rels, raw.length]
  let changed = false
  let out = ''
  for (let k = 0; k < cuts.length - 1; k++) {
    const side = raw.slice(cuts[k] + 1, cuts[k + 1])
    const wrapped = wrapSideFraction(side)
    if (wrapped) changed = true
    out += (wrapped ?? side.trim()) + (k < cuts.length - 2 ? raw[cuts[k + 1]] : '')
  }
  return changed ? out : null
}

// ---------- Diagnostic 2: minus before parentheses ----------

/** All versions of `n` where one "a − (b + c)" was opened WITHOUT changing the inner signs: "a − b + c". */
export function minusMistakeVariants(n: MathNode): MathNode[] {
  const out: MathNode[] = []
  if (n.type === 'add') {
    n.children.forEach((c, i) => {
      if (i === 0 || n.ops![i - 1] !== '-' || c.type !== 'group' || c.children[0].type !== 'add') return
      const inner = c.children[0]
      out.push({
        ...n,
        children: [...n.children.slice(0, i), ...inner.children, ...n.children.slice(i + 1)],
        ops: [...n.ops!.slice(0, i - 1), '-', ...inner.ops!, ...n.ops!.slice(i)],
      })
    })
  }
  n.children.forEach((c, i) => {
    for (const v of minusMistakeVariants(c)) out.push({ ...n, children: n.children.map((x, j) => (j === i ? v : x)) })
  })
  return out
}

// ---------- Messages ----------

function varList(at: Record<string, number>, lang: Lang) {
  return Object.entries(at)
    .map(([k, v]) => `${k} = ${fmt(v, lang)}`)
    .join(', ')
}

function solutionText(s: Solution, v: string, lang: Lang) {
  if (s.kind === 'one') return `${v} = ${fmt(s.x, lang)}`
  if (s.kind === 'all') return lang === 'en' ? `every ${v}` : `setiap ${v}`
  return lang === 'en' ? 'no value' : 'tidak ada nilai'
}

const DIAG: Record<DiagnosticCode, (sugg: string | undefined) => { en: string; id: string }> = {
  'fraction-needs-parentheses': (sugg) => ({
    en: ` Did you mean ${sugg}? Without parentheses, only the term right next to the slash is in the fraction.`,
    id: ` Maksudmu ${sugg}? Tanpa kurung, hanya suku yang menempel pada garis miring yang masuk ke pecahan.`,
  }),
  'minus-before-parentheses': () => ({
    en: ' When you remove parentheses after a minus sign, every term inside changes sign: −(x + 2) = −x − 2.',
    id: ' Saat melepas kurung setelah tanda kurang, setiap suku di dalamnya berganti tanda: −(x + 2) = −x − 2.',
  }),
}

// ---------- Main entry ----------

export function checkStep(prevRaw: string, currRaw: string, task: Task): StepCheck {
  const c = parse(currRaw)
  if (!c.ok) {
    return {
      status: c.outOfScopeToken ? 'out-of-scope' : 'invalid',
      message: { en: c.error ?? 'I could not read this line.', id: c.errorId ?? 'Baris ini tidak bisa dibaca.' },
    }
  }
  const p = parse(prevRaw)
  if (!p.ok) return { status: 'invalid', message: { en: 'The previous line cannot be read.', id: 'Baris sebelumnya tidak bisa dibaca.' } }
  const prev = p.ast!
  const curr = c.ast!

  if (task.kind === 'simplify') {
    if (curr.type === 'relation')
      return {
        status: 'out-of-scope',
        message: { en: 'This task expects an expression, not an equation. Remove the “=”.', id: 'Tugas ini meminta ekspresi, bukan persamaan. Hapus tanda “=”.' },
      }
    const cmp = compareExpressions(prev, curr)
    if (cmp.validPoints < MIN_VALID_POINTS && !cmp.counterexample)
      return { status: 'invalid', message: { en: 'I cannot check this line: it is undefined at most test values.', id: 'Baris ini tidak bisa dicek: nilainya tak terdefinisi di sebagian besar nilai uji.' } }
    if (cmp.equal) {
      const target = task.targetRaw ? parse(task.targetRaw) : undefined
      const solved = !!target?.ok && compareExpressions(target.ast!, curr).equal && size(curr) <= size(target.ast!)
      return solved
        ? { status: 'solved', message: { en: 'Equivalent, and as simple as the target form. Solved!', id: 'Setara, dan sudah sesederhana bentuk target. Selesai!' } }
        : { status: 'equivalent', message: { en: 'Equivalent to the previous line. Keep going.', id: 'Setara dengan baris sebelumnya. Lanjutkan.' } }
    }
    const ce = cmp.counterexample!
    let diagnostic: DiagnosticCode | undefined
    let suggestion: string | undefined
    const alt = addFractionParens(currRaw)
    if (alt) {
      const pa = parse(alt)
      if (pa.ok && compareExpressions(prev, pa.ast!).equal) {
        diagnostic = 'fraction-needs-parentheses'
        suggestion = alt
      }
    }
    if (!diagnostic && minusMistakeVariants(prev).some((v) => compareExpressions(v, curr).equal)) diagnostic = 'minus-before-parentheses'
    const d = diagnostic ? DIAG[diagnostic](suggestion) : { en: '', id: '' }
    return {
      status: 'not-equivalent',
      counterexample: ce,
      diagnostic,
      suggestion,
      message: {
        en: `Not equivalent. At ${varList(ce.at, 'en')}, the previous line equals ${fmt(ce.prev, 'en')}, but this line equals ${fmt(ce.curr, 'en')}.${d.en}`,
        id: `Tidak setara. Di ${varList(ce.at, 'id')}, baris sebelumnya bernilai ${fmt(ce.prev, 'id')}, tetapi baris ini bernilai ${fmt(ce.curr, 'id')}.${d.id}`,
      },
    }
  }

  // solve-linear
  const vars = [...collectVars(prev, collectVars(curr))]
  if (vars.length !== 1)
    return {
      status: 'out-of-scope',
      message: { en: 'The checker handles equations with exactly one variable.', id: 'Pemeriksa ini menangani persamaan dengan tepat satu variabel.' },
    }
  const v = vars[0]
  if (curr.type !== 'relation' || curr.ops!.length !== 1 || curr.ops![0] !== '=')
    return {
      status: 'invalid',
      message: { en: `Write the whole equation, for example ${v} = 4.`, id: `Tulis persamaan lengkapnya, misalnya ${v} = 4.` },
    }
  const sp = solveLinear(prev, v)
  const sc = solveLinear(curr, v)
  if (sp.kind === 'nonlinear' || sc.kind === 'nonlinear' || sp.kind === 'undefined' || sc.kind === 'undefined')
    return {
      status: 'out-of-scope',
      message: { en: 'The checker handles linear equations in one variable only.', id: 'Pemeriksa ini hanya menangani persamaan linear satu variabel.' },
    }
  if (sameSolution(sp, sc)) {
    const [l, r] = curr.children
    const isolated = (l.type === 'var' && collectVars(r).size === 0) || (r.type === 'var' && collectVars(l).size === 0)
    return isolated && sc.kind === 'one'
      ? { status: 'solved', message: { en: `Solved: ${v} = ${fmt(sc.x, 'en')}.`, id: `Selesai: ${v} = ${fmt(sc.x, 'id')}.` } }
      : { status: 'equivalent', message: { en: 'Same solution as the previous line. Keep going.', id: 'Solusinya sama dengan baris sebelumnya. Lanjutkan.' } }
  }
  let diagnostic: DiagnosticCode | undefined
  let suggestion: string | undefined
  const alt = addFractionParens(currRaw)
  if (alt) {
    const pa = parse(alt)
    if (pa.ok && sameSolution(sp, solveLinear(pa.ast!, v))) {
      diagnostic = 'fraction-needs-parentheses'
      suggestion = alt
    }
  }
  if (!diagnostic && minusMistakeVariants(prev).some((m) => sameSolution(solveLinear(m, v), sc))) diagnostic = 'minus-before-parentheses'
  const d = diagnostic ? DIAG[diagnostic](suggestion) : { en: '', id: '' }
  const counterexample: Counterexample | undefined =
    sp.kind === 'one' && sc.kind === 'one' ? { at: { [v]: sp.x }, prev: sp.x, curr: sc.x, kind: 'solution' } : undefined
  return {
    status: 'not-equivalent',
    counterexample,
    diagnostic,
    suggestion,
    message: {
      en: `Not equivalent. The previous line is true for ${solutionText(sp, v, 'en')}, but this line is true for ${solutionText(sc, v, 'en')}.${d.en}`,
      id: `Tidak setara. Baris sebelumnya benar untuk ${solutionText(sp, v, 'id')}, tetapi baris ini benar untuk ${solutionText(sc, v, 'id')}.${d.id}`,
    },
  }
}

