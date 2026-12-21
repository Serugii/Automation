import { type Page, type Locator } from '@playwright/test';
import { Header } from '../components/header.component';
import { OrderLines } from '../components/order-lines.component';

export class CartPage {
  readonly header: Header;
  readonly lines: OrderLines;
  readonly items: Locator;
  private readonly checkoutButton: Locator;

  constructor(page: Page) {
    this.header = new Header(page.getByTestId('primary-header'));
    this.lines = new OrderLines(page.locator('body'));
    this.items = this.lines.rows;
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
  }

  async remove(name: string): Promise<void> {
    await this.lines.remove(name);
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
