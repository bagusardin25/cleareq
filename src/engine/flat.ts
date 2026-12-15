// A *simulated* flat reading: what is left when a document keeps the characters of an equation but
// loses its 2-D structure (fraction bars and superscripts are silent, nothing marks where a part ends).
// It stands in for the real NVDA recording until evidence/before/transcripts.md is filled, and the UI
// always labels it as simulated.
import type { Lang, MathNode } from './types'

const FLAT: Record<Lang, Record<string, string>> = {
  en: {
    '+': 'plus', '-': 'minus', times: 'times', div: 'divided by', neg: 'minus', sqrt: 'square root',
    '(': 'left paren', ')': 'right paren', '[': 'left bracket', ']': 'right bracket', pi: 'pi',
    '=': 'equals', '<': 'less than', '>': 'greater than', '≤': 'less than or equal to', '≥': 'greater than or equal to',
  },
  id: {
    '+': 'tambah', '-': 'kurang', times: 'kali', div: 'dibagi', neg: 'kurang', sqrt: 'akar',
    '(': 'kurung buka', ')': 'kurung tutup', '[': 'kurung siku buka', ']': 'kurung siku tutup', pi: 'pi',
    '=': 'sama dengan', '<': 'kurang dari', '>': 'lebih dari', '≤': 'kurang dari atau sama dengan', '≥': 'lebih dari atau sama dengan',
  },
}

function flatRaw(n: MathNode, lang: Lang): string {
  const w = FLAT[lang]
  const f = (c: MathNode) => flatRaw(c, lang)
  switch (n.type) {
    case 'num':
      return lang === 'id' ? n.value!.replace('.', ',') : n.value!
    case 'var':
      return n.value === 'π' ? w.pi : n.value!
    case 'add':
    case 'relation':
      return n.children.map((c, i) => (i === 0 ? f(c) : `${w[n.ops![i - 1] as string]} ${f(c)}`)).join(' ')
    case 'mul':
      return n.children.map((c, i) => (i === 0 || n.ops![i - 1] === 'implicit' ? f(c) : `${w.times} ${f(c)}`)).join(' ')
    case 'div':
      return `${f(n.children[0])} ${w.div} ${f(n.children[1])}`
    case 'frac':
    case 'pow':
      return `${f(n.children[0])} ${f(n.children[1])}`
    case 'sqrt':
      return `${w.sqrt} ${f(n.children[0])}`
    case 'group': {
      const open = n.value === '[' ? '[' : '('
      return `${w[open]} ${f(n.children[0])} ${w[open === '[' ? ']' : ')']}`
    }
    case 'neg':
      return `${w.neg} ${f(n.children[0])}`
  }
}

export function flatReading(n: MathNode, lang: Lang): string {
  return flatRaw(n, lang).replace(/\s+/g, ' ').trim()
}
