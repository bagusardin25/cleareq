import { describe, expect, it } from 'vitest'
import { move, parse } from './index'

const tree = parse('(x^2+3x)/(x-1) = 2').ast!

describe('navigator (↓ in, ↑ out, → next, ← prev, Home root)', () => {
  it('zooms in from the root to the first child', () => {
    expect(move(tree, 'r', 'in')).toEqual({ nextId: 'r.0', moved: true })
    expect(move(tree, 'r.0', 'in')).toEqual({ nextId: 'r.0.0', moved: true })
  })
  it('moves between siblings and reports the edges', () => {
    expect(move(tree, 'r.0.0', 'next')).toEqual({ nextId: 'r.0.1', moved: true })
    expect(move(tree, 'r.0.1', 'next')).toEqual({ nextId: 'r.0.1', moved: false, boundary: 'end' })
    expect(move(tree, 'r.0.0', 'prev')).toEqual({ nextId: 'r.0.0', moved: false, boundary: 'start' })
    expect(move(tree, 'r.0', 'next')).toEqual({ nextId: 'r.1', moved: true })
  })
  it('zooms out to the parent and stops at the top', () => {
    expect(move(tree, 'r.0.0.1', 'out')).toEqual({ nextId: 'r.0.0', moved: true })
    expect(move(tree, 'r', 'out')).toEqual({ nextId: 'r', moved: false, boundary: 'top' })
  })
  it('stops at a leaf when zooming in', () => {
    expect(move(tree, 'r.1', 'in')).toEqual({ nextId: 'r.1', moved: false, boundary: 'bottom' })
  })
  it('jumps to the root', () => {
    expect(move(tree, 'r.0.0.1', 'root')).toMatchObject({ nextId: 'r', moved: true })
    expect(move(tree, 'r', 'root')).toMatchObject({ nextId: 'r', moved: false, boundary: 'top' })
  })
  it('recovers from an unknown id', () => {
    expect(move(tree, 'r.9.9', 'next')).toEqual({ nextId: 'r', moved: true })
  })
})
