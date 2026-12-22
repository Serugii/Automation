import { test, expect } from './fixtures';

// Згенеровано асистентом ШІ (техніка запиту В) і пройшло аудит.
// Очікувані значення записано явно: вимога «Z→A» та «від дорожчих».
test.describe('Сортування каталогу', () => {
  test('за назвою від Z до A', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('za');

    await expect(inventoryPage.cardNames).toHaveText([
      'Test.allTheThings() T-Shirt (Red)',
      'Sauce Labs Onesie',
      'Sauce Labs Fleece Jacket',
      'Sauce Labs Bolt T-Shirt',
      'Sauce Labs Bike Light',
      'Sauce Labs Backpack',
    ]);
  });

  test('за ціною від дорожчих до дешевших', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('hilo');

    await expect(inventoryPage.cardPrices).toHaveText([
      '$49.99',
      '$29.99',
      '$15.99',
      '$15.99',
      '$9.99',
      '$7.99',
    ]);
  });

  // Дописано після мутації M3: підпис вибраного сортування не перевірявся.
  test('підпис відповідає вибраному сортуванню', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('za');

    await expect(inventoryPage.activeSort).toHaveText('Name (Z to A)');
  });
});
