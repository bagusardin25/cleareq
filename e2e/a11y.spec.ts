// Automated WCAG 2.2 A/AA checks with axe-core, every view, light and dark, plus the interactive states.
// Automated checks find only part of the problems; real screen-reader tests are logged separately.
import { test } from '@playwright/test'
import { expectNoAxeViolations, withSettings } from './helpers'

const ROUTES = ['#/', '#/practice', '#/offline', '#/evidence']

for (const theme of ['light', 'dark'] as const) {
  for (const route of ROUTES) {
    test(`axe: ${route} (${theme})`, async ({ page }) => {
      await withSettings(page, { theme })
      await page.goto(`/${route}`)
      await page.locator('#view-title').waitFor()
      await expectNoAxeViolations(page, `${route} ${theme}`)
    })
  }
}

test('axe: quiz answered and revealed', async ({ page }) => {
  await page.goto('/#/')
  await page.locator('.choice').nth(1).click()
  await page.getByRole('button', { name: 'Check my guess' }).click()
  await page.getByRole('heading', { name: /how ClearEq reads it/ }).waitFor()
  await expectNoAxeViolations(page, 'quiz revealed')
})

test('axe: practice with a wrong step, settings open, Indonesian, screen-reader mode', async ({ page }) => {
  await withSettings(page, { lang: 'id', mode: 'screenreader' })
  await page.goto('/#/practice')
  await page.getByRole('button', { name: 'Pengaturan lain' }).click()
  await page.locator('#next-line').fill('x+3/x-1 = 2')
  await page.getByRole('button', { name: 'Cek langkah' }).click()
  await page.locator('.feedback').waitFor()
  await expectNoAxeViolations(page, 'practice states')
})

test('axe: offline builder with invalid teacher lines', async ({ page }) => {
  await page.goto('/#/offline')
  await page.locator('#ws-custom').fill('3x - 5 = 10\nsin(x)\nx + y = 2')
  await page.getByText(/Line 2:/).waitFor()
  await expectNoAxeViolations(page, 'offline builder errors')
})

test.describe('compact screen', () => {
  test.use({ viewport: { width: 375, height: 812 } })
  for (const route of ROUTES) {
    test(`axe: ${route} at 375 px`, async ({ page }) => {
      await page.goto(`/${route}`)
      await page.locator('#view-title').waitFor()
      await expectNoAxeViolations(page, `${route} 375`)
    })
  }
})
