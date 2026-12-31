import { defineConfig, devices } from '@playwright/test';

import { WEB_URL } from './e2e/support/config';

// End-to-end tests against the running stack (`make dev` in both repos). They start nothing: e2e/global-setup.ts
// checks it. Files are *.e2e.ts so Vitest (which collects *.test.ts) never picks them up.
export default defineConfig({
  testDir: './e2e',
  testMatch: ['**/*.setup.ts', '**/*.e2e.ts'],
  globalSetup: './e2e/global-setup.ts',
  // Tests share one database and the login limit is per account: run them one after another.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env['CI']),
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL: WEB_URL,
    locale: 'es-ES',
    // The interface animates (entrances, fades); the tests measure contrast and positions, so they run with the system
    // setting "reduce motion", which the interface honors by switching its animations off.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      testMatch: /.*\.e2e\.ts/,
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
});
