// Synthetic content written by the team (no learner data). Mirrors evidence/before/benchmark.md.
import type { Task } from '../engine'

export const TASKS: Task[] = [
  {
    id: 'solve-2',
    kind: 'solve-linear',
    promptEn: 'Solve for x.',
    promptId: 'Tentukan nilai x.',
    startRaw: '(2x - 1)/3 = x + 2',
    source: 'synthetic',
  },
  {
    id: 'simplify-2',
    kind: 'simplify',
    promptEn: 'Remove the parentheses and simplify.',
    promptId: 'Lepaskan kurung lalu sederhanakan.',
    startRaw: '5 - (x + 2)',
    targetRaw: '3 - x',
    source: 'synthetic',
  },
  {
    id: 'solve-1',
    kind: 'solve-linear',
    promptEn: 'Solve for x.',
    promptId: 'Tentukan nilai x.',
    startRaw: '2x + 3 = 7',
    source: 'synthetic',
  },
  {
    id: 'simplify-1',
    kind: 'simplify',
    promptEn: 'Expand and simplify.',
    promptId: 'Jabarkan lalu sederhanakan.',
    startRaw: '2(x+3) - 4',
    targetRaw: '2x + 2',
    source: 'synthetic',
  },
  {
    id: 'simplify-3',
    kind: 'simplify',
    promptEn: 'Simplify the fraction (x ≠ 0).',
    promptId: 'Sederhanakan pecahan ini (x ≠ 0).',
    startRaw: '(x^2 + 3x)/x',
    targetRaw: 'x + 3',
    source: 'synthetic',
  },
  {
    id: 'solve-3',
    kind: 'solve-linear',
    promptEn: 'Solve for x.',
    promptId: 'Tentukan nilai x.',
    startRaw: '10 - (x + 2) = 3',
    source: 'synthetic',
  },
]

export interface QuizItem {
  id: string
  correct: string
  distractors: [string, string]
}

export const QUIZ: QuizItem[] = [
  { id: 'q1', correct: '(x^2+3x)/(x-1) = 2', distractors: ['x^2+3x/x-1 = 2', 'x^2+(3x)/(x-1) = 2'] },
  { id: 'q2', correct: 'x^(n+1) + 1', distractors: ['x^n + 1 + 1', 'x^(n+1+1)'] },
  { id: 'q3', correct: '(2x-1)/3 = x+2', distractors: ['2x - 1/3 = x+2', '2x - 1^3 = x+2'] },
  { id: 'q4', correct: '1/(2x) + 1/2', distractors: ['1/2x + 1/2', '1/(2x + 1/2)'] },
  { id: 'q5', correct: '3x/(x+1) <= 2', distractors: ['3x/x + 1 <= 2', '3x^(x+1) <= 2'] },
  { id: 'q6', correct: 'sqrt(x+1) - 3', distractors: ['sqrt(x) + 1 - 3', 'sqrt(x+1-3)'] },
]

/** Stable shuffle per item so the answer is not always first, and the order never jumps on re-render. */
export function choicesFor(item: QuizItem): string[] {
  const all = [item.correct, ...item.distractors]
  const seed = [...item.id].reduce((s, c) => s + c.charCodeAt(0), 0)
  const rot = seed % 3
  return [...all.slice(rot), ...all.slice(0, rot)]
}
