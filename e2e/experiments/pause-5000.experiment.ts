import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { USERS } from '../data/users';

// Крок 6: вхід під performance_glitch_user, застосунок відповідає із затримкою.
test('Пауза 5000 мс і одноразова перевірка', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.loginAs(USERS.slow.username, USERS.slow.password);

  await page.waitForTimeout(5000);
  expect(page.url()).toContain('inventory');
});
