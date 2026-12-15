// Small helpers over the path-id AST.
import type { MathNode } from './types'

export function indexPath(id: string): number[] {
  return id === 'r' ? [] : id.slice(2).split('.').map(Number)
}

export function getNode(root: MathNode, id: string): MathNode | undefined {
  if (!id.startsWith('r')) return undefined
  let n: MathNode | undefined = root
  for (const i of indexPath(id)) {
    n = n?.children[i]
    if (!n) return undefined
  }
  return n
}

export function parentId(id: string): string | undefined {
  if (id === 'r') return undefined
  const k = id.lastIndexOf('.')
  return id.slice(0, k)
}

/** Nodes from the root down to (and including) the node with this id. */
export function pathNodes(root: MathNode, id: string): MathNode[] {
  const out: MathNode[] = [root]
  let n = root
  for (const i of indexPath(id)) {
    n = n.children[i]
    if (!n) break
    out.push(n)
  }
  return out
}

export function collectVars(n: MathNode, into = new Set<string>()): Set<string> {
  if (n.type === 'var' && n.value !== 'π') into.add(n.value!)
  n.children.forEach((c) => collectVars(c, into))
  return into
}

export function size(n: MathNode): number {
  return 1 + n.children.reduce((s, c) => s + size(c), 0)
}

/** True for nodes that read and print as a single unit. */
export function isAtomic(n: MathNode): boolean {
  return n.type === 'num' || n.type === 'var'
}
