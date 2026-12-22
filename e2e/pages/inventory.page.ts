import { type Page, type Locator } from '@playwright/test';
import { Header } from '../components/header.component';
import { ProductCard } from '../components/product-card.component';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage {
  readonly header: Header;
  readonly title: Locator;
  readonly cards: Locator;
  readonly cardNames: Locator;
  readonly cardPrices: Locator;
  /** Підпис вибраного способу сортування. */
  readonly activeSort: Locator;
  /** Динамічний текст підвалу (рік): маскується у візуальних тестах. */
  readonly footer: Locator;
  private readonly sort: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page.getByTestId('primary-header'));
    this.title = page.getByTestId('title');
    this.cards = page.getByTestId('inventory-item');
    this.footer = page.getByTestId('footer-copy');
    this.cardNames = this.cards.getByTestId('inventory-item-name');
    this.cardPrices = this.cards.getByTestId('inventory-item-price');
    this.activeSort = page.getByTestId('active-option');
    this.sort = page.getByTestId('product-sort-container');
  }

  async open(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  /** Картка товару за назвою, а не за номером позиції. */
  product(name: string): ProductCard {
    return new ProductCard(this.cards.filter({ hasText: name }));
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sort.selectOption(option);
  }

  /** Назви товарів у поточному порядку списку. */
  async names(): Promise<string[]> {
    return this.cards.getByTestId('inventory-item-name').allInnerTexts();
  }

  /** Ціни у доларах у поточному порядку списку. */
  async prices(): Promise<number[]> {
    const texts = await this.cards
      .getByTestId('inventory-item-price')
      .allInnerTexts();
    return texts.map((t) => Number(t.replace('$', '')));
  }
}
