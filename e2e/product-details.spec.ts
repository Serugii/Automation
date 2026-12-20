import { test, expect, type Page } from '@playwright/test';
import { USERS } from './data';
import { catalogItem, login } from './helpers';

// Варіант 3. Перехід до сторінки товару з каталогу: назва, ціна й опис
// на сторінці товару мають збігатися зі значеннями у списку.

interface ProductData {
  name: string;
  price: string;
  description: string;
}

/** Зчитує назву, ціну й опис товару з його картки в каталозі. */
async function readFromCatalog(page: Page, name: string): Promise<ProductData> {
  const item = catalogItem(page, name);
  return {
    name: await item.getByTestId('inventory-item-name').innerText(),
    price: await item.getByTestId('inventory-item-price').innerText(),
    description: await item.getByTestId('inventory-item-desc').innerText(),
  };
}

/** Відкриває товар через посилання з назвою й перевіряє сторінку товару. */
async function openAndVerify(page: Page, expected: ProductData): Promise<void> {
  await catalogItem(page, expected.name)
    .getByTestId('inventory-item-name')
    .click();

  await expect(page).toHaveURL(/inventory-item\.html\?id=\d+/);
  await expect(page.getByTestId('inventory-item-name')).toHaveText(
    expected.name,
  );
  await expect(page.getByTestId('inventory-item-price')).toHaveText(
    expected.price,
  );
  await expect(page.getByTestId('inventory-item-desc')).toHaveText(
    expected.description,
  );
}

test.describe('Перехід до сторінки товару', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, USERS.standard);
  });

  test('назва, ціна й опис на сторінці товару збігаються зі списком', async ({
    page,
  }) => {
    const expected = await readFromCatalog(page, 'Sauce Labs Backpack');

    // Захист від порожнього порівняння: «порожньо дорівнює порожньо»
    // не повинно вважатися успіхом
    expect(expected.name).toBe('Sauce Labs Backpack');
    expect(expected.price).toMatch(/^\$\d+\.\d{2}$/);
    expect(expected.description.length).toBeGreaterThan(0);

    await openAndVerify(page, expected);

    await page.getByRole('button', { name: 'Back to products' }).click();
    await expect(page).toHaveURL(/inventory\.html/);
  });

  test('усі товари каталогу відкриваються з коректними даними', async ({
    page,
  }) => {
    const items = page.getByTestId('inventory-item');
    await expect(items).toHaveCount(6);
    const names = await page.getByTestId('inventory-item-name').allInnerTexts();
    expect(new Set(names).size).toBe(6);

    for (const name of names) {
      await test.step(`товар «${name}»`, async () => {
        const expected = await readFromCatalog(page, name);
        await openAndVerify(page, expected);

        await page.getByRole('button', { name: 'Back to products' }).click();
        await expect(page).toHaveURL(/inventory\.html/);
        await expect(items).toHaveCount(6);
      });
    }
  });
});
