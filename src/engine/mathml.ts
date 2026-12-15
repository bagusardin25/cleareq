// AST → presentation MathML, so a learner's own screen reader (e.g. NVDA + MathCAT) can read it natively.
// Every element carries data-node-id for highlight sync with the navigator.
import type { MathNode } from './types'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const REL: Record<string, string> = { '=': '=', '<': '&lt;', '>': '&gt;', '≤': '≤', '≥': '≥' }
const PAREN: Record<string, [string, string]> = { '(': ['(', ')'], '[': ['[', ']'] }

function mo(text: string) {
  return `<mo>${text}</mo>`
}

function node(n: MathNode): string {
  const id = `data-node-id="${n.id}"`
  const kids = n.children.map(node)
  switch (n.type) {
    case 'num':
      return `<mn ${id}>${esc(n.value ?? '')}</mn>`
    case 'var':
      return `<mi ${id}>${esc(n.value ?? '')}</mi>`
    case 'add':
      return `<mrow ${id}>${kids.map((k, i) => (i === 0 ? k : mo(n.ops![i - 1] === '+' ? '+' : '−') + k)).join('')}</mrow>`
    case 'mul':
      return `<mrow ${id}>${kids.map((k, i) => (i === 0 ? k : mo(n.ops![i - 1] === 'times' ? '×' : '&#x2062;') + k)).join('')}</mrow>`
    case 'relation':
      return `<mrow ${id}>${kids.map((k, i) => (i === 0 ? k : mo(REL[n.ops![i - 1] as string]) + k)).join('')}</mrow>`
    case 'div':
      return `<mrow ${id}>${kids[0]}${mo('÷')}${kids[1]}</mrow>`
    case 'frac':
      return `<mfrac ${id}><mrow>${kids[0]}</mrow><mrow>${kids[1]}</mrow></mfrac>`
    case 'pow':
      return `<msup ${id}><mrow>${kids[0]}</mrow><mrow>${kids[1]}</mrow></msup>`
    case 'sqrt':
      return `<msqrt ${id}><mrow>${kids[0]}</mrow></msqrt>`
    case 'group': {
      const [o, c] = PAREN[n.value ?? '('] ?? PAREN['(']
      return `<mrow ${id}>${mo(o)}${kids[0]}${mo(c)}</mrow>`
    }
    case 'neg':
      return `<mrow ${id}>${mo('−')}${kids[0]}</mrow>`
  }
}

export function toMathML(ast: MathNode, display: 'block' | 'inline' = 'block'): string {
  return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="${display}">${node(ast)}</math>`
}
