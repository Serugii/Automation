import { defineConfig, devices } from '@playwright/test';
import { AUTH_FILE } from './e2e/data/auth';

// Адреса стенду. Якщо зовнішня мережа недоступна, викладач повідомляє
// адресу локального стенду, яку задають змінною середовища:
//   SAUCEDEMO_URL=http://localhost:8080 npm run e2e
const baseURL = process.env.SAUCEDEMO_URL ?? 'https://www.saucedemo.com';

export default defineConfig({
  // E2E-тести окремо від модульних тестів Vitest (tests/**/*.test.ts)
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  // Тести лабораторної 7 (інший стенд) мають власну конфігурацію
  testIgnore: '**/lab7/**',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  // Без назви ОС у шляху: локальний запуск порівнюється з еталоном із
  // контейнера й показує відсоток розбіжності (лабораторна № 10, крок 5).
  snapshotPathTemplate:
    '{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // У конвеєрі одна повторна спроба: відрізняє нестабільний тест від зламаного
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright', { resultsDir: 'allure-results' }],
  ],
  use: {
    baseURL,
    // Swag Labs позначає елементи атрибутом data-test, а не data-testid,
    // який Playwright очікує за замовчуванням
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
  },
  projects: [
    // Підготовка: вхід виконується один раз, стан сесії зберігається у файл
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILE },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], storageState: AUTH_FILE },
      dependencies: ['setup'],
    },
  ],
});
