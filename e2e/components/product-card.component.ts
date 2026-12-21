import { type Locator } from '@playwright/test';

/** Дані товару, прочитані з картки каталогу. */
export interface ProductData {
  name: string;
  price: string;
  description: string;
}

/**
 * Картка товару в каталозі. Усі внутрішні локатори будуються від кореня
 * (root), тому кнопка «Add to cart» належить саме цій картці, а не першій
 * кнопці на сторінці.
 */
export class ProductCard {
  readonly name: Locator;
  readonly price: Locator;
  readonly description: Locator;
  private readonly addButton: Locator;
  private readonly removeButton: Locator;

  constructor(readonly root: Locator) {
    this.name = root.getByTestId('inventory-item-name');
    this.price = root.getByTestId('inventory-item-price');
    this.description = root.getByTestId('inventory-item-desc');
    this.addButton = root.getByRole('button', { name: 'Add to cart' });
    this.removeButton = root.getByRole('button', { name: 'Remove' });
  }

  async addToCart(): Promise<void> {
    await this.addButton.click();
  }

  async remove(): Promise<void> {
    await this.removeButton.click();
  }

  /** Відкриває сторінку товару через посилання з назвою. */
  async openDetails(): Promise<void> {
    await this.name.click();
  }

  /** Зчитує назву, ціну й опис (читання, не перевірка). */
  async read(): Promise<ProductData> {
    return {
      name: await this.name.innerText(),
      price: await this.price.innerText(),
      description: await this.description.innerText(),
    };
  }
}
