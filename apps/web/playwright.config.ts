import { defineConfig, devices } from '@playwright/test';

/**
 * Web E2E tests. Run with: npx playwright test
 *
 * Prerequisites:
 * - API running at http://localhost:8080 (AUTH_ENABLED=false)
 * - Either start web with `npm run dev` and set baseURL below, or use webServer to start it.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  // Optional: start web app when running tests (API must already be running)
  webServer: process.env.CI
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
        env: { ...process.env, VITE_API_BASE_URL: 'http://localhost:8080' },
      },
});
