import { type Page, type Locator } from '@playwright/test';
import { OrderLines } from '../components/order-lines.component';
import { OrderSummary } from '../components/order-summary.component';

/** Крок 2 оформлення: огляд замовлення (checkout-step-two.html). */
export class OverviewPage {
  readonly lines: OrderLines;
  readonly items: Locator;
  readonly summary: OrderSummary;
  private readonly finishButton: Locator;

  constructor(page: Page) {
    this.lines = new OrderLines(page.locator('body'));
    this.items = this.lines.rows;
    // Контейнер блоку підсумків (клас summary_info): окремого тестового
    // атрибута в нього немає, тому корінь компонента задано за класом.
    this.summary = new OrderSummary(page.locator('.summary_info'));
    this.finishButton = page.getByRole('button', { name: 'Finish' });
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
