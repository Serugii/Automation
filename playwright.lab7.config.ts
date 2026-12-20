import { defineConfig, devices } from '@playwright/test';

// Конфігурація лабораторної роботи № 7. Стенд інший (The Internet), тому
// набір тестів і конфігурація окремі від e2e-тестів Swag Labs (лабораторна 6).
// Якщо зовнішня мережа недоступна, адресу локального стенду повідомляє
// викладач, її задають змінною середовища:
//   THE_INTERNET_URL=http://localhost:9292 npm run e2e:lab7
const baseURL =
  process.env.THE_INTERNET_URL ?? 'https://the-internet.herokuapp.com';

export default defineConfig({
  testDir: './e2e/lab7',
  testMatch: '**/*.spec.ts',
  // Безкоштовний хостинг стенду може відповідати кілька секунд після паузи,
  // тому ліміти більші, ніж у лабораторній 6
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Окремі каталоги, щоб не затирати звіт і результати лабораторної 6
  outputDir: 'test-results-lab7',
  reporter: [
    ['html', { open: 'never', outputFolder: 'playwright-report-lab7' }],
    ['list'],
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
