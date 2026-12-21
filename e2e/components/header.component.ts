import { type Locator } from '@playwright/test';

/** Шапка з кошиком: присутня на кожній сторінці після входу. */
export class Header {
  readonly cartBadge: Locator;
  private readonly cartLink: Locator;

  constructor(root: Locator) {
    this.cartBadge = root.getByTestId('shopping-cart-badge');
    this.cartLink = root.getByTestId('shopping-cart-link');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
