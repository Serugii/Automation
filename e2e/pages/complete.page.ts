import { type Page, type Locator } from '@playwright/test';

/** Завершення замовлення (checkout-complete.html). */
export class CompletePage {
  readonly header: Locator;

  constructor(page: Page) {
    this.header = page.getByTestId('complete-header');
  }
}
