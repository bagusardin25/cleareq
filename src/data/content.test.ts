// Every quiz item must be fair: its three choices read exactly the same when structure is lost,
// and never the same in ClearEq — in English and Bahasa Indonesia.
import { describe, expect, it } from 'vitest'
import { flatReading, parse, speak } from '../engine'
import { QUIZ, TASKS } from './content'

describe('quiz items', () => {
  for (const item of QUIZ) {
    const choices = [item.correct, ...item.distractors]
    it(`${item.id}: look-alikes collide flat, differ in ClearEq`, () => {
      for (const lang of ['en', 'id'] as const) {
        const asts = choices.map((c) => {
          const r = parse(c)
          expect(r.ok, c).toBe(true)
          return r.ast!
        })
        expect(new Set(asts.map((a) => flatReading(a, lang))).size).toBe(1)
        expect(new Set(asts.map((a) => speak(a, { lang, verbosity: 'verbose' }))).size).toBe(3)
      }
    })
  }
})

describe('practice tasks', () => {
  it('all parse', () => {
    for (const t of TASKS) expect(parse(t.startRaw).ok, t.startRaw).toBe(true)
  })
})
