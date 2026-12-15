import { describe, expect, it } from 'vitest'
import { parse, toLinear } from './index'
import type { MathNode } from './types'

/** Structure without ids/roles, to compare two parses. */
function shape(n: MathNode): unknown {
  return { t: n.type, v: n.value, o: n.ops, c: n.children.map(shape) }
}
/** Same, but parentheses that only group are ignored (printing may add clarifying ones). */
function bare(n: MathNode): unknown {
  if (n.type === 'group') return bare(n.children[0])
  return { t: n.type, v: n.value, o: n.ops, c: n.children.map(bare) }
}
const ast = (raw: string) => {
  const r = parse(raw)
  if (!r.ok) throw new Error(`parse failed for ${raw}: ${r.error}`)
  return r.ast!
}

describe('parser — structure', () => {
  it('reads a polynomial with implicit multiplication', () => {
    const a = ast('x^2+3x-1')
    expect(a.type).toBe('add')
    expect(a.ops).toEqual(['+', '-'])
    expect(a.children[0].type).toBe('pow')
    expect(a.children[1]).toMatchObject({ type: 'mul', ops: ['implicit'] })
  })

  it('drops grouping parentheses around a fraction’s parts', () => {
    const a = ast('(x^2+3x)/(x-1)')
    expect(a.type).toBe('frac')
    expect(a.children[0].type).toBe('add')
    expect(a.children[1].type).toBe('add')
  })

  it('without parentheses, only the neighbour of the slash is in the fraction', () => {
    const a = ast('x+3/x-1')
    expect(a.type).toBe('add')
    expect(a.children.map((c) => c.type)).toEqual(['var', 'frac', 'num'])
  })

  it('reads LaTeX and AsciiMath into the same tree', () => {
    expect(shape(ast('\\frac{x^2+3x}{x-1}'))).toEqual(shape(ast('(x^2+3x)/(x-1)')))
    expect(shape(ast('\\sqrt{x+1}'))).toEqual(shape(ast('sqrt(x+1)')))
    expect(shape(ast('x^{n+1}'))).toEqual(shape(ast('x^(n+1)')))
    expect(shape(ast('2 \\cdot 3'))).toEqual(shape(ast('2*3')))
    expect(shape(ast('\\left(x+1\\right)^2'))).toEqual(shape(ast('(x+1)^2')))
    expect(shape(ast('x \\le 3'))).toEqual(shape(ast('x <= 3')))
  })

  it('follows standard precedence and associativity', () => {
    expect(ast('-x^2')).toMatchObject({ type: 'neg', children: [{ type: 'pow' }] })
    expect(ast('2^-1')).toMatchObject({ type: 'pow', children: [{ type: 'num' }, { type: 'neg' }] })
    expect(ast('a^b^c')).toMatchObject({ type: 'pow', children: [{ type: 'var' }, { type: 'pow' }] })
    expect(ast('a/b/c')).toMatchObject({ type: 'frac', children: [{ type: 'frac' }, { type: 'var' }] })
    expect(ast('1/2x')).toMatchObject({ type: 'mul', children: [{ type: 'frac' }, { type: 'var' }] })
  })

  it('accepts everyday notation: decimal comma, ², ³, ×, ÷, :, √, π', () => {
    expect(ast('2,5x').children[0]).toMatchObject({ type: 'num', value: '2.5' })
    expect(ast('x²+y³').children.map((c) => c.type)).toEqual(['pow', 'pow'])
    expect(ast('3×4').ops).toEqual(['times'])
    expect(ast('6÷3').type).toBe('div')
    expect(ast('6 : 3').type).toBe('div')
    expect(ast('√(x+1)').type).toBe('sqrt')
    expect(ast('2π').children[1]).toMatchObject({ type: 'var', value: 'π' })
  })

  it('reads relations, including ≤ and ≥', () => {
    const a = ast('2x+3 = 7')
    expect(a).toMatchObject({ type: 'relation', ops: ['='] })
    expect(a.children.map((c) => c.role)).toEqual(['lhs', 'rhs'])
    expect(ast('x >= -2').ops).toEqual(['≥'])
  })

  it('gives path ids and roles', () => {
    const a = ast('(x+3)/(x-1) = 2')
    expect(a.id).toBe('r')
    const frac = a.children[0]
    expect(frac.id).toBe('r.0')
    expect(frac.children.map((c) => [c.id, c.role])).toEqual([
      ['r.0.0', 'numerator'],
      ['r.0.1', 'denominator'],
    ])
  })

  it('writes MathML that a screen reader can read natively', () => {
    const r = parse('(x^2+3x)/(x-1) < 2')
    expect(r.mathml).toContain('<mfrac')
    expect(r.mathml).toContain('<msup')
    expect(r.mathml).toContain('&#x2062;') // invisible times for "3x"
    expect(r.mathml).toContain('<mo>&lt;</mo>')
    expect(r.mathml).toContain('data-node-id="r.0.0"')
  })
})

describe('parser — scope guard never throws', () => {
  const cases: [string, string | undefined][] = [
    ['', undefined],
    ['(x+1', undefined],
    ['x+1)', undefined],
    ['x+', undefined],
    ['x^', undefined],
    ['#', undefined],
    ['\\int x dx', '\\int'],
    ['sin(x)', 'sin'],
    ['x ≠ 2', '≠'],
    ['3!', '!'],
    ['\\sqrt[3]{x}', '\\sqrt[n]'],
    ['|x|', '|'],
  ]
  it.each(cases)('“%s” → bilingual error, out-of-scope token %s', (raw, token) => {
    const r = parse(raw)
    expect(r.ok).toBe(false)
    expect(r.error).toBeTruthy()
    expect(r.errorId).toBeTruthy()
    expect(typeof r.position).toBe('number')
    expect(r.outOfScopeToken).toBe(token)
  })

  it('names the unclosed parenthesis', () => {
    expect(parse('(x+1').error).toContain('never closed')
    expect(parse('(x+1').position).toBe(0)
  })

  it('survives 2,000 random inputs without throwing', () => {
    const chars = 'x y 2 3 + - * / ^ ( ) [ ] { } = < > √ \\frac \\sqrt , . ² sin π'.split(' ')
    let seed = 7
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
    for (let k = 0; k < 2000; k++) {
      const len = 1 + Math.floor(rand() * 12)
      let s = ''
      for (let j = 0; j < len; j++) s += chars[Math.floor(rand() * chars.length)]
      expect(() => parse(s)).not.toThrow()
    }
  })
})

describe('linear printing round-trips', () => {
  it.each(['x^2+3x-1', '(x+3)/(x-1)', '-x^2', '2(x+1)', 'sqrt(x+1)+2', '(x^2)^3', 'x^(n+1)', 'l n', '1/2x', 'x/2+1 = 3'])(
    '%s',
    (raw) => {
      const a = ast(raw)
      expect(bare(ast(toLinear(a)))).toEqual(bare(a))
    },
  )
})
