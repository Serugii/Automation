import { test, expect } from './fixtures';
import { makeCustomer, type Customer } from './data/factories';

// Лабораторна 8, частина 1: оформлення замовлення. Кроки підготовки тут
// навмисно виписано в кожному тесті (DAMP): з тексту видно весь сценарій.
test.describe('Оформлення замовлення', () => {
  test(
    'оформлення замовлення завершується подякою',
    { tag: '@smoke' },
    async ({
      inventoryPage,
      cartPage,
      checkoutPage,
      overviewPage,
      completePage,
    }) => {
      await test.step('Додати товар до кошика', async () => {
        await inventoryPage.product('Sauce Labs Bike Light').addToCart();
      });
      await test.step('Перейти до оформлення', async () => {
        await inventoryPage.header.openCart();
        await cartPage.checkout();
      });
      await test.step('Заповнити дані покупця', async () => {
        await checkoutPage.fillCustomer(makeCustomer());
        await checkoutPage.continue();
      });
      await test.step('Підтвердити замовлення', async () => {
        await overviewPage.finish();
      });
      await test.step('Перевірити подяку за замовлення', async () => {
        await expect(completePage.header).toHaveText(
          'Thank you for your order!',
        );
      });
    },
  );

  // Фабрика задає лише поле, що перевіряється: з тексту тесту видно, що саме
  // робить дані некоректними.
  const invalid: {
    field: string;
    override: Partial<Customer>;
    error: RegExp;
  }[] = [
    {
      field: 'імені',
      override: { firstName: '' },
      error: /First Name is required/,
    },
    {
      field: 'прізвища',
      override: { lastName: '' },
      error: /Last Name is required/,
    },
    {
      field: 'поштового індексу',
      override: { postalCode: '' },
      error: /Postal Code is required/,
    },
  ];

  for (const { field, override, error } of invalid) {
    test(`порожнє значення ${field} блокує оформлення`, async ({
      page,
      inventoryPage,
      cartPage,
      checkoutPage,
    }) => {
      await inventoryPage.product('Sauce Labs Onesie').addToCart();
      await inventoryPage.header.openCart();
      await cartPage.checkout();
      await checkoutPage.fillCustomer(makeCustomer(override));
      await checkoutPage.continue();

      await expect(checkoutPage.error).toContainText(error);
      await expect(page).toHaveURL(/checkout-step-one/);
    });
  }
});
