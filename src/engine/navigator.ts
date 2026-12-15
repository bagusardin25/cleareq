// Structural navigation over the AST, following MathCAT / MathJax explorer conventions:
// in = ↓ (zoom in), out = ↑ (zoom out), next = →, prev = ←, root = Home.
import type { MathNode, MoveAction, MoveResult } from './types'
import { getNode, parentId } from './tree'

export function move(tree: MathNode, currentId: string, action: MoveAction): MoveResult {
  const node = getNode(tree, currentId)
  if (!node) return { nextId: 'r', moved: currentId !== 'r' }
  switch (action) {
    case 'root':
      return { nextId: 'r', moved: currentId !== 'r', boundary: currentId === 'r' ? 'top' : undefined }
    case 'in':
      return node.children.length > 0
        ? { nextId: node.children[0].id, moved: true }
        : { nextId: currentId, moved: false, boundary: 'bottom' }
    case 'out': {
      const p = parentId(currentId)
      return p ? { nextId: p, moved: true } : { nextId: currentId, moved: false, boundary: 'top' }
    }
    case 'next':
    case 'prev': {
      const p = parentId(currentId)
      if (!p) return { nextId: currentId, moved: false, boundary: action === 'next' ? 'end' : 'start' }
      const siblings = getNode(tree, p)!.children
      const k = siblings.findIndex((c) => c.id === currentId) + (action === 'next' ? 1 : -1)
      if (k < 0) return { nextId: currentId, moved: false, boundary: 'start' }
      if (k >= siblings.length) return { nextId: currentId, moved: false, boundary: 'end' }
      return { nextId: siblings[k].id, moved: true }
    }
  }
}
