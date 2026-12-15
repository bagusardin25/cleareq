import { describe, expect, it } from 'vitest'
import { nextHint } from './index'
import type { Task } from './types'

const solve: Task = { id: 's', kind: 'solve-linear', promptEn: '', promptId: '', startRaw: '', source: 'synthetic' }
const simplify = (targetRaw?: string): Task => ({ id: 'p', kind: 'simplify', promptEn: '', promptId: '', startRaw: '', targetRaw, source: 'synthetic' })

describe('next-step hints: linear equations (one strategy, never the answer)', () => {
  it.each([
    ['(2x - 1)/3 = x + 2', 'Clear the fraction first: multiply both sides by 3.'],
    ['2x - 1 = 3x + 6', 'Get every x on one side: subtract 3x from both sides.'],
    ['5 = 2 - x', 'Move the number away from x: subtract 2 from both sides.'],
    ['3x = 5 - x', 'Get every x on one side: add x to both sides.'],
    ['10 - (x + 2) = 3', 'Remove the brackets after the minus sign'],
    ['2(x + 3) = 10', 'Expand the brackets: multiply 2 by every term inside.'],
    ['2x + 3 = 7', 'Move the number away from x: subtract 3 from both sides.'],
    ['-x - 7 = 0', 'Move the number away from x: add 7 to both sides.'],
    ['2x = 4', 'Divide both sides by 2.'],
    ['-x = 7', 'Multiply both sides by −1.'],
    ['x = 10 - 3', 'Work out the number on the other side.'],
    ['x = 2', 'Solved: x is on its own.'],
  ])('%s → %s', (line, expected) => {
    expect(nextHint(line, solve)?.en).toContain(expected)
  })

  it('never states the solution', () => {
    for (const line of ['(2x - 1)/3 = x + 2', '2x - 1 = 3x + 6', '-x = 7']) {
      expect(nextHint(line, solve)!.en).not.toMatch(/x = -?\d/)
    }
  })

  it('speaks Indonesian too', () => {
    expect(nextHint('2x = 4', solve)?.id).toBe('Bagi kedua ruas dengan 2.')
    expect(nextHint('(2x - 1)/3 = x + 2', solve)?.id).toBe('Hilangkan pecahan dulu: kalikan kedua ruas dengan 3.')
  })
})

describe('next-step hints: simplifying', () => {
  it.each([
    ['5 - (x + 2)', 'Remove the brackets after the minus sign'],
    ['2(x+3) - 4', 'Expand the brackets: multiply 2 by every term inside.'],
    ['(x^2 + 3x)/x', 'Split the fraction: divide each term on top by x.'],
    ['2x + 6 - 4', 'Collect like terms'],
    ['3 - x', 'This is as simple as it gets.'],
  ])('%s → %s', (line, expected) => {
    expect(nextHint(line, simplify('3 - x'))?.en).toContain(expected)
  })

  it('stays quiet on lines it cannot read', () => {
    expect(nextHint('2x +', solve)).toBeUndefined()
    expect(nextHint('2x + 1', solve)).toBeUndefined()
  })
})
