import express from 'express';
import { randomUUID } from 'node:crypto';

type Tier = 'basic' | 'silver' | 'gold';

interface Item {
  sku: string;
  price: number;
  qty: number;
}

interface Order {
  id: string;
  ownerId: string;
  tier: Tier;
  items: Item[];
  subtotal: number;
  total: number;
  createdAt: string;
}

const USERS = [
  {
    id: 'u1',
    email: 'alice@example.com',
    password: 'Secret123',
    tier: 'gold' as Tier,
  },
  {
    id: 'u2',
    email: 'bob@example.com',
    password: 'Secret123',
    tier: 'basic' as Tier,
  },
];

const DISCOUNT: Record<Tier, number> = { basic: 0, silver: 0.05, gold: 0.1 };

const round2 = (n: number) => Math.round(n * 100) / 100;

// Внутрішні дані (ownerId) не повинні потрапляти до клієнта
function toPublic({ ownerId: _ownerId, ...rest }: Order) {
  return rest;
}

// Маркер некоректного значення параметра фільтра
const INVALID = Symbol('INVALID');

// Приймаємо лише невід’ємне десяткове число: «560», «560.5», «0».
// Порожній рядок, мінус, експонента, «NaN», «Infinity», пробіли та
// повторювані параметри (масив) відхиляються.
function parseAmount(raw: unknown): number | undefined | typeof INVALID {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string' || !/^\d+(\.\d+)?$/.test(raw)) return INVALID;
  return Number(raw);
}

export function createApp() {
  const app = express();
  app.use(express.json());

  // Сховища створюються в межах фабрики: кожен виклик дає чистий стан
  const tokens = new Map<string, string>();
  const orders = new Map<string, Order>();

  app.post('/auth/login', (req, res) => {
    const user = USERS.find(
      (u) => u.email === req.body?.email && u.password === req.body?.password,
    );
    if (!user) {
      res.status(401).json({ code: 'INVALID_CREDENTIALS' });
      return;
    }
    const token = randomUUID();
    tokens.set(token, user.id);
    res.json({ accessToken: token });
  });

  app.use('/orders', (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    const userId = token ? tokens.get(token) : undefined;
    if (!userId) {
      res.status(401).json({ code: 'UNAUTHORIZED' });
      return;
    }
    res.locals.user = USERS.find((u) => u.id === userId);
    next();
  });

  app.post('/orders', (req, res) => {
    const items: Item[] = req.body?.items;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ code: 'EMPTY_ORDER' });
      return;
    }
    for (const i of items) {
      if (typeof i.price !== 'number' || i.price < 0) {
        res.status(400).json({ code: 'INVALID_PRICE' });
        return;
      }
      if (!Number.isInteger(i.qty) || i.qty <= 0) {
        res.status(400).json({ code: 'INVALID_QTY' });
        return;
      }
    }
    const user = res.locals.user;
    const subtotal = round2(items.reduce((s, i) => s + i.price * i.qty, 0));
    let rate = DISCOUNT[user.tier as Tier];
    if (subtotal >= 2000) rate += 0.05;
    const afterDiscount = round2(subtotal * (1 - Math.min(rate, 0.25)));
    const total = round2(afterDiscount + (afterDiscount >= 1000 ? 0 : 60));

    const order: Order = {
      id: randomUUID(),
      ownerId: user.id,
      tier: user.tier,
      items,
      subtotal,
      total,
      createdAt: new Date().toISOString(),
    };
    orders.set(order.id, order);
    res.status(201).location(`/orders/${order.id}`).json(toPublic(order));
  });

  // Варіант 3: GET /orders?minTotal=&maxTotal= — фільтрація за сумою total.
  // Обидві межі необов’язкові й увімкнені в діапазон (min ≤ total ≤ max).
  app.get('/orders', (req, res) => {
    const min = parseAmount(req.query.minTotal);
    if (min === INVALID) {
      res.status(400).json({ code: 'INVALID_MIN_TOTAL' });
      return;
    }
    const max = parseAmount(req.query.maxTotal);
    if (max === INVALID) {
      res.status(400).json({ code: 'INVALID_MAX_TOTAL' });
      return;
    }
    if (min !== undefined && max !== undefined && min > max) {
      res.status(400).json({ code: 'INVALID_RANGE' });
      return;
    }

    const mine = [...orders.values()]
      .filter((o) => o.ownerId === res.locals.user.id)
      .filter((o) => min === undefined || o.total >= min)
      .filter((o) => max === undefined || o.total <= max);
    res.json(mine.map(toPublic));
  });

  app.get('/orders/:id', (req, res) => {
    const order = orders.get(req.params.id);
    // Чуже замовлення — 404, а не 403: не видаємо факт його існування
    if (!order || order.ownerId !== res.locals.user.id) {
      res.status(404).json({ code: 'NOT_FOUND' });
      return;
    }
    res.json(toPublic(order));
  });

  app.delete('/orders/:id', (req, res) => {
    const order = orders.get(req.params.id);
    if (!order || order.ownerId !== res.locals.user.id) {
      res.status(404).json({ code: 'NOT_FOUND' });
      return;
    }
    orders.delete(order.id);
    res.status(204).end();
  });

  return app;
}
