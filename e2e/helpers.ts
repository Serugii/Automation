import { expect, type Page } from '@playwright/test';
import type { User } from './data';

/** Виконує вхід і чекає, поки відкриється каталог. */
export async function login(page: Page, user: User): Promise<void> {
  await page.goto('/');
  await page.getByPlaceholder('Username').fill(user.username);
  await page.getByPlaceholder('Password').fill(user.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/inventory\.html/);
}

/** Картка товару в каталозі, знайдена за назвою, а не за номером позиції. */
export function catalogItem(page: Page, name: string) {
  return page.getByTestId('inventory-item').filter({ hasText: name });
}
