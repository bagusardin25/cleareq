import { describe, expect, it } from 'vitest'
import { breadcrumb, describe as describeNode, overview, parse, speak } from './index'
import type { Lang, MathNode, SpeechOptions, Verbosity } from './types'

const ast = (raw: string) => {
  const r = parse(raw)
  if (!r.ok) throw new Error(`parse failed for ${raw}: ${r.error}`)
  return r.ast!
}
const say = (raw: string, lang: Lang = 'en', verbosity: Verbosity = 'verbose') => speak(ast(raw), { lang, verbosity })

describe('speech — English verbose', () => {
  it.each([
    ['(x^2+3x)/(x-1)', 'start fraction, x squared plus 3 x, over, x minus 1, end fraction'],
    ['x+3/x-1', 'x plus, start fraction, 3, over, x, end fraction, minus 1'],
    ['x^(n+1)', 'x to the power, n plus 1, end power'],
    ['x^3', 'x cubed'],
    ['sqrt(x+1)', 'the square root of, x plus 1, end root'],
    ['-x^2', 'negative x squared'],
    ['(-x)^2', 'open paren, negative x, close paren, squared'],
    ['2(x+1)', '2, open paren, x plus 1, close paren'],
    ['2 3', '2 times 3'],
    // A typed mixed number is read left to right: the echo makes the surprise audible.
    ['2 1/2', 'start fraction, 2 times 1, over, 2, end fraction'],
    ['2\\frac{1}{2}', '2 times, start fraction, 1, over, 2, end fraction'],
    ['6÷3', '6 divided by 3'],
    ['2x+3 = 7', '2 x plus 3 equals 7'],
    ['x <= 3', 'x is less than or equal to 3'],
    ['2π', '2 pi'],
  ])('%s → %s', (raw, expected) => {
    expect(say(raw)).toBe(expected)
  })
})

describe('speech — Bahasa Indonesia (MathCAT vocabulary)', () => {
  it.each([
    ['(x^2+3x)/(x-1)', 'pecahan, x kuadrat tambah 3 x, per, x kurang 1, akhir pecahan'],
    ['x+3/x-1', 'x tambah, pecahan, 3, per, x, akhir pecahan, kurang 1'],
    ['x^(n+1)', 'x pangkat, n tambah 1, akhir eksponen'],
    ['x^3', 'x kubik'],
    ['sqrt(x+1)', 'akar kuadrat dari, x tambah 1, akhir akar'],
    ['-x^2', 'negatif x kuadrat'],
    ['2,5x = 10', '2,5 x sama dengan 10'],
    ['x > 4', 'x lebih dari 4'],
    ['6 : 3', '6 dibagi 3'],
  ])('%s → %s', (raw, expected) => {
    expect(say(raw, 'id')).toBe(expected)
  })
})

describe('speech — brief keeps markers only where needed', () => {
  it.each([
    ['x+3/x-1', 'x plus 3 over x minus 1'],
    ['(x+3)/(x-1)', 'frac, x plus 3, over, x minus 1, end frac'],
    ['x^n+1', 'x to the n plus 1'],
    ['sqrt(2)', 'root 2'],
    ['a/b/c', 'frac, frac, a, over, b, end frac, over, c, end frac'],
  ])('%s → %s', (raw, expected) => {
    expect(say(raw, 'en', 'brief')).toBe(expected)
  })
})

// The core promise: two different equations never sound the same — even if the listener misses the pauses.
const CONFUSABLE_SETS = [
  ['(x^2+3x)/(x-1)', 'x^2+3x/x-1', 'x^2+(3x)/(x-1)', '(x^2+3x)/x-1', 'x^2+3x/(x-1)'],
  ['x^(n+1)', 'x^n+1'],
  ['sqrt(x+1)', 'sqrt(x)+1'],
  ['1/(2x)', '1/2x', '(1/2)x'],
  ['-x^2', '(-x)^2'],
  ['2(x+1)', '2x+1'],
  ['a/b/c', 'a/(b/c)'],
  ['2 3', '23'],
  ['2^3^2', '(2^3)^2'],
  ['x/2+1', 'x/(2+1)'],
  ['(x+3)/(x-1) = 2', 'x+3/x-1 = 2', 'x+3/(x-1) = 2'],
  ['2x^2', '(2x)^2'],
  ['x-(y-z)', 'x-y-z'],
]

function structureKey(n: MathNode): string {
  return JSON.stringify({ t: n.type, v: n.value, o: n.ops, c: n.children.map(structureKey) })
}
const words = (s: string) => s.replace(/[,.]/g, ' ').replace(/\s+/g, ' ').trim()

describe('speech — no two different structures sound the same', () => {
  const modes: SpeechOptions[] = [
    { lang: 'en', verbosity: 'verbose' },
    { lang: 'en', verbosity: 'brief' },
    { lang: 'id', verbosity: 'verbose' },
    { lang: 'id', verbosity: 'brief' },
  ]
  for (const opts of modes) {
    it.each(CONFUSABLE_SETS.map((s) => [s.join('  |  '), s]))(`${opts.lang}/${opts.verbosity}: %s`, (_label, set) => {
      const byStructure = new Map<string, string>()
      for (const raw of set as string[]) {
        const a = ast(raw)
        byStructure.set(structureKey(a), words(speak(a, opts)))
      }
      const spoken = [...byStructure.values()]
      expect(new Set(spoken).size).toBe(spoken.length)
    })
  }
})

describe('overview and breadcrumb', () => {
  const eq = ast('(x^2+3x)/(x-1) = 2')
  it('gives the big shape first', () => {
    expect(overview(eq, { lang: 'en', verbosity: 'verbose' })).toBe('Equation. Left side: a fraction. Right side: 2.')
    expect(overview(eq, { lang: 'id', verbosity: 'verbose' })).toBe('Persamaan. Ruas kiri: pecahan. Ruas kanan: 2.')
    expect(overview(eq.children[0], { lang: 'en', verbosity: 'verbose' })).toBe(
      'A fraction. Numerator: a sum of 2 terms. Denominator: a sum of 2 terms.',
    )
    expect(overview(eq.children[0].children[1], { lang: 'en', verbosity: 'verbose' })).toBe('A sum of 2 terms: x, minus 1.')
    expect(overview(eq.children[0].children[1], { lang: 'id', verbosity: 'verbose' })).toBe('Penjumlahan 2 suku: x, kurang 1.')
  })
  it('says where you are', () => {
    const en = { lang: 'en', verbosity: 'verbose' } as const
    const id = { lang: 'id', verbosity: 'verbose' } as const
    expect(breadcrumb(eq, 'r', en)).toBe('whole equation')
    expect(breadcrumb(eq, 'r.0.0', en)).toBe('left side > numerator')
    expect(breadcrumb(eq, 'r.0.0.1', en)).toBe('left side > numerator > term 2 of 2')
    expect(breadcrumb(eq, 'r.0.0.1', id)).toBe('ruas kiri > pembilang > suku 2 dari 2')
    expect(describeNode(eq, 'r.0.1', en)).toMatchObject({ text: 'x minus 1', breadcrumb: 'left side > denominator' })
    // A term keeps its sign when you land on it.
    const sum = parse('2x - 1').ast!
    expect(describeNode(sum, 'r.1', en).text).toBe('minus 1')
    expect(describeNode(sum, 'r.1', id).text).toBe('kurang 1')
    expect(describeNode(sum, 'r.0', en).text).toBe('2 x')
    expect(describeNode(parse('a + b').ast!, 'r.1', en).text).toBe('plus b')
  })
})
