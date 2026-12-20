import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { createOrder, login } from './helpers';
import { expectSchema } from './schema';
import { errorSchema, orderListSchema } from './schemas/order.schema';

// Варіант 3: GET /orders?minTotal=&maxTotal=
//
// Сценарії та очікувані коди:
//   фільтр у межах діапазону, межі включно ........ 200
//   без параметрів ................................ 200 (усі власні замовлення)
//   нечислове / від’ємне / порожнє значення ....... 400 INVALID_MIN_TOTAL | INVALID_MAX_TOTAL
//   minTotal > maxTotal ........................... 400 INVALID_RANGE
//   без токена, підроблений токен ................. 401
//   чужі замовлення ............................... не потрапляють у вибірку
//
// Дані кожного тесту (користувач bob, рівень basic, доставка 60 до 1000):
//   price 100  → total 160
//   price 500  → total 560
//   price 1000 → total 1000

const totalsOf = (body: { total: number }[]) =>
  body.map((o) => o.total).sort((a, b) => a - b);

describe('GET /orders?minTotal=&maxTotal=', () => {
  let app: ReturnType<typeof createApp>;
  let token: string;
  let auth: { Authorization: string };
  let cheap: { id: string; total: number };
  let middle: { id: string; total: number };
  let expensive: { id: string; total: number };

  beforeEach(async () => {
    app = createApp(); // власний застосунок і власні дані в кожному тесті
    token = await login(app, 'bob@example.com');
    auth = { Authorization: `Bearer ${token}` };
    cheap = await createOrder(app, token, 100);
    middle = await createOrder(app, token, 500);
    expensive = await createOrder(app, token, 1000);
  });

  it('підготовлені дані мають очікувані суми', () => {
    expect([cheap.total, middle.total, expensive.total]).toEqual([
      160, 560, 1000,
    ]);
  });

  describe('значення та межі діапазону', () => {
    it('без параметрів повертає всі власні замовлення', async () => {
      const res = await request(app).get('/orders').set(auth);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(3);
    });

    it('повертає лише замовлення з діапазону [500, 1000]', async () => {
      const res = await request(app)
        .get('/orders?minTotal=500&maxTotal=1000')
        .set(auth);

      expect(res.status).toBe(200);
      const ids = res.body.map((o: { id: string }) => o.id).sort();
      expect(ids).toEqual([middle.id, expensive.id].sort());
    });

    it.each([
      { name: 'лише minTotal', query: 'minTotal=500', totals: [560, 1000] },
      { name: 'лише maxTotal', query: 'maxTotal=500', totals: [160] },
    ])('працює з однією межею: $name', async ({ query, totals }) => {
      const res = await request(app).get(`/orders?${query}`).set(auth);

      expect(res.status).toBe(200);
      expect(totalsOf(res.body)).toEqual(totals);
    });

    // total замовлень: 160, 560, 1000. Межі включно: min ≤ total ≤ max
    it.each([
      {
        name: 'minTotal = total (включно)',
        query: 'minTotal=560',
        totals: [560, 1000],
      },
      {
        name: 'minTotal на 0.01 більше total',
        query: 'minTotal=560.01',
        totals: [1000],
      },
      {
        name: 'minTotal на 0.01 менше total',
        query: 'minTotal=559.99',
        totals: [560, 1000],
      },
      {
        name: 'maxTotal = total (включно)',
        query: 'maxTotal=560',
        totals: [160, 560],
      },
      {
        name: 'maxTotal на 0.01 менше total',
        query: 'maxTotal=559.99',
        totals: [160],
      },
      {
        name: 'maxTotal на 0.01 більше total',
        query: 'maxTotal=560.01',
        totals: [160, 560],
      },
      {
        name: 'minTotal = maxTotal = total',
        query: 'minTotal=560&maxTotal=560',
        totals: [560],
      },
      {
        name: 'minTotal = maxTotal без збігу',
        query: 'minTotal=561&maxTotal=561',
        totals: [],
      },
      {
        name: 'minTotal = 0 (нижня межа допустимих)',
        query: 'minTotal=0',
        totals: [160, 560, 1000],
      },
      { name: 'maxTotal = 0', query: 'maxTotal=0', totals: [] },
      {
        name: 'maxTotal = найбільший total',
        query: 'maxTotal=1000',
        totals: [160, 560, 1000],
      },
      {
        name: 'minTotal вище за найбільший total',
        query: 'minTotal=1000.01',
        totals: [],
      },
    ])('межове значення: $name', async ({ query, totals }) => {
      const res = await request(app).get(`/orders?${query}`).set(auth);

      expect(res.status).toBe(200);
      expect(totalsOf(res.body)).toEqual(totals);
    });

    it('порожня вибірка — це 200 і [], а не 404', async () => {
      const res = await request(app).get('/orders?minTotal=5000').set(auth);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('повертає ті самі дані, що й GET /orders/:id', async () => {
      const res = await request(app)
        .get('/orders?minTotal=560&maxTotal=560')
        .set(auth);
      const one = await request(app).get(`/orders/${middle.id}`).set(auth);

      expect(res.body).toEqual([one.body]);
    });
  });

  describe('валідація параметрів', () => {
    it.each([
      {
        name: 'нечислове minTotal',
        query: 'minTotal=abc',
        code: 'INVALID_MIN_TOTAL',
      },
      {
        name: 'від’ємне minTotal',
        query: 'minTotal=-1',
        code: 'INVALID_MIN_TOTAL',
      },
      {
        name: 'порожнє minTotal',
        query: 'minTotal=',
        code: 'INVALID_MIN_TOTAL',
      },
      {
        name: 'minTotal з експонентою',
        query: 'minTotal=1e3',
        code: 'INVALID_MIN_TOTAL',
      },
      {
        name: 'minTotal = Infinity',
        query: 'minTotal=Infinity',
        code: 'INVALID_MIN_TOTAL',
      },
      {
        name: 'minTotal = NaN',
        query: 'minTotal=NaN',
        code: 'INVALID_MIN_TOTAL',
      },
      {
        name: 'повторюваний minTotal',
        query: 'minTotal=1&minTotal=2',
        code: 'INVALID_MIN_TOTAL',
      },
      {
        name: 'нечислове maxTotal',
        query: 'maxTotal=abc',
        code: 'INVALID_MAX_TOTAL',
      },
      {
        name: 'від’ємне maxTotal',
        query: 'maxTotal=-0.01',
        code: 'INVALID_MAX_TOTAL',
      },
      {
        name: 'порожнє maxTotal',
        query: 'maxTotal=',
        code: 'INVALID_MAX_TOTAL',
      },
      {
        name: 'повторюваний maxTotal',
        query: 'maxTotal=1&maxTotal=2',
        code: 'INVALID_MAX_TOTAL',
      },
      {
        name: 'minTotal більше за maxTotal',
        query: 'minTotal=600&maxTotal=500',
        code: 'INVALID_RANGE',
      },
      {
        name: 'мінімальна різниця min > max',
        query: 'minTotal=560.01&maxTotal=560',
        code: 'INVALID_RANGE',
      },
    ])('відхиляє: $name → 400 $code', async ({ query, code }) => {
      const res = await request(app).get(`/orders?${query}`).set(auth);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(code);
      expectSchema(res.body, errorSchema);
    });

    it('якщо обидві межі некоректні, повідомляє про minTotal', async () => {
      const res = await request(app)
        .get('/orders?minTotal=abc&maxTotal=xyz')
        .set(auth);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_MIN_TOTAL');
    });
  });

  describe('структура та заголовки', () => {
    it.each([
      { name: 'діапазон із результатами', query: 'minTotal=500' },
      { name: 'порожня вибірка', query: 'minTotal=5000' },
      { name: 'без фільтрів', query: '' },
    ])('відповідь відповідає схемі: $name', async ({ query }) => {
      const res = await request(app).get(`/orders?${query}`).set(auth);

      expect(res.status).toBe(200);
      expectSchema(res.body, orderListSchema); // у т. ч. без витоку ownerId
    });

    it('Content-Type — application/json для 200 і для 400', async () => {
      const ok = await request(app).get('/orders?minTotal=500').set(auth);
      const bad = await request(app).get('/orders?minTotal=abc').set(auth);

      expect(ok.headers['content-type']).toMatch(/^application\/json/);
      expect(bad.headers['content-type']).toMatch(/^application\/json/);
    });
  });

  describe('побічні ефекти', () => {
    it('фільтрація нічого не змінює: список до і після однаковий', async () => {
      const before = await request(app).get('/orders').set(auth);

      await request(app).get('/orders?minTotal=500&maxTotal=600').set(auth);
      await request(app).get('/orders?minTotal=abc').set(auth);

      const after = await request(app).get('/orders').set(auth);
      expect(after.body).toEqual(before.body);
      expect(after.body).toHaveLength(3);
    });

    it('видалене замовлення зникає з відфільтрованого списку', async () => {
      const url = '/orders?minTotal=560&maxTotal=560';
      const before = await request(app).get(url).set(auth);
      expect(before.body).toHaveLength(1);

      const del = await request(app).delete(`/orders/${middle.id}`).set(auth);
      expect(del.status).toBe(204);

      const after = await request(app).get(url).set(auth);
      expect(after.status).toBe(200);
      expect(after.body).toEqual([]);
    });

    it('нове замовлення одразу потрапляє у відповідний діапазон', async () => {
      const url = '/orders?minTotal=1000&maxTotal=1100';
      const before = await request(app).get(url).set(auth);

      // 1050 ≥ 1000, тож доставка безкоштовна: total = 1050
      const created = await createOrder(app, token, 1050);

      const after = await request(app).get(url).set(auth);
      expect(after.body).toHaveLength(before.body.length + 1);
      expect(after.body.map((o: { id: string }) => o.id)).toContain(created.id);
    });
  });

  describe('доступ', () => {
    it.each([
      { name: 'без токена', header: undefined },
      { name: 'підроблений токен', header: 'Bearer invalid-token' },
      { name: 'без префікса Bearer', header: 'some-token' },
    ])('з фільтром $name → 401', async ({ header }) => {
      const req = request(app).get('/orders?minTotal=100&maxTotal=2000');
      if (header) req.set('Authorization', header);
      const res = await req;

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('UNAUTHORIZED');
    });

    it('автентифікація перевіряється раніше за параметри: 401, а не 400', async () => {
      const res = await request(app).get('/orders?minTotal=abc');

      expect(res.status).toBe(401);
    });

    it('чужі замовлення не потрапляють до вибірки, навіть якщо сума в діапазоні', async () => {
      const alice = await login(app, 'alice@example.com');
      // gold: 500 − 10 % = 450, + доставка 60 → total 510
      const foreign = await createOrder(app, alice, 500);
      expect(foreign.total).toBe(510);

      const bobView = await request(app)
        .get('/orders?minTotal=500&maxTotal=520')
        .set(auth);
      expect(bobView.status).toBe(200);
      expect(bobView.body).toEqual([]); // у bob немає замовлень з total 500–520

      const aliceView = await request(app)
        .get('/orders?minTotal=500&maxTotal=520')
        .set({ Authorization: `Bearer ${alice}` });
      expect(aliceView.body.map((o: { id: string }) => o.id)).toEqual([
        foreign.id,
      ]);
    });
  });
});
