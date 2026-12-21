import { type Page, type Locator } from '@playwright/test';
import { type ProductData } from '../components/product-card.component';

/** Сторінка окремого товару (inventory-item.html?id=N). */
export class ProductDetailsPage {
  readonly name: Locator;
  readonly price: Locator;
  readonly description: Locator;
  private readonly backButton: Locator;

  constructor(page: Page) {
    this.name = page.getByTestId('inventory-item-name');
    this.price = page.getByTestId('inventory-item-price');
    this.description = page.getByTestId('inventory-item-desc');
    this.backButton = page.getByRole('button', { name: 'Back to products' });
  }

  /**
   * Чекає, доки сторінка товару справді відмалювалась. Адреса в SPA змінюється
   * раніше, ніж замінюється вміст, і в цей момент назви, ціни й описи ще
   * належать каталогу (шість збігів замість одного). Кнопка «Back to products»
   * є лише на сторінці товару. Це очікування, а не твердження.
   */
  async waitUntilOpened(): Promise<void> {
    await this.backButton.waitFor({ state: 'visible' });
  }

  async backToProducts(): Promise<void> {
    await this.backButton.click();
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
