import { test, expect } from './fixtures';

// Лабораторна 6, варіант 3. Перехід до сторінки товару з каталогу: назва,
// ціна й опис на сторінці товару мають збігатися зі значеннями у списку.

test.describe('Перехід до сторінки товару', () => {
  test('назва, ціна й опис на сторінці товару збігаються зі списком', async ({
    page,
    inventoryPage,
    productDetailsPage,
  }) => {
    const card = inventoryPage.product('Sauce Labs Backpack');
    const expected = await card.read();

    // Захист від порожнього порівняння: «порожньо дорівнює порожньо»
    // не повинно вважатися успіхом
    expect(expected.name).toBe('Sauce Labs Backpack');
    expect(expected.price).toMatch(/^\$\d+\.\d{2}$/);
    expect(expected.description.length).toBeGreaterThan(0);

    await card.openDetails();

    await expect(page).toHaveURL(/inventory-item\.html\?id=\d+/);
    await productDetailsPage.waitUntilOpened();
    await expect(productDetailsPage.name).toHaveText(expected.name);
    await expect(productDetailsPage.price).toHaveText(expected.price);
    await expect(productDetailsPage.description).toHaveText(
      expected.description,
    );

    await productDetailsPage.backToProducts();
    await expect(page).toHaveURL(/inventory\.html/);
  });

  test('усі товари каталогу відкриваються з коректними даними', async ({
    page,
    inventoryPage,
    productDetailsPage,
  }) => {
    await expect(inventoryPage.cards).toHaveCount(6);
    const names = await inventoryPage.names();
    expect(new Set(names).size).toBe(6);

    for (const name of names) {
      await test.step(`товар «${name}»`, async () => {
        const card = inventoryPage.product(name);
        const expected = await card.read();

        await card.openDetails();

        await expect(page).toHaveURL(/inventory-item\.html\?id=\d+/);
        await productDetailsPage.waitUntilOpened();
        await expect(productDetailsPage.name).toHaveText(expected.name);
        await expect(productDetailsPage.price).toHaveText(expected.price);
        await expect(productDetailsPage.description).toHaveText(
          expected.description,
        );

        await productDetailsPage.backToProducts();
        await expect(page).toHaveURL(/inventory\.html/);
        await expect(inventoryPage.cards).toHaveCount(6);
      });
    }
  });
});
