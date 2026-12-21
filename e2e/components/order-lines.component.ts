import { type Locator } from '@playwright/test';
import { toCents } from '../data/money';

/**
 * Рядки товарів у кошику й на сторінці огляду замовлення. Розмітка рядка
 * на обох сторінках однакова, тому це один компонент, а не два дублікати.
 */
export class OrderLines {
  readonly rows: Locator;

  constructor(root: Locator) {
    this.rows = root.getByTestId('inventory-item');
  }

  /** Рядок за назвою товару, а не за номером позиції. */
  row(name: string): Locator {
    return this.rows.filter({ hasText: name });
  }

  async names(): Promise<string[]> {
    return this.rows.getByTestId('inventory-item-name').allInnerTexts();
  }

  /** Ціни позицій у центах. */
  async prices(): Promise<number[]> {
    const texts = await this.rows
      .getByTestId('inventory-item-price')
      .allInnerTexts();
    return texts.map(toCents);
  }

  /** Видаляє позицію (кнопка є лише в кошику). */
  async remove(name: string): Promise<void> {
    await this.row(name).getByRole('button', { name: 'Remove' }).click();
  }
}
