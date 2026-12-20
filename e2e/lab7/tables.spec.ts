import { test, expect } from '@playwright/test';

test.describe('Таблиця даних', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tables');
  });

  test('таблиця містить очікувану кількість рядків', async ({ page }) => {
    await expect(page.locator('#table1 tbody tr')).toHaveCount(4);
  });

  test('пошук рядка за вмістом комірки', async ({ page }) => {
    const row = page.locator('#table1 tbody tr').filter({ hasText: 'Conway' });

    await expect(row.locator('td').nth(2)).toHaveText('tconway@earthlink.net');
    await expect(row.locator('td').nth(3)).toHaveText('$50.00');
  });

  test('сортування за прізвищем упорядковує стовпець', async ({ page }) => {
    const lastNames = page.locator('#table1 tbody tr td:first-child');
    // На сторінці дві таблиці з однаковими заголовками, тому пошук
    // обмежено першою таблицею
    const header = page
      .locator('#table1')
      .getByRole('columnheader', { name: 'Last Name' });
    await expect(lastNames).toHaveCount(4);

    // Очікуване впорядкування обчислюється з самих даних, а не вписується
    // вручну. Опитування повторюється, доки таблиця не перемалюється,
    // бо allTextContents() читає значення лише один раз.
    await header.click();
    await expect
      .poll(async () => {
        const names = await lastNames.allTextContents();
        const ascending = [...names].sort((a, b) => a.localeCompare(b));
        return names.join() === ascending.join();
      })
      .toBe(true);

    await header.click();
    await expect
      .poll(async () => {
        const names = await lastNames.allTextContents();
        const descending = [...names].sort((a, b) => b.localeCompare(a));
        return names.join() === descending.join();
      })
      .toBe(true);
  });

  test('сума значень стовпця відповідає очікуваній', async ({ page }) => {
    const dues = page.locator('#table1 tbody tr td:nth-child(4)');
    await expect(dues).toHaveCount(4);

    const total = (await dues.allTextContents())
      .map((text) => Number(text.replace('$', '')))
      .reduce((sum, value) => sum + value, 0);

    // 50.00 + 51.00 + 100.00 + 50.00
    expect(total).toBeCloseTo(251.0, 2);
  });
});
