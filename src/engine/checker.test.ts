import { describe, expect, it } from 'vitest'
import { addFractionParens, checkStep } from './index'
import type { Task } from './types'

const simplify = (startRaw: string, targetRaw?: string): Task => ({
  id: 't',
  kind: 'simplify',
  promptEn: '',
  promptId: '',
  startRaw,
  targetRaw,
  source: 'synthetic',
})
const solve = (startRaw: string): Task => ({ id: 't', kind: 'solve-linear', promptEn: '', promptId: '', startRaw, source: 'synthetic' })

describe('simplify steps', () => {
  const task = simplify('2(x+3)', '2x+6')
  it('marks the target form as solved', () => {
    expect(checkStep('2(x+3)', '2x+6', task).status).toBe('solved')
    expect(checkStep('2(x+3)', '6+2x', task).status).toBe('solved')
  })
  it('accepts an equivalent but longer line as a step', () => {
    expect(checkStep('2(x+3)', '2x+2*3', task).status).toBe('equivalent')
  })
  it('explains a wrong step with a number the learner can check', () => {
    const r = checkStep('2(x+3)', '2x+3', task)
    expect(r.status).toBe('not-equivalent')
    expect(r.counterexample).toEqual({ at: { x: 2 }, prev: 10, curr: 7, kind: 'value' })
    expect(r.message.en).toBe('Not equivalent. At x = 2, the previous line equals 10, but this line equals 7.')
    expect(r.message.id).toBe('Tidak setara. Di x = 2, baris sebelumnya bernilai 10, tetapi baris ini bernilai 7.')
  })
  it('spots a fraction that needs parentheses (PRD demo case)', () => {
    const r = checkStep('(x+3)/(x-1)', 'x+3/x-1', simplify('(x+3)/(x-1)'))
    expect(r.status).toBe('not-equivalent')
    expect(r.diagnostic).toBe('fraction-needs-parentheses')
    expect(r.suggestion).toBe('(x+3)/(x-1)')
    expect(r.counterexample).toMatchObject({ at: { x: 2 }, prev: 5, curr: 2.5 })
    expect(r.message.en).toContain('Did you mean (x+3)/(x-1)?')
    expect(r.message.id).toContain('2,5')
  })
  it('spots a minus sign that was not distributed', () => {
    const task2 = simplify('5-(x+2)', '3-x')
    const wrong = checkStep('5-(x+2)', '5-x+2', task2)
    expect(wrong.diagnostic).toBe('minus-before-parentheses')
    expect(checkStep('5-(x+2)', '5-x-2', task2).status).toBe('equivalent')
    expect(checkStep('5-x-2', '3-x', task2).status).toBe('solved')
  })
  it('skips test points outside the domain', () => {
    expect(checkStep('x/x', '1', simplify('x/x', '1')).status).toBe('solved')
  })
  it('handles several variables', () => {
    expect(checkStep('(a+b)^2', 'a^2+2a b+b^2', simplify('(a+b)^2')).status).toBe('equivalent')
    expect(checkStep('(a+b)^2', 'a^2+b^2', simplify('(a+b)^2')).status).toBe('not-equivalent')
  })
  it('rejects unreadable and out-of-scope lines with bilingual messages', () => {
    const bad = checkStep('2(x+3)', '2x+', task)
    expect(bad.status).toBe('invalid')
    expect(bad.message.id).toBeTruthy()
    expect(checkStep('2(x+3)', 'sin(x)', task).status).toBe('out-of-scope')
    expect(checkStep('2(x+3)', '2x+6 = 0', task).status).toBe('out-of-scope')
  })
})

describe('linear equation steps', () => {
  const task = solve('2x+3=7')
  it('follows a correct solution to the end', () => {
    expect(checkStep('2x+3=7', '2x=4', task).status).toBe('equivalent')
    expect(checkStep('2x=4', 'x=2', task)).toMatchObject({ status: 'solved', message: { en: 'Solved: x = 2.' } })
    expect(checkStep('2x=4', '2=x', task).status).toBe('solved')
  })
  it('compares solutions when a step is wrong', () => {
    const r = checkStep('2x+3=7', '2x=10', task)
    expect(r.status).toBe('not-equivalent')
    expect(r.counterexample).toEqual({ at: { x: 2 }, prev: 2, curr: 5, kind: 'solution' })
    expect(r.message.en).toBe('Not equivalent. The previous line is true for x = 2, but this line is true for x = 5.')
  })
  it('spots a fraction that needs parentheses in an equation', () => {
    const r = checkStep('(x+3)/2 = 4', 'x+3/2 = 4', solve('(x+3)/2 = 4'))
    expect(r.diagnostic).toBe('fraction-needs-parentheses')
    expect(r.suggestion).toBe('(x+3)/(2)=4')
  })
  it('spots a minus sign that was not distributed in an equation', () => {
    expect(checkStep('10-(x+2)=3', '10-x+2=3', solve('10-(x+2)=3')).diagnostic).toBe('minus-before-parentheses')
  })
  it('handles fractions with a decimal-comma answer in Indonesian', () => {
    const r = checkStep('x/4 = 1', 'x = 2,5', solve('x/4 = 1'))
    expect(r.message.id).toBe('Tidak setara. Baris sebelumnya benar untuk x = 4, tetapi baris ini benar untuk x = 2,5.')
  })
  it('stays inside its scope', () => {
    expect(checkStep('x^2=4', 'x=2', solve('x^2=4')).status).toBe('out-of-scope')
    expect(checkStep('x+y=4', 'x=4-y', solve('x+y=4')).status).toBe('out-of-scope')
    expect(checkStep('2x=4', '2', task).status).toBe('invalid')
  })
})

describe('addFractionParens', () => {
  it.each([
    ['x+3/x-1', '(x+3)/(x-1)'],
    ['2x-1/3', '(2x-1)/(3)'],
    ['x+3/2 = 4', '(x+3)/(2)=4'],
    ['(x+3)/(x-1)', null],
    ['3/x', null],
    ['\\frac{x}{2}+1', null],
  ])('%s → %s', (raw, expected) => {
    expect(addFractionParens(raw)).toBe(expected)
  })
})
