// AST → text. toLinear: what a student would type (used for suggestions and round-trips).
// toOracle: fully parenthesised with explicit operators, for checking our evaluator against mathjs in tests.
import type { MathNode } from './types'
import { isAtomic } from './tree'

const REL_TEXT: Record<string, string> = { '=': '=', '<': '<', '>': '>', '≤': '<=', '≥': '>=' }

function wrap(n: MathNode): string {
  const t = toLinear(n)
  return isAtomic(n) || n.type === 'group' || n.type === 'sqrt' || n.type === 'pow' ? t : `(${t})`
}

export function toLinear(n: MathNode): string {
  switch (n.type) {
    case 'num':
      return n.value!
    case 'var':
      return n.value === 'π' ? 'pi' : n.value!
    case 'add':
      return n.children.map((c, i) => (i === 0 ? toLinear(c) : `${n.ops![i - 1] === '+' ? '+' : '-'}${toLinear(c)}`)).join('')
    case 'mul': {
      let out = ''
      n.children.forEach((c, i) => {
        const t = wrapFactor(c)
        if (i === 0) out = t
        else if (n.ops![i - 1] === 'times' || /^[0-9.]/.test(t)) out += `*${t}`
        // Keep letters apart ("l n", not "ln") so a product never re-reads as a function name.
        else if (/[a-zA-Z]$/.test(out) && /^[a-zA-Z]/.test(t)) out += ` ${t}`
        else out += t
      })
      return out
    }
    case 'relation':
      return n.children.map((c, i) => (i === 0 ? toLinear(c) : ` ${REL_TEXT[n.ops![i - 1] as string]} ${toLinear(c)}`)).join('')
    case 'div':
      return `${wrap(n.children[0])}÷${wrap(n.children[1])}`
    case 'frac':
      return `${wrap(n.children[0])}/${wrap(n.children[1])}`
    case 'pow': {
      const base = n.children[0]
      // (x^2)^3 must keep its parentheses: x^2^3 would re-read as x^(2^3).
      const b = base.type === 'pow' ? `(${toLinear(base)})` : wrap(base)
      return `${b}^${wrap(n.children[1])}`
    }
    case 'sqrt':
      return `sqrt(${toLinear(n.children[0])})`
    case 'group':
      return n.value === '[' ? `[${toLinear(n.children[0])}]` : `(${toLinear(n.children[0])})`
    case 'neg':
      return `-${wrap(n.children[0])}`
  }
}

function wrapFactor(n: MathNode): string {
  // Inside a product, fractions and sums need parentheses to keep their meaning.
  return n.type === 'add' || n.type === 'frac' || n.type === 'div' || n.type === 'neg' || n.type === 'relation' ? `(${toLinear(n)})` : toLinear(n)
}

export function toOracle(n: MathNode): string {
  const o = toOracle
  switch (n.type) {
    case 'num':
      return n.value!
    case 'var':
      return n.value === 'π' ? 'pi' : n.value!
    case 'add':
      return `(${n.children.map((c, i) => (i === 0 ? o(c) : `${n.ops![i - 1]}${o(c)}`)).join('')})`
    case 'mul':
      return `(${n.children.map(o).join('*')})`
    case 'frac':
    case 'div':
      return `((${o(n.children[0])})/(${o(n.children[1])}))`
    case 'pow':
      return `((${o(n.children[0])})^(${o(n.children[1])}))`
    case 'sqrt':
      return `sqrt(${o(n.children[0])})`
    case 'group':
      return `(${o(n.children[0])})`
    case 'neg':
      return `(-(${o(n.children[0])}))`
    case 'relation':
      return n.children.map(o).join(' == ')
  }
}
