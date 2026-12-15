// The flagship loop with the keyboard only, the two output modes, the offline file, and the compact layout.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'
import { expectNoAxeViolations, recordSpeech, spoken, tabTo, withSettings } from './helpers'

test('flagship loop with the keyboard only: guess → explore → solve', async ({ page }) => {
  await page.goto('/#/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()

  const firstChoice = page.locator('.choice input').first()
  await tabTo(page, firstChoice)
  await page.keyboard.press('Space')
  await expect(firstChoice).toBeChecked()
  await tabTo(page, page.getByRole('button', { name: 'Check my guess' }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: /how ClearEq reads it/ })).toBeFocused()

  await tabTo(page, page.getByRole('button', { name: /Explore this equation/ }))
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/practice/)
  await expect(page.locator('#view-title')).toBeFocused()

  // Structure tree: ↓ in, → next, ↑ out — focus, highlight and transcript follow.
  await tabTo(page, page.locator('[role="tree"] [role="treeitem"]').first())
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('[role="treeitem"][data-node-id="r.0"]')).toBeFocused()
  await expect(page.locator('.slate [data-node-id="r.0"]')).toHaveClass(/is-current/)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('[role="treeitem"][data-node-id="r.0.1"]')).toBeFocused()
  await expect(page.locator('.transcript')).toContainText('denominator')
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('[role="treeitem"][data-node-id="r.0"]')).toBeFocused()

  // Workpad for task 1 ((2x - 1)/3 = x + 2): a wrong step (missing parens), then the right steps.
  const input = page.locator('#next-line')
  await tabTo(page, input)
  await page.keyboard.type('2x - 1/3 = x + 2')
  await page.keyboard.press('Enter')
  await expect(page.locator('.feedback')).toContainText('Not equivalent')
  await expect(page.locator('.feedback')).toContainText('parentheses')
  await input.press('Control+a')
  await page.keyboard.type('2x - 1 = 3x + 6')
  await page.keyboard.press('Enter')
  await expect(page.locator('.feedback')).toContainText('Equivalent')
  await page.keyboard.type('x = -7')
  await page.keyboard.press('Enter')
  await expect(page.locator('.feedback')).toContainText('Solved')
  await expect(page.locator('.feedback')).toBeFocused()
})

test('hint names one strategy for the next step, never the answer', async ({ page }) => {
  await page.goto('/#/practice')
  await page.getByRole('button', { name: 'Hint', exact: true }).click()
  const box = page.locator('.feedback.hint')
  await expect(box).toContainText('Clear the fraction first: multiply both sides by 3.')
  await expect(box).not.toContainText('x = -7')
  await page.locator('#next-line').fill('2x - 1 = 3x + 6')
  await page.getByRole('button', { name: 'Check step' }).click()
  await page.getByRole('button', { name: 'Hint', exact: true }).click()
  await expect(box).toContainText('subtract 3x from both sides')
})

test('screen-reader mode: no synthetic voice, one live region; speak-for-me mode: voice, live region off', async ({ page }) => {
  await recordSpeech(page)
  await withSettings(page, { mode: 'screenreader' })
  await page.goto('/#/practice')
  const live = page.locator('[aria-live="polite"][aria-atomic="true"]')
  await expect(live).toHaveCount(1)
  await page.getByRole('button', { name: 'In', exact: true }).click()
  await expect(live).toContainText('left side')
  expect(await spoken(page)).toEqual([])

  await page.getByText('Speak for me').click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0)
  await expect(page.locator('[aria-live="polite"]')).toHaveCount(0)
})

test('offline file: small, works with no network, keyboard-solvable, no axe violations', async ({ page, context }, testInfo) => {
  await page.goto('/#/offline')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Download/ }).click()])
  const file = testInfo.outputPath('worksheet.html')
  await download.saveAs(file)
  const bytes = readFileSync(file).byteLength
  console.log(`offline file size: ${bytes} bytes`)
  expect(bytes).toBeLessThan(60 * 1024)

  const offline = await context.newPage()
  const requests: string[] = []
  offline.on('request', (r) => {
    if (!r.url().startsWith('file:')) requests.push(r.url())
  })
  await offline.goto(pathToFileURL(file).href)
  await expect(offline.locator('h1')).toHaveText('Algebra practice')

  await tabTo(offline, offline.locator('[role="tree"] [role="treeitem"]').first())
  await offline.keyboard.press('ArrowDown')
  await expect(offline.locator('[role="treeitem"][data-id="r.0"]')).toBeFocused()
  await tabTo(offline, offline.locator('#next-line'))
  await offline.keyboard.type('2x - 1 = 3x + 6')
  await offline.keyboard.press('Enter')
  await expect(offline.locator('#feedback')).toContainText('Same solution')
  await offline.keyboard.type('x = -7')
  await offline.keyboard.press('Enter')
  await expect(offline.locator('#feedback')).toContainText('Solved')
  await expect(offline.locator('.fb')).toBeFocused()
  await expect(offline.locator('#savework')).toBeVisible()
  await offline.locator('[data-task="1"]').click()
  await offline.locator('#hint').click()
  await expect(offline.locator('#feedback')).toContainText('Remove the brackets after the minus sign')

  await expectNoAxeViolations(offline, 'offline file')
  expect(requests).toEqual([])
})

test('focus stays anchored on Next question; slate supports direct arrow navigation in self mode', async ({ page }) => {
  await page.goto('/#/')
  await page.getByRole('button', { name: 'Just show me the answer' }).click()
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.locator('#before-title')).toBeFocused()

  await page.goto('/#/practice')
  const slate = page.locator('.slate')
  await slate.focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('.slate [data-node-id="r.0"]')).toHaveClass(/is-current/)
  await expect(page.locator('.transcript')).toContainText('left side')
})

test.describe('compact screen (375 px)', () => {
  test.use({ viewport: { width: 375, height: 812 } })
  test('no horizontal scroll anywhere; the workpad is one tap away', async ({ page }) => {
    for (const route of ['#/', '#/practice', '#/offline', '#/evidence']) {
      await page.goto(`/${route}`)
      await page.locator('#view-title').waitFor()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, route).toBeLessThanOrEqual(0)
    }
    await page.goto('/#/practice')
    await expect(page.locator('#outline-body')).toBeHidden()
    await page.getByRole('button', { name: /Go to the workpad/ }).click()
    await expect(page.locator('#next-line')).toBeFocused()
  })

  test('screen-reader users always get the structure outline', async ({ page }) => {
    await withSettings(page, { mode: 'screenreader' })
    await page.goto('/#/practice')
    await expect(page.locator('#outline-body')).toBeVisible()
  })
})
