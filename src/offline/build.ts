// Assembles the downloadable worksheet: one HTML file = worksheet data + offline runtime (engine, UI, CSS).
import { collectVars, parse, type Lang, type Task } from '../engine'
import type { OfflineData } from './runtime'

const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function buildOfflineHtml(data: OfflineData, runtime: string): { html: string; sizeBytes: number } {
  // "<" is escaped in the data and "</script" in the runtime, so nothing can close the script early.
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  const safeRuntime = runtime.replace(/<\/script/gi, '<\\/script')
  const html = `<!doctype html>
<html lang="${data.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escHtml(
    data.title,
  )} — ClearEq (offline)</title></head><body><div id="app"></div><script>window.__CLEAREQ__=${json}</script><script>${safeRuntime}</script></body></html>
`
  return { html, sizeBytes: new TextEncoder().encode(html).length }
}

export interface CustomLineResult {
  tasks: Task[]
  errors: { line: number; en: string; id: string }[]
}

/** Teacher input: one equation or expression per line. "=" with one variable → solve; no "=" → simplify. */
export function tasksFromText(text: string): CustomLineResult {
  const tasks: Task[] = []
  const errors: CustomLineResult['errors'] = []
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .forEach((raw, i) => {
      if (!raw) return
      if (tasks.length + errors.length >= 20) return
      const p = parse(raw)
      if (!p.ok) return errors.push({ line: i + 1, en: p.error ?? 'Cannot read this line.', id: p.errorId ?? 'Baris tidak terbaca.' })
      const vars = [...collectVars(p.ast!)]
      if (p.ast!.type === 'relation') {
        if (p.ast!.ops!.length !== 1 || p.ast!.ops![0] !== '=' || vars.length !== 1)
          return errors.push({
            line: i + 1,
            en: 'Equations need one "=" and exactly one variable.',
            id: 'Persamaan perlu satu "=" dan tepat satu variabel.',
          })
        const v = vars[0]
        tasks.push({ id: `custom-${i + 1}`, kind: 'solve-linear', promptEn: `Solve for ${v}.`, promptId: `Tentukan nilai ${v}.`, startRaw: raw, source: 'synthetic' })
      } else {
        tasks.push({ id: `custom-${i + 1}`, kind: 'simplify', promptEn: 'Simplify.', promptId: 'Sederhanakan.', startRaw: raw, source: 'synthetic' })
      }
    })
  return { tasks, errors }
}

export function formatKB(bytes: number, lang: Lang) {
  const kb = (bytes / 1024).toFixed(1)
  return `${lang === 'id' ? kb.replace('.', ',') : kb} KB`
}
