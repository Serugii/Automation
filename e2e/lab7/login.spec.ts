import { test, expect, type Page } from '@playwright/test';

// Варіант 3. Сторінка /login: вхід із коректними та некоректними даними;
// перевірка тексту повідомлення та наявності кнопки виходу.

// Облікові дані навчального стенду публічні й наведені на самій сторінці
const VALID = { username: 'tomsmith', password: 'SuperSecretPassword!' };

/** Заповнює форму входу й натискає «Login». */
async function submitLogin(
  page: Page,
  username: string,
  password: string,
): Promise<void> {
  await page.getByLabel('Username', { exact: true }).fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
}

test.describe('Вхід на сторінці /login', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('коректні дані: повідомлення про успіх і кнопка виходу', async ({
    page,
  }) => {
    await submitLogin(page, VALID.username, VALID.password);

    await expect(page).toHaveURL(/\/secure$/);
    await expect(page.locator('#flash')).toContainText(
      'You logged into a secure area!',
    );
    await expect(page.getByRole('link', { name: 'Logout' })).toBeVisible();
  });

  test('некоректний пароль: повідомлення про помилку без кнопки виходу', async ({
    page,
  }) => {
    await submitLogin(page, VALID.username, 'wrong_password');

    await expect(page.locator('#flash')).toContainText(
      'Your password is invalid!',
    );
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('link', { name: 'Logout' })).toHaveCount(0);
  });
});
