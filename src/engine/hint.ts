// Next-step hints, rule-based: they name one strategy for the line the learner is on, never the answer.
//  - solve-linear: clear fractions → open brackets → collect the variable on one side → move numbers → divide.
//  - simplify: open brackets (minus first) → split a fraction → collect like terms.
import type { MathNode, Task } from './types'
import { parse } from './parser'
import { collectVars } from './tree'
import { toLinear } from './print'
import { compareExpressions } from './checker'

export interface Hint {
  en: string
  id: string
}

interface SignedTerm {
  sign: 1 | -1
  node: MathNode
}

/** Top-level terms of a sum with their signs: "5 − (x + 2)" → [+5, −(x + 2)]. */
function terms(n: MathNode): SignedTerm[] {
  const one = (node: MathNode, sign: 1 | -1): SignedTerm =>
    node.type === 'neg' ? { sign: (sign * -1) as 1 | -1, node: node.children[0] } : { sign, node }
  if (n.type !== 'add') return [one(n, 1)]
  return n.children.map((c, i) => one(c, i === 0 || n.ops![i - 1] === '+' ? 1 : -1))
}

const has = (n: MathNode, v: string) => collectVars(n).has(v)
const show = (n: MathNode) => toLinear(n)

function walk(n: MathNode, visit: (n: MathNode) => void) {
  visit(n)
  n.children.forEach((c) => walk(c, visit))
}

/** A fraction with a plain number below the line, anywhere in the expression. */
function numericDenominator(n: MathNode): string | undefined {
  let found: string | undefined
  walk(n, (x) => {
    if (!found && x.type === 'frac' && x.children[1].type === 'num') found = x.children[1].value
  })
  return found
}

type Bracket = { kind: 'minus' } | { kind: 'times'; factor: string }
function bracket(n: MathNode): Bracket | undefined {
  let found: Bracket | undefined
  walk(n, (x) => {
    if (found) return
    if (x.type === 'add')
      x.children.forEach((c, i) => {
        if (!found && i > 0 && x.ops![i - 1] === '-' && c.type === 'group') found = { kind: 'minus' }
      })
    if (x.type === 'neg' && x.children[0].type === 'group') found = { kind: 'minus' }
    if (x.type === 'mul' && x.children.some((c) => c.type === 'group')) {
      const factor = x.children.filter((c) => c.type !== 'group').map(show).join('·') || '1'
      found = { kind: 'times', factor }
    }
  })
  return found
}

/** Coefficient-free "kind" of a term, so 3x and −x are alike and 4 and 7 are alike. */
function likeKey(n: MathNode): string {
  if (n.type === 'num') return '#'
  if (n.type === 'mul') {
    const rest = n.children.filter((c) => c.type !== 'num')
    return rest.length ? rest.map(show).sort().join('*') : '#'
  }
  return show(n)
}

function sayTerm(t: SignedTerm) {
  return show(t.node)
}

