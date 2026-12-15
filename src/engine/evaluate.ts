// Numeric evaluation of the AST. Returns undefined outside the domain (÷0, √negative, non-finite).
import type { MathNode } from './types'

export function evaluate(n: MathNode, scope: Record<string, number>): number | undefined {
  const ev = (c: MathNode) => evaluate(c, scope)
  let v: number | undefined
  switch (n.type) {
    case 'num':
      v = Number(n.value)
      break
    case 'var':
      v = n.value === 'π' ? Math.PI : scope[n.value!]
      break
    case 'add': {
      let acc = ev(n.children[0])
      for (let i = 1; i < n.children.length && acc !== undefined; i++) {
        const x = ev(n.children[i])
        acc = x === undefined ? undefined : n.ops![i - 1] === '+' ? acc + x : acc - x
      }
      v = acc
      break
    }
    case 'mul': {
      let acc: number | undefined = 1
      for (const c of n.children) {
        const x = ev(c)
        if (x === undefined || acc === undefined) {
          acc = undefined
          break
        }
        acc *= x
      }
      v = acc
      break
    }
    case 'frac':
    case 'div': {
      const a = ev(n.children[0])
      const b = ev(n.children[1])
      v = a === undefined || b === undefined || b === 0 ? undefined : a / b
      break
    }
    case 'pow': {
      const a = ev(n.children[0])
      const b = ev(n.children[1])
      v = a === undefined || b === undefined ? undefined : Math.pow(a, b)
      break
    }
    case 'sqrt': {
      const a = ev(n.children[0])
      v = a === undefined || a < 0 ? undefined : Math.sqrt(a)
      break
    }
    case 'group':
      v = ev(n.children[0])
      break
    case 'neg': {
      const a = ev(n.children[0])
      v = a === undefined ? undefined : -a
      break
    }
    case 'relation':
      v = undefined
      break
  }
  return v === undefined || !Number.isFinite(v) ? undefined : v
}
