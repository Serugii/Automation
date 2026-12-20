import { test, expect } from '@playwright/test';
import { USERS } from './data';
import { catalogItem, login } from './helpers';

// Вхід у beforeEach, а не в beforeAll: кожен тест отримує нову сторінку
// й порожній кошик, тож тести не залежать один від одного.
test.describe('Каталог товарів', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, USERS.standard);
  });

  test('каталог містить шість товарів', async ({ page }) => {
    await expect(page.getByTestId('inventory-item')).toHaveCount(6);
  });

  test('сортування за зростанням ціни впорядковує список', async ({ page }) => {
    const prices = page.getByTestId('inventory-item-price');

    await page.getByTestId('product-sort-container').selectOption('lohi');

    // Очікувальне опитування замість одноразового читання значень:
    // перевірка повторюється, доки список не перемалюється
    await expect
      .poll(async () => {
        const numbers = (await prices.allTextContents()).map((t) =>
          Number(t.replace('$', '')),
        );
        return numbers.length === 6 &&
          numbers.every((n, i) => i === 0 || numbers[i - 1] <= n)
          ? 'sorted'
          : 'unsorted';
      })
      .toBe('sorted');
    await expect(prices.first()).toHaveText('$7.99');
    await expect(prices.last()).toHaveText('$49.99');
  });

  test('додавання товару оновлює лічильник кошика', async ({ page }) => {
    const badge = page.getByTestId('shopping-cart-badge');
    await expect(badge).toHaveCount(0);

    await catalogItem(page, 'Sauce Labs Backpack')
      .getByRole('button', { name: 'Add to cart' })
      .click();

    await expect(badge).toHaveText('1');
  });

  test('видалення товару очищає лічильник', async ({ page }) => {
    const item = catalogItem(page, 'Sauce Labs Bike Light');
    const badge = page.getByTestId('shopping-cart-badge');

    await item.getByRole('button', { name: 'Add to cart' }).click();
    await expect(badge).toHaveText('1');

    await item.getByRole('button', { name: 'Remove' }).click();
    await expect(badge).toHaveCount(0);
  });
});
