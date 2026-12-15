import { describe, expect, it } from 'vitest'
import { flatReading, parse, speak } from './index'

const ast = (raw: string) => parse(raw).ast!

describe('simulated flat reading', () => {
  it('drops the structure the way a flat document does', () => {
    expect(flatReading(ast('(x^2+3x)/(x-1) = 2'), 'en')).toBe('x 2 plus 3 x x minus 1 equals 2')
    expect(flatReading(ast('(x^2+3x)/(x-1) = 2'), 'id')).toBe('x 2 tambah 3 x x kurang 1 sama dengan 2')
  })

  // The barrier in one test: look-alikes collide when read flat, and never collide in ClearEq.
  it.each([
    [['(x^2+3x)/(x-1) = 2', 'x^2+3x/x-1 = 2', 'x^2+(3x)/(x-1) = 2']],
    [['x^(n+1) + 1', 'x^n + 1 + 1']],
    [['1/(2x) + 1/2', '1/2x + 1/2']],
    [['3x/(x+1) <= 2', '3x/x + 1 <= 2']],
  ])('%j sound the same flat, different in ClearEq', (set) => {
    const flat = new Set(set.map((r) => flatReading(ast(r), 'en')))
    const clear = new Set(set.map((r) => speak(ast(r), { lang: 'en', verbosity: 'verbose' })))
    expect(flat.size).toBe(1)
    expect(clear.size).toBe(set.length)
  })
})
