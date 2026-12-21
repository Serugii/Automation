import { test as base, expect } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { LoginPage } from '../pages/login.page';
import { InventoryPage } from '../pages/inventory.page';
import { ProductDetailsPage } from '../pages/product-details.page';
import { CartPage } from '../pages/cart.page';
import { CheckoutPage } from '../pages/checkout.page';
import { OverviewPage } from '../pages/overview.page';
import { CompletePage } from '../pages/complete.page';
import { makeCustomer } from '../data/factories';

type Pages = {
  loginPage: LoginPage;
  /** Каталог, уже відкритий під збереженим користувачем. */
  inventoryPage: InventoryPage;
  /** Об'єкт каталогу без переходу: для сторінки, на яку тест потрапляє сам. */
  inventoryView: InventoryPage;
  productDetailsPage: ProductDetailsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  overviewPage: OverviewPage;
  completePage: CompletePage;
};

type Flows = {
  /**
   * Підготовка стану: додає товари з каталогу, проходить кошик і форму
   * покупця та зупиняється на сторінці огляду замовлення.
   */
  proceedToOverview: (productNames: string[]) => Promise<void>;
  /** Автоматична фікстура: фіксує початкове значення Faker для кожного тесту. */
  seedFaker: void;
};

/** Стабільне число з рядка: початкове значення генератора з назви тесту. */
function hash(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export const test = base.extend<Pages & Flows>({
  seedFaker: [
    // Playwright вимагає деструктуризацію першого аргументу, навіть порожню
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, testInfo) => {
      faker.seed(hash(testInfo.titlePath.join(' > ')));
      await use();
    },
    { auto: true },
  ],

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    const inventory = new InventoryPage(page);
    await inventory.open();
    await use(inventory);
  },
  inventoryView: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  productDetailsPage: async ({ page }, use) => {
    await use(new ProductDetailsPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  overviewPage: async ({ page }, use) => {
    await use(new OverviewPage(page));
  },
  completePage: async ({ page }, use) => {
    await use(new CompletePage(page));
  },

  proceedToOverview: async ({ inventoryPage, cartPage, checkoutPage }, use) => {
    await use(async (productNames) => {
      for (const name of productNames) {
        await inventoryPage.product(name).addToCart();
      }
      await inventoryPage.header.openCart();
      await cartPage.checkout();
      await checkoutPage.fillCustomer(makeCustomer());
      await checkoutPage.continue();
    });
  },
});

export { expect };
