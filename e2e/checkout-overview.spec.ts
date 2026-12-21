import { test, expect } from './fixtures';
import { makeCustomer, pickProducts } from './data/factories';
import { formatCents, taxFor, toCents } from './data/money';

// Лабораторна 8, варіант 3. Сторінка огляду замовлення: компонент підсумків;
// перевірка суми, податку й загальної вартості відносно доданих товарів.
//
// Еталонні ціни беруться з каталогу під час прогону, а не вписані в тест.
// Набір товарів обирає Faker із фіксованим початковим значенням, тож він
// різний для різних тестів, але однаковий між прогонами одного тесту.

test.describe('Огляд замовлення: підсумки', () => {
  for (const count of [1, 3, 6]) {
    test(`сума, податок і загальна вартість для ${count} тов. відповідають доданим`, async ({
      inventoryPage,
      proceedToOverview,
      overviewPage,
    }) => {
      const chosen = pickProducts(await inventoryPage.names(), count);
      expect(new Set(chosen).size).toBe(count);

      // Еталон: ціни доданих товарів у каталозі, в центах
      let expectedSubtotal = 0;
      for (const name of chosen) {
        expectedSubtotal += toCents(
          (await inventoryPage.product(name).read()).price,
        );
      }
      const expectedTax = taxFor(expectedSubtotal);

      await proceedToOverview(chosen);

      // soft: у разі збою звіт покаже всі розбіжні суми, а не лише першу
      const { summary } = overviewPage;
      await expect
        .soft(summary.subtotalLabel)
        .toHaveText(`Item total: ${formatCents(expectedSubtotal)}`);
      await expect
        .soft(summary.taxLabel)
        .toHaveText(`Tax: ${formatCents(expectedTax)}`);
      await expect
        .soft(summary.totalLabel)
        .toHaveText(`Total: ${formatCents(expectedSubtotal + expectedTax)}`);
    });
  }

  test('рядки огляду відповідають доданим товарам, а вартість дорівнює їхній сумі', async ({
    inventoryPage,
    proceedToOverview,
    overviewPage,
  }) => {
    const chosen = pickProducts(await inventoryPage.names(), 3);
    const catalogPrices: Record<string, number> = {};
    for (const name of chosen) {
      catalogPrices[name] = toCents(
        (await inventoryPage.product(name).read()).price,
      );
    }

    await proceedToOverview(chosen);

    // Рядки огляду й кошика розмічені однаково: спершу чекаємо саме огляд
    await expect(overviewPage.summary.subtotalLabel).toBeVisible();
    await expect(overviewPage.items).toHaveCount(chosen.length);
    const names = await overviewPage.lines.names();
    expect([...names].sort()).toEqual([...chosen].sort());

    // Ціна кожного рядка збігається з каталогом, а «Item total» — із сумою рядків
    const prices = await overviewPage.lines.prices();
    expect(prices).toEqual(names.map((n) => catalogPrices[n]));
    const rowsSum = prices.reduce((a, b) => a + b, 0);
    const totals = await overviewPage.summary.totals();
    expect(totals.subtotal).toBe(rowsSum);
  });

  test('загальна вартість дорівнює сумі вартості товарів і податку', async ({
    inventoryPage,
    proceedToOverview,
    overviewPage,
  }) => {
    await proceedToOverview(pickProducts(await inventoryPage.names(), 2));

    await expect(overviewPage.summary.totalLabel).toBeVisible();
    const { subtotal, tax, total } = await overviewPage.summary.totals();

    expect(tax).toBe(taxFor(subtotal));
    expect(total).toBe(subtotal + tax);
  });

  test('видалення товару з кошика зменшує всі суми', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    overviewPage,
  }) => {
    // Тут підготовку виписано повністю: у сценарії є додаткова дія в кошику
    const [kept, removed] = pickProducts(await inventoryPage.names(), 2);
    const keptPrice = toCents((await inventoryPage.product(kept).read()).price);
    await inventoryPage.product(kept).addToCart();
    await inventoryPage.product(removed).addToCart();
    await inventoryPage.header.openCart();

    await cartPage.remove(removed);
    await expect(cartPage.items).toHaveCount(1);
    await cartPage.checkout();
    await checkoutPage.fillCustomer(makeCustomer());
    await checkoutPage.continue();

    await expect(overviewPage.items).toHaveCount(1);
    await expect(overviewPage.summary.subtotalLabel).toHaveText(
      `Item total: ${formatCents(keptPrice)}`,
    );
    await expect(overviewPage.summary.taxLabel).toHaveText(
      `Tax: ${formatCents(taxFor(keptPrice))}`,
    );
    await expect(overviewPage.summary.totalLabel).toHaveText(
      `Total: ${formatCents(keptPrice + taxFor(keptPrice))}`,
    );
  });
});
