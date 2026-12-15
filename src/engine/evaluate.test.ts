// mathjs is the oracle here (dev-only): our evaluator and precedence must agree with it.
import { describe, expect, it } from 'vitest'
import { evaluate as mathjs } from 'mathjs'
import { evaluate, parse, toLinear, toOracle } from './index'

const ast = (raw: string) => {
  const r = parse(raw)
  if (!r.ok) throw new Error(`parse failed for ${raw}: ${r.error}`)
  return r.ast!
}
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
const isFiniteReal = (v: unknown) => typeof v === 'number' && Number.isFinite(v)

const EXPRESSIONS = [
  'x^2+3x-1',
  '(x^2+3x)/(x-1)',
  'x+3/x-1',
  '2(x+3)-4x',
  '-x^2+2x',
  '(-x)^2',
  'sqrt(x+10)/2',
  'x^(1/2)',
  '2^-x',
  'a/b/c',
  'a/(b/c)',
  '3x y^2 - y/x',
  '(x+1)(x-1)',
  '6÷x+pi',
  'x^2^1',
  '1/2x',
  '\\frac{x+1}{x-2}+\\sqrt{x^2}',
]
const SCOPES = [
  { x: 2, y: 3, a: 7, b: 2, c: 5 },
  { x: -1.5, y: 0.5, a: -4, b: 3, c: -2 },
  { x: 1, y: -2, a: 1, b: 0, c: 3 },
  { x: -10, y: 4, a: 2.5, b: -1, c: 0.25 },
]

describe('evaluator agrees with mathjs on every expression and scope', () => {
  for (const raw of EXPRESSIONS) {
    it(raw, () => {
      const a = ast(raw)
      for (const scope of SCOPES) {
        const ours = evaluate(a, scope)
        let theirs: unknown
        try {
          theirs = mathjs(toOracle(a), { ...scope })
        } catch {
          theirs = undefined
        }
        if (ours === undefined) expect(isFiniteReal(theirs)).toBe(false)
        else {
          expect(isFiniteReal(theirs)).toBe(true)
          expect(close(ours, theirs as number)).toBe(true)
        }
      }
    })
  }
})

describe('parser precedence agrees with mathjs on explicit input', () => {
  it.each(['2+3*4', '2-3-4', '2^3^2', '-2^2', '8/4/2', '2*3^2', '(1+2)*(3-4)/5', 'sqrt(16)+2', '2*x^2+3*x-1', '3x^2', '-x+4'])(
    '%s',
    (raw) => {
      const scope = { x: 2.5 }
      expect(close(evaluate(ast(raw), scope)!, mathjs(raw, { ...scope }) as number)).toBe(true)
    },
  )
})

describe('linear printing keeps the value', () => {
  it.each(EXPRESSIONS)('%s', (raw) => {
    const a = ast(raw)
    const b = ast(toLinear(a))
    for (const scope of SCOPES) {
      const va = evaluate(a, scope)
      const vb = evaluate(b, scope)
      if (va === undefined) expect(vb).toBeUndefined()
      else expect(close(va, vb!)).toBe(true)
    }
  })
})

describe('domain guard', () => {
  it('returns undefined instead of Infinity or NaN', () => {
    expect(evaluate(ast('1/x'), { x: 0 })).toBeUndefined()
    expect(evaluate(ast('sqrt(x)'), { x: -1 })).toBeUndefined()
    expect(evaluate(ast('(-8)^(1/3)'), {})).toBeUndefined()
    expect(evaluate(ast('x+1'), {})).toBeUndefined()
    expect(evaluate(ast('x = 1'), { x: 1 })).toBeUndefined()
  })
})
