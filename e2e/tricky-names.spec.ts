import { test, expect } from './fixtures';
import { makeCustomer } from './data/factories';
import names from '../tests/data/tricky-last-names.json' with { type: 'json' };

// Дані згенеровано асистентом один раз і збережено у файл: прогін детермінований.
test.describe('Форма замовлення: нетипові прізвища', () => {
  for (const { value, reason } of names) {
    test(`прізвище: ${reason}`, async ({
      inventoryPage,
      cartPage,
      checkoutPage,
      overviewPage,
    }) => {
      await inventoryPage.product('Sauce Labs Onesie').addToCart();
      await inventoryPage.header.openCart();
      await cartPage.checkout();
      await checkoutPage.fillCustomer(makeCustomer({ lastName: value }));
      await checkoutPage.continue();

      if (value === '') {
        await expect(checkoutPage.error).toContainText('Last Name is required');
      } else {
        await expect(overviewPage.summary.totalLabel).toBeVisible();
      }
    });
  }
});
