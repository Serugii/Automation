import { defineConfig, devices } from '@playwright/test';

// Окрема конфігурація для експерименту з кроку 6. Файли *.experiment.ts
// навмисно містять waitForTimeout, тому в звичайний набір (npm run e2e)
// вони не потрапляють.
export default defineConfig({
  testDir: './e2e/experiments',
  testMatch: '**/*.experiment.ts',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  // Один працівник, щоб загальний час прогону був співставним між варіантами
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.SAUCEDEMO_URL ?? 'https://www.saucedemo.com',
    testIdAttribute: 'data-test',
    actionTimeout: 10_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
