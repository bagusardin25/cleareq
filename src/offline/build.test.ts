import { describe, expect, it } from 'vitest'
import { buildOfflineHtml, formatKB, tasksFromText } from './build'

const data = { title: 'Algebra <practice>', lang: 'en' as const, createdOn: '2026-12-15', tasks: [] }

describe('offline file assembly', () => {
  it('builds one HTML document with the data and the runtime inline', () => {
    const { html, sizeBytes } = buildOfflineHtml(data, 'console.log(1)')
    expect(html.startsWith('<!doctype html>')).toBe(true)
    expect(html).toContain('window.__CLEAREQ__=')
    expect(html).toContain('<script>console.log(1)</script>')
    expect(sizeBytes).toBe(new TextEncoder().encode(html).length)
  })
  it('cannot be broken out of by worksheet text or runtime content', () => {
    const evil = { ...data, title: '</script><script>alert(1)</script>' }
    const { html } = buildOfflineHtml(evil, 'var s="</script>"')
    expect(html.match(/<\/script>/g)!.length).toBe(2) // only our own two closing tags
    expect(html).toContain('&#60;/script&#62;') // escaped in <title>
  })
  it('measures sizes in KB in both languages', () => {
    expect(formatKB(40448, 'en')).toBe('39.5 KB')
    expect(formatKB(40448, 'id')).toBe('39,5 KB')
  })
})

describe('teacher input → tasks', () => {
  it('makes solve and simplify tasks and reports bad lines', () => {
    const r = tasksFromText('2x + 3 = 7\n\n(x+1)^2\nsin(x)\nx + y = 2\na = b = c')
    expect(r.tasks.map((t) => [t.kind, t.startRaw])).toEqual([
      ['solve-linear', '2x + 3 = 7'],
      ['simplify', '(x+1)^2'],
    ])
    expect(r.errors.map((e) => e.line)).toEqual([4, 5, 6])
    expect(r.errors[0].id).toBeTruthy()
  })
})
