import { test, expect } from './fixtures';

// Вхід виконано один раз у auth.setup.ts; фікстура inventoryPage відкриває
// каталог. Кожен тест працює в новому контексті браузера з порожнім кошиком,
// тож тести не залежать один від одного.
test.describe('Каталог товарів', () => {
  test('каталог містить шість товарів', async ({ inventoryPage }) => {
    await expect(inventoryPage.cards).toHaveCount(7);
  });

  test('сортування за зростанням ціни впорядковує список', async ({
    inventoryPage,
  }) => {
    await inventoryPage.sortBy('lohi');

    // Очікувальне опитування замість одноразового читання значень:
    // перевірка повторюється, доки список не перемалюється
    await expect
      .poll(async () => {
        const prices = await inventoryPage.prices();
        return prices.length === 6 &&
          prices.every((n, i) => i === 0 || prices[i - 1] <= n)
          ? 'sorted'
          : 'unsorted';
      })
      .toBe('sorted');

    const prices = await inventoryPage.prices();
    expect(prices[0]).toBe(7.99);
    expect(prices[prices.length - 1]).toBe(49.99);
  });

  test(
    'додавання товару оновлює лічильник кошика',
    { tag: '@smoke' },
    async ({ inventoryPage }) => {
      await expect(inventoryPage.header.cartBadge).toHaveCount(0);

      await inventoryPage.product('Sauce Labs Backpack').addToCart();

      await expect(inventoryPage.header.cartBadge).toHaveText('1');
    },
  );

  test('видалення товару очищає лічильник', async ({ inventoryPage }) => {
    const item = inventoryPage.product('Sauce Labs Bike Light');

    await item.addToCart();
    await expect(inventoryPage.header.cartBadge).toHaveText('1');

    await item.remove();
    await expect(inventoryPage.header.cartBadge).toHaveCount(0);
  });
});