function solveHint(rel: MathNode): Hint {
  const [l, r] = rel.children
  const vars = [...collectVars(rel)]
  const v = vars[0] ?? 'x'

  const d = numericDenominator(rel)
  if (d)
    return {
      en: `Clear the fraction first: multiply both sides by ${d}.`,
      id: `Hilangkan pecahan dulu: kalikan kedua ruas dengan ${d}.`,
    }
  const b = bracket(rel)
  if (b?.kind === 'minus')
    return {
      en: 'Remove the brackets after the minus sign: every term inside changes sign.',
      id: 'Lepaskan kurung setelah tanda kurang: setiap suku di dalamnya berganti tanda.',
    }
  if (b?.kind === 'times')
    return {
      en: `Expand the brackets: multiply ${b.factor} by every term inside.`,
      id: `Jabarkan kurungnya: kalikan ${b.factor} dengan setiap suku di dalamnya.`,
    }
  if (has(l, v) && has(r, v)) {
    const t = terms(r).find((x) => has(x.node, v))!
    return t.sign === 1
      ? { en: `Get every ${v} on one side: subtract ${sayTerm(t)} from both sides.`, id: `Kumpulkan semua ${v} di satu ruas: kurangi kedua ruas dengan ${sayTerm(t)}.` }
      : { en: `Get every ${v} on one side: add ${sayTerm(t)} to both sides.`, id: `Kumpulkan semua ${v} di satu ruas: tambahkan ${sayTerm(t)} ke kedua ruas.` }
  }
  const side = has(l, v) ? l : r
  const other = side === l ? r : l
  const numbers = terms(side).filter((x) => !has(x.node, v))
  if (numbers.length) {
    const t = numbers[0]
    return t.sign === 1
      ? { en: `Move the number away from ${v}: subtract ${sayTerm(t)} from both sides.`, id: `Pindahkan angka dari ${v}: kurangi kedua ruas dengan ${sayTerm(t)}.` }
      : { en: `Move the number away from ${v}: add ${sayTerm(t)} to both sides.`, id: `Pindahkan angka dari ${v}: tambahkan ${sayTerm(t)} ke kedua ruas.` }
  }
  const varTerms = terms(side)
  if (varTerms.length > 1)
    return { en: `Combine the ${v} terms into one.`, id: `Gabungkan suku-suku ${v} menjadi satu.` }
  const only = varTerms[0]
  if (only.sign === -1 && only.node.type === 'var')
    return { en: 'Multiply both sides by −1.', id: 'Kalikan kedua ruas dengan −1.' }
  if (only.node.type === 'mul') {
    const k = only.node.children.filter((c) => c.type !== 'var').map(show).join('·')
    const coef = only.sign === -1 ? `−${k}` : k
    return { en: `Divide both sides by ${coef}.`, id: `Bagi kedua ruas dengan ${coef}.` }
  }
  if (only.node.type === 'frac' && only.node.children[1].type !== 'num')
    return { en: 'Clear the fraction: multiply both sides by its denominator.', id: 'Hilangkan pecahan: kalikan kedua ruas dengan penyebutnya.' }
  if (other.type !== 'num' && !(other.type === 'neg' && other.children[0].type === 'num'))
    return { en: 'Work out the number on the other side.', id: 'Hitung angka di ruas yang lain.' }
  return { en: `Solved: ${v} is on its own.`, id: `Selesai: ${v} sudah sendirian.` }
}

function simplifyHint(e: MathNode, task: Task): Hint {
  const b = bracket(e)
  if (b?.kind === 'minus')
    return {
      en: 'Remove the brackets after the minus sign: every term inside changes sign.',
      id: 'Lepaskan kurung setelah tanda kurang: setiap suku di dalamnya berganti tanda.',
    }
  if (b?.kind === 'times')
    return {
      en: `Expand the brackets: multiply ${b.factor} by every term inside.`,
      id: `Jabarkan kurungnya: kalikan ${b.factor} dengan setiap suku di dalamnya.`,
    }
  let split: string | undefined
  walk(e, (x) => {
    if (!split && x.type === 'frac' && x.children[0].type === 'add' && x.children[1].type !== 'add') split = show(x.children[1])
  })
  if (split)
    return {
      en: `Split the fraction: divide each term on top by ${split}.`,
      id: `Pecah pecahannya: bagi setiap suku di atas dengan ${split}.`,
    }
  const keys = terms(e).map((t) => likeKey(t.node))
  if (new Set(keys).size < keys.length) {
    const hasNumbers = keys.filter((k) => k === '#').length > 1
    return hasNumbers && keys.every((k) => k === '#')
      ? { en: 'Add the numbers together.', id: 'Jumlahkan angka-angkanya.' }
      : { en: 'Collect like terms: combine the terms with the same letter part, then the numbers.', id: 'Kumpulkan suku sejenis: gabungkan suku dengan huruf yang sama, lalu angka-angkanya.' }
  }
  const target = task.targetRaw ? parse(task.targetRaw) : undefined
  if (target?.ok && compareExpressions(target.ast!, e).equal)
    return { en: 'This is as simple as it gets.', id: 'Ini sudah bentuk paling sederhana.' }
  return { en: 'Look for a way to write it with fewer terms.', id: 'Cari cara menulisnya dengan suku yang lebih sedikit.' }
}

/** One strategy for the next step from `lineRaw` (the learner's latest accepted line). */
export function nextHint(lineRaw: string, task: Task): Hint | undefined {
  const p = parse(lineRaw)
  if (!p.ok) return undefined
  const ast = p.ast!
  if (task.kind === 'solve-linear') {
    if (ast.type !== 'relation' || ast.children.length !== 2) return undefined
    return solveHint(ast)
  }
  if (ast.type === 'relation') return undefined
  return simplifyHint(ast, task)
}
