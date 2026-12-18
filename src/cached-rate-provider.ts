import type { RateProvider } from './order-service';

/** Джерело часу. Інтерфейс дозволяє підміняти годинник у тестах. */
export interface Clock {
  now(): number;
}

export const systemClock: Clock = { now: () => Date.now() };

export const DEFAULT_TTL_MS = 60_000;

interface CacheEntry {
  rate: number;
  fetchedAt: number;
}

/**
 * Декоратор над RateProvider: звертається до внутрішнього провайдера
 * (HTTP-API) для однієї пари валют не частіше ніж раз на ttlMs.
 *
 * Рішення, закріплені тестами:
 *  - кеш ведеться окремо для кожної пари валют;
 *  - запис дійсний, поки now - fetchedAt < ttlMs (рівно на 60 000 мс - вже
 *    протермінований); відлік - від початку запиту;
 *  - помилки НЕ кешуються: наступний виклик знову звертається до API;
 *  - паралельні виклики однієї пари ділять один запит (in-flight).
 */
export class CachedRateProvider implements RateProvider {
  private cache = new Map<string, CacheEntry>();
  private inFlight = new Map<string, Promise<number>>();

  constructor(
    private inner: RateProvider,
    private clock: Clock = systemClock,
    private ttlMs: number = DEFAULT_TTL_MS,
  ) {}

  async getRate(from: string, to: string): Promise<number> {
    const key = `${from}->${to}`;
    const now = this.clock.now();

    const cached = this.cache.get(key);
    if (cached && now - cached.fetchedAt < this.ttlMs) {
      return cached.rate;
    }

    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const request = this.inner
      .getRate(from, to)
      .then((rate) => {
        this.cache.set(key, { rate, fetchedAt: now });
        return rate;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, request);
    return request;
  }
}
