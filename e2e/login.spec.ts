import { test, expect } from './fixtures';
import { USERS } from './data/users';

test.describe('Вхід до системи', () => {
  // Проєкт chromium підвантажує збережений стан автентифікації. Тестам входу
  // він заважає: без скидання вони пройшли б без жодного входу.
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('без збереженого стану каталог недоступний', async ({
    page,
    loginPage,
  }) => {
    await page.goto('/inventory.html');

    await expect(loginPage.error).toContainText(/when you are logged in/i);
  });

  test(
    'користувач із коректними даними потрапляє до каталогу',
    { tag: '@smoke' },
    async ({ page, loginPage, inventoryView }) => {
      await loginPage.loginAs(USERS.standard.username, USERS.standard.password);

      await expect(page).toHaveURL(/inventory\.html/);
      await expect(inventoryView.title).toHaveText('Products');
    },
  );

  test('заблокований користувач отримує повідомлення про помилку', async ({
    page,
    loginPage,
  }) => {
    await loginPage.loginAs(USERS.locked.username, USERS.locked.password);

    await expect(loginPage.error).toBeVisible();
    await expect(loginPage.error).toContainText(/locked out/i);
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('порожні поля не пропускають до системи', async ({
    page,
    loginPage,
  }) => {
    await loginPage.loginAs('', '');

    await expect(loginPage.error).toContainText(/Username is required/i);
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('невірний пароль не пропускає до системи', async ({
    page,
    loginPage,
  }) => {
    await loginPage.loginAs(USERS.standard.username, 'wrong_password');

    await expect(loginPage.error).toContainText(/do not match any user/i);
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('порожній пароль не пропускає до системи', async ({
    page,
    loginPage,
  }) => {
    await loginPage.loginAs(USERS.standard.username, '');

    await expect(loginPage.error).toContainText(/Password is required/i);
    await expect(page).not.toHaveURL(/inventory/);
  });
});
