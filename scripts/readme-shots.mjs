// Regenerates the README screenshots from the production build (synthetic content only).
// Usage: npm run build && node scripts/readme-shots.mjs
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { preview } from 'vite'
import { chromium } from '@playwright/test'

const server = await preview({ preview: { port: 4174, strictPort: true }, logLevel: 'silent' })
const base = 'http://localhost:4174'
const dir = '.github/readme'
const browser = await chromium.launch()

const DESKTOP = { width: 1280, height: 800 }
const PHONE = { width: 390, height: 844 }

/** Opens a route with the given settings and returns the page (the caller closes its context). */
async function open(route, { viewport = DESKTOP, scale = 2, settings = {}, offline = false } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme: 'light', isMobile: viewport.width < 500, hasTouch: viewport.width < 500 })
  const page = await context.newPage()
  await page.addInitScript((s) => localStorage.setItem('cleareq.settings.v1', JSON.stringify(s)), { theme: 'light', ...settings })
  if (offline) await context.setOffline(true)
  if (route) {
    await page.goto(route.startsWith('file:') ? route : base + route)
    if (!route.startsWith('file:')) await page.locator('#view-title').waitFor()
  }
  return page
}
async function save(target, name) {
  // Stop any speech first, so the "Speaking" bar is not in the picture.
  const page = 'page' in target ? target.page() : target
  await page.evaluate(() => window.speechSynthesis?.cancel())
  await page.locator('.speaking-bar').waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {})
  await page.waitForTimeout(400) // let the highlight's colour transition finish
  const out = join(dir, name)
  await target.screenshot({ path: out, type: 'jpeg', quality: 82 })
  console.log('wrote', out)
}
const done = (page) => page.context().close()

// Hero: the landing page, listen → guess → compare.
{
  const page = await open('/#/', { scale: 1 })
  await save(page, 'landing.jpg')
  await done(page)
}

// 1. After guessing: ClearEq's reading next to the three look-alikes.
{
  const page = await open('/#/')
  await page.getByRole('button', { name: 'Just show me the answer' }).click()
  await page.locator('.reveal').waitFor()
  await save(page.locator('.panel-primary'), 'reveal.jpg')
  await done(page)
}

// 2. Explore: inside the numerator of (2x − 1)/3.
{
  const page = await open('/#/practice')
  await page.locator('.slate').focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await save(page.locator('section[aria-labelledby="explorer-title"]'), 'explore.jpg')
  await done(page)
}

// 3. A step that forgot the fraction's brackets: read back, checked, explained.
{
  const page = await open('/#/practice')
  await page.locator('#next-line').fill('2x - 1/3 = x + 2')
  await page.getByRole('button', { name: 'Check step' }).click()
  await page.locator('.feedback').waitFor()
  await save(page.locator('section[aria-labelledby="workpad-title"]'), 'check.jpg')
  await done(page)
}

// 4. A hint after a correct first step, then the solved state.
{
  const page = await open('/#/practice')
  await page.locator('#next-line').fill('2x - 1 = 3x + 6')
  await page.getByRole('button', { name: 'Check step' }).click()
  await page.getByRole('button', { name: 'Hint', exact: true }).click()
  await page.locator('.feedback.hint').waitFor()
  await save(page.locator('section[aria-labelledby="workpad-title"]'), 'hint.jpg')
  await done(page)
}

// 5. The whole interface and its speech in Bahasa Indonesia.
{
  const page = await open('/#/practice', { scale: 1, settings: { lang: 'id' } })
  await page.locator('.slate').focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.evaluate(() => window.scrollTo(0, 0))
  await save(page, 'bahasa.jpg')
  await done(page)
}

// 6. Offline worksheet builder with a measured file size.
{
  const page = await open('/#/offline', { scale: 1 })
  await page.getByText('Practice tasks to include').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90))
  await save(page, 'offline.jpg')
  await done(page)
}

// 7. Evidence: automated checks, measured.
{
  const page = await open('/#/evidence')
  await save(page.locator('section[aria-labelledby="ev-auto"]'), 'evidence.jpg')
  await done(page)
}

// 8. Dark theme, larger text.
{
  const page = await open('/#/practice', { scale: 1, settings: { theme: 'dark', textScale: 1.25 } })
  await page.locator('.slate').focus()
  await page.keyboard.press('ArrowDown')
  await page.evaluate(() => window.scrollTo(0, 0))
  await save(page, 'dark.jpg')
  await done(page)
}

// Phone: the explorer at 390 px.
{
  const page = await open('/#/practice', { viewport: PHONE })
  await page.getByRole('button', { name: 'In', exact: true }).click()
  await save(page, 'mobile.jpg')
  await done(page)
}

// Phone: the downloaded worksheet, opened with the network switched off, one step checked.
{
  const builder = await open('/#/offline', { scale: 1 })
  const [download] = await Promise.all([builder.waitForEvent('download'), builder.getByRole('button', { name: /^Download/ }).click()])
  const file = join(mkdtempSync(join(tmpdir(), 'cleareq-')), 'algebra-practice.html')
  await download.saveAs(file)
  await done(builder)
  const page = await open(pathToFileURL(file).href, { viewport: PHONE, offline: true })
  await page.locator('#next-line').fill('2x - 1 = 3x + 6')
  await page.locator('#next-line').press('Enter')
  await page.locator('#feedback').getByText('Same solution').waitFor()
  await page.locator('#next-line').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await save(page, 'offline-phone.jpg')
  await done(page)
}

await browser.close()
await new Promise((resolve) => server.httpServer.close(resolve))
