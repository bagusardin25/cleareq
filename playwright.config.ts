// End-to-end and automated accessibility checks (PRD v2 M7). Runs against the production build (vite preview),
// so build first: `npm run verify` does build → e2e in order.
import { defineConfig, devices } from '@playwright/test'

// BASE_URL=https://cleareq.vercel.app npx playwright test  → runs the same suite against the live site.
const live = process.env.BASE_URL

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: live ?? 'http://localhost:4173',
    trace: 'off',
  },
  webServer: live
    ? undefined
    : {
        command: 'npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
})
