import { test, expect } from '@playwright/test';
import { USERS } from '../data';

// Крок 6: вхід під performance_glitch_user, застосунок відповідає із затримкою.
test('Пауза 5000 мс і одноразова перевірка', async ({ page }) => {
  await page.goto('/');
  await page.getByPlaceholder('Username').fill(USERS.slow.username);
  await page.getByPlaceholder('Password').fill(USERS.slow.password);
  await page.getByRole('button', { name: 'Login' }).click();

  await page.waitForTimeout(5000);
  expect(page.url()).toContain('inventory');
});
