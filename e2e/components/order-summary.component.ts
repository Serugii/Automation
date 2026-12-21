import { type Locator } from '@playwright/test';
import { toCents } from '../data/money';

/** Суми замовлення в центах: ціле число уникає похибок дробової арифметики. */
export interface OrderTotals {
  subtotal: number;
  tax: number;
  total: number;
}

/**
 * Блок підсумків на сторінці огляду замовлення: вартість товарів, податок,
 * загальна сума. Локатори будуються від кореня блоку.
 */
export class OrderSummary {
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;

  constructor(readonly root: Locator) {
    this.subtotalLabel = root.getByTestId('subtotal-label');
    this.taxLabel = root.getByTestId('tax-label');
    this.totalLabel = root.getByTestId('total-label');
  }

  /** Читає всі три суми блоку в центах (читання, не перевірка). */
  async totals(): Promise<OrderTotals> {
    return {
      subtotal: toCents(await this.subtotalLabel.innerText()),
      tax: toCents(await this.taxLabel.innerText()),
      total: toCents(await this.totalLabel.innerText()),
    };
  }
}
