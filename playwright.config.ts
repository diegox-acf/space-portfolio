import { defineConfig, devices } from '@playwright/test'

// BASE_URL points the tests at a deploy; otherwise they run against `pnpm start` (out/).
const deployURL = process.env.BASE_URL
const baseURL = deployURL ?? 'http://localhost:4173'
const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // CI has no GPU: the universe draws in software, so the tests that step the fake clock frame by
  // frame run about three times slower there. Timing requirements keep their own checks.
  timeout: isCI ? 90_000 : 30_000,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'laptop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'phone',
      // One pixel for each point: a phone draws at two (D-164), four times the work for a machine that
      // draws in software. failure.spec.ts checks how sharp it is with its own screen.
      use: { ...devices['Pixel 7'], deviceScaleFactor: 1 },
    },
  ],
  ...(deployURL
    ? {}
    : {
        webServer: {
          command: 'pnpm start',
          url: baseURL,
          reuseExistingServer: !isCI,
        },
      }),
})
