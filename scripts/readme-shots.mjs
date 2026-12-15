// Regenerates the README screenshots from the production build (light theme, synthetic content only).
// Usage: npm run build && node scripts/readme-shots.mjs
import { preview } from 'vite'
import { chromium } from '@playwright/test'

const server = await preview({ preview: { port: 4174, strictPort: true }, logLevel: 'silent' })
const base = 'http://localhost:4174'
const browser = await chromium.launch()

async function shoot(route, out, { width, height }, prep) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: 'light' })
  const page = await context.newPage()
  await page.addInitScript(() => localStorage.setItem('cleareq.settings.v1', JSON.stringify({ theme: 'light' })))
  await page.goto(base + route)
  await page.locator('#view-title').waitFor()
  if (prep) await prep(page)
  await page.screenshot({ path: out, type: 'jpeg', quality: 85 })
  await context.close()
  console.log('wrote', out)
}

// 1. Landing: listen → guess → compare.
await shoot('/#/', '.github/readme/landing.jpg', { width: 1280, height: 800 })

// 2. Practice: inside the numerator, and a step that forgot the fraction's parentheses.
await shoot('/#/practice', '.github/readme/practice.jpg', { width: 1280, height: 1010 }, async (page) => {
  await page.locator('[role="tree"] [role="treeitem"]').first().focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.locator('#next-line').fill('2x - 1/3 = x + 2')
  await page.getByRole('button', { name: 'Check step' }).click()
  await page.locator('.feedback').waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
})

// 3. Phone: the same explorer at 390 px.
await shoot('/#/practice', '.github/readme/mobile.jpg', { width: 390, height: 844 }, async (page) => {
  await page.getByRole('button', { name: 'In', exact: true }).click()
})

// 4. Offline worksheet builder with a measured file size.
await shoot('/#/offline', '.github/readme/offline.jpg', { width: 1280, height: 800 })

await browser.close()
await new Promise((resolve) => server.httpServer.close(resolve))
