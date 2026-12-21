// Грошові суми зберігаються в центах (цілі числа): так сума й податок
// порівнюються точно, без похибок дробових чисел.

/** Ставка податку в Swag Labs: 8 %. */
export const TAX_RATE = 0.08;

/** «$29.99» або «Item total: $29.99» → 2999. */
export function toCents(text: string): number {
  const match = /\$(\d+(?:\.\d{1,2})?)/.exec(text);
  if (!match) throw new Error(`У тексті «${text}» немає суми у форматі $0.00`);
  return Math.round(Number(match[1]) * 100);
}

/** Очікуваний податок із вартості товарів, округлений до цента. */
export function taxFor(subtotalCents: number): number {
  return Math.round(subtotalCents * TAX_RATE);
}

/** 3239 → «$32.39» (для повідомлень про помилки й назв кроків). */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
