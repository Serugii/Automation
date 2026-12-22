import { test, expect } from './fixtures';
import { USERS } from './data/users';

// Еталони генеруються й порівнюються лише в контейнері.
// VISUAL_USER=problem_user запускає ті самі тести з тими самими еталонами.
test.describe('Візуальна регресія', { tag: '@visual' }, () => {
  test.beforeEach(async ({ context, loginPage, inventoryView }) => {
    if (process.env.VISUAL_USER !== USERS.problem.username) return;
    await context.clearCookies();
    await loginPage.open();
    await loginPage.loginAs(USERS.problem.username, USERS.problem.password);
    await expect(inventoryView.title).toBeVisible();
  });

  test('сторінка каталогу', async ({ inventoryPage, page }) => {
    await expect(inventoryPage.cards).toHaveCount(6);

    await expect(page).toHaveScreenshot('inventory.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
    });
  });

  test('кошик із товаром, динамічні елементи замасковано', async ({
    inventoryPage,
    cartPage,
    page,
  }) => {
    await inventoryPage.product('Sauce Labs Backpack').addToCart();
    await inventoryPage.header.openCart();
    await expect(cartPage.items).toHaveCount(1);

    await expect(page).toHaveScreenshot('cart.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
      mask: [inventoryPage.footer, inventoryPage.header.cartBadge],
    });
  });
});
