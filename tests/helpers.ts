import request from 'supertest';
import type { Express } from 'express';

export async function login(app: Express, email: string): Promise<string> {
  const res = await request(app)
    .post('/auth/login')
    .send({ email, password: 'Secret123' });
  // Якщо підготовка не вдалася, тест падає тут зі зрозумілою причиною
  if (res.status !== 200) throw new Error(`login failed: ${res.status}`);
  return res.body.accessToken;
}

export function makeOrderPayload(overrides: Partial<{ items: unknown }> = {}) {
  return { items: [{ sku: 'SKU-A', price: 500, qty: 1 }], ...overrides };
}

// Створює замовлення з одним товаром і повертає тіло відповіді.
// Для рівня basic: price 100 → total 160, 500 → 560, 1000 → 1000.
export async function createOrder(
  app: Express,
  token: string,
  price: number,
  qty = 1,
) {
  const res = await request(app)
    .post('/orders')
    .set('Authorization', `Bearer ${token}`)
    .send(makeOrderPayload({ items: [{ sku: 'SKU-A', price, qty }] }));
  if (res.status !== 201) throw new Error(`create failed: ${res.status}`);
  return res.body as { id: string; total: number };
}
