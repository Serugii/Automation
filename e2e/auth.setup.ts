import { test as setup, expect } from '@playwright/test';
import { LoginPage } from './pages/login.page';
import { USERS } from './data/users';
import { AUTH_FILE } from './data/auth';

// Вхід виконується один раз; стан сесії зберігається у файл і підвантажується
// в усі тести проєкту chromium/firefox (див. playwright.config.ts).
setup('вхід стандартного користувача', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.loginAs(USERS.standard.username, USERS.standard.password);
  await expect(page).toHaveURL(/inventory\.html/);
  await page.context().storageState({ path: AUTH_FILE });
});
