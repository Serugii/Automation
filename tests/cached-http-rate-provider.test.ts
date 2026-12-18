import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, RATE_URL } from './msw/server';
import { HttpRateProvider } from '../src/rate-provider';
import { CachedRateProvider } from '../src/cached-rate-provider';
import { OrderService } from '../src/order-service';
import { InMemoryOrderRepository } from './fakes/in-memory-repository';

/**
 * Інтеграційні тести: CachedRateProvider + реальний HttpRateProvider,
 * HTTP перехоплює MSW (onUnhandledRequest: 'error' - у tests/setup.ts).
 * Підміняється лише Date: решту таймерів не чіпаємо, щоб не зламати fetch/MSW.
 */
describe('CachedRateProvider + HttpRateProvider (MSW)', () => {
  let requests: URL[];
  let provider: CachedRateProvider;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-15T10:00:00.000Z'));

    requests = [];
    server.use(
      http.get(RATE_URL, ({ request }) => {
        requests.push(new URL(request.url));
        return HttpResponse.json({ rate: 40 + requests.length });
      }),
    );
    provider = new CachedRateProvider(
      new HttpRateProvider('https://api.example.com'),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('успіх: два виклики в межах 60 с дають один HTTP-запит', async () => {
    expect(await provider.getRate('USD', 'UAH')).toBe(41);
    vi.setSystemTime(new Date('2026-03-15T10:00:59.000Z'));
    expect(await provider.getRate('USD', 'UAH')).toBe(41);

    expect(requests).toHaveLength(1);
    expect(requests[0].searchParams.get('from')).toBe('USD');
    expect(requests[0].searchParams.get('to')).toBe('UAH');
  });

  it('після 60 с робить новий HTTP-запит і повертає новий курс', async () => {
    expect(await provider.getRate('USD', 'UAH')).toBe(41);
    vi.setSystemTime(new Date('2026-03-15T10:01:00.000Z'));
    expect(await provider.getRate('USD', 'UAH')).toBe(42);

    expect(requests).toHaveLength(2);
  });

  it('різні пари валют - окремі HTTP-запити з правильними параметрами', async () => {
    await provider.getRate('USD', 'UAH');
    await provider.getRate('EUR', 'PLN');

    expect(requests.map((u) => u.search)).toEqual([
      '?from=USD&to=UAH',
      '?from=EUR&to=PLN',
    ]);
  });

  it('помилковий статус 503: помилка не кешується', async () => {
    server.use(
      http.get(RATE_URL, () => new HttpResponse(null, { status: 503 }), {
        once: true,
      }),
    );

    await expect(provider.getRate('USD', 'UAH')).rejects.toThrow(
      'RATE_UNAVAILABLE',
    );
    // одноразовий обробник вичерпано - далі працює успішний
    expect(await provider.getRate('USD', 'UAH')).toBe(41);
  });

  it('некоректний формат відповіді: помилка не кешується', async () => {
    server.use(
      http.get(RATE_URL, () => HttpResponse.json({ rate: '41.25' }), {
        once: true,
      }),
    );

    await expect(provider.getRate('USD', 'UAH')).rejects.toThrow(
      'INVALID_RATE_FORMAT',
    );
    expect(await provider.getRate('USD', 'UAH')).toBe(41);
  });

  it('мережева помилка: передається викликачу', async () => {
    server.use(http.get(RATE_URL, () => HttpResponse.error(), { once: true }));

    await expect(provider.getRate('USD', 'UAH')).rejects.toThrow();
    expect(await provider.getRate('USD', 'UAH')).toBe(41);
  });

  it('OrderService: два замовлення за хвилину - один запит курсу', async () => {
    const repo = new InMemoryOrderRepository();
    const notifier = { send: vi.fn().mockResolvedValue(undefined) };
    const service = new OrderService(provider, repo, notifier);

    const first = await service.placeOrder({
      id: 'B-1',
      amountUsd: 10,
      email: 'u@e.com',
    });
    const second = await service.placeOrder({
      id: 'B-2',
      amountUsd: 20,
      email: 'u@e.com',
    });

    expect(requests).toHaveLength(1);
    expect(first.amountUah).toBe(410);
    expect(second.amountUah).toBe(820);
    expect(repo.size).toBe(2);
  });
});
