import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CachedRateProvider } from '../src/cached-rate-provider';
import type { RateProvider } from '../src/order-service';
import { FakeClock } from './fakes/fake-clock';

const SECOND = 1000;

describe('CachedRateProvider — модульні тести з дублерами', () => {
  let inner: RateProvider;
  let clock: FakeClock;
  let cached: CachedRateProvider;

  beforeEach(() => {
    inner = { getRate: vi.fn().mockResolvedValue(41) }; // заглушка + шпигун
    clock = new FakeClock(1_000_000); // підробка з перевіркою стану
    cached = new CachedRateProvider(inner, clock);
  });

  it('перший виклик звертається до провайдера й повертає курс', async () => {
    await expect(cached.getRate('USD', 'UAH')).resolves.toBe(41);
    expect(inner.getRate).toHaveBeenCalledWith('USD', 'UAH');
  });

  // Перевірка ВЗАЄМОДІЇ. Тут вона доречна: вимога варіанта сформульована
  // саме як «не більше одного запиту до API», а повернене значення за
  // кешування й без нього збігається - стан не відрізнить кеш від запиту.
  it('другий виклик у межах інтервалу не спричиняє запиту', async () => {
    await cached.getRate('USD', 'UAH');
    clock.advance(30 * SECOND);
    await cached.getRate('USD', 'UAH');

    expect(inner.getRate).toHaveBeenCalledTimes(1);
  });

  // Перевірка СТАНУ: заглушка віддає різні значення, тож за результатом
  // видно, чи було повторне звернення, - без спостереження за викликами.
  it('у межах інтервалу повертає старий курс, після нього - новий', async () => {
    inner.getRate = vi.fn().mockResolvedValueOnce(41).mockResolvedValueOnce(42);

    expect(await cached.getRate('USD', 'UAH')).toBe(41);
    clock.advance(59 * SECOND);
    expect(await cached.getRate('USD', 'UAH')).toBe(41);
    clock.advance(1 * SECOND);
    expect(await cached.getRate('USD', 'UAH')).toBe(42);
  });

  it.each([
    { elapsed: 0, calls: 1, label: 'одразу' },
    { elapsed: 59_999, calls: 1, label: '59 999 мс (межа - 1)' },
    { elapsed: 60_000, calls: 2, label: '60 000 мс (межа)' },
    { elapsed: 60_001, calls: 2, label: '60 001 мс (межа + 1)' },
    { elapsed: 600_000, calls: 2, label: '10 хвилин' },
  ])(
    'через $label кількість звернень до API: $calls',
    async ({ elapsed, calls }) => {
      await cached.getRate('USD', 'UAH');
      clock.advance(elapsed);
      await cached.getRate('USD', 'UAH');

      expect(inner.getRate).toHaveBeenCalledTimes(calls);
    },
  );

  it('після оновлення інтервал відлічується заново', async () => {
    await cached.getRate('USD', 'UAH'); // t = 0
    clock.advance(60 * SECOND);
    await cached.getRate('USD', 'UAH'); // t = 60, оновлення
    clock.advance(59 * SECOND);
    await cached.getRate('USD', 'UAH'); // t = 119, ще з кешу

    expect(inner.getRate).toHaveBeenCalledTimes(2);
  });

  it('кешує кожну пару валют окремо', async () => {
    const table: Record<string, number> = {
      'USD->UAH': 41,
      'USD->EUR': 0.92, // спільний from
      'EUR->UAH': 45, // спільний to
      'UAH->USD': 0.024, // зворотний напрям
    };
    inner.getRate = vi.fn(
      async (from: string, to: string) => table[`${from}->${to}`],
    );

    for (const [pair, rate] of Object.entries(table)) {
      const [from, to] = pair.split('->');
      expect(await cached.getRate(from, to)).toBe(rate);
    }
    // повторні виклики - з кешу, кожна пара зберігає власне значення
    for (const [pair, rate] of Object.entries(table)) {
      const [from, to] = pair.split('->');
      expect(await cached.getRate(from, to)).toBe(rate);
    }

    expect(inner.getRate).toHaveBeenCalledTimes(4);
  });

  it('приймає власний інтервал кешування', async () => {
    const short = new CachedRateProvider(inner, clock, 1000);

    await short.getRate('USD', 'UAH');
    clock.advance(1000);
    await short.getRate('USD', 'UAH');

    expect(inner.getRate).toHaveBeenCalledTimes(2);
  });

  describe('відмови залежності', () => {
    it('передає помилку провайдера викликачу', async () => {
      inner.getRate = vi.fn().mockRejectedValue(new Error('RATE_UNAVAILABLE'));

      await expect(cached.getRate('USD', 'UAH')).rejects.toThrow(
        'RATE_UNAVAILABLE',
      );
    });

    it('не кешує помилку: наступний виклик знову звертається до API', async () => {
      inner.getRate = vi
        .fn()
        .mockRejectedValueOnce(new Error('RATE_UNAVAILABLE'))
        .mockResolvedValueOnce(41);

      await expect(cached.getRate('USD', 'UAH')).rejects.toThrow();
      // час не минув, але помилка в кеш не потрапила
      expect(await cached.getRate('USD', 'UAH')).toBe(41);
    });

    it('після спливу інтервалу не віддає застарілий курс, якщо API недоступне', async () => {
      await cached.getRate('USD', 'UAH');
      inner.getRate = vi.fn().mockRejectedValue(new Error('TIMEOUT'));

      clock.advance(60 * SECOND);

      await expect(cached.getRate('USD', 'UAH')).rejects.toThrow('TIMEOUT');
    });

    it('не руйнує чинний кеш іншої пари валют', async () => {
      await cached.getRate('USD', 'UAH');
      inner.getRate = vi.fn().mockRejectedValue(new Error('TIMEOUT'));

      await expect(cached.getRate('EUR', 'UAH')).rejects.toThrow('TIMEOUT');
      expect(await cached.getRate('USD', 'UAH')).toBe(41);
    });
  });

  describe('паралельні виклики', () => {
    it('ділять один запит до API', async () => {
      let resolve!: (rate: number) => void;
      inner.getRate = vi.fn(() => new Promise<number>((r) => (resolve = r)));

      const calls = [
        cached.getRate('USD', 'UAH'),
        cached.getRate('USD', 'UAH'),
        cached.getRate('USD', 'UAH'),
      ];
      resolve(41);

      await expect(Promise.all(calls)).resolves.toEqual([41, 41, 41]);
      expect(inner.getRate).toHaveBeenCalledTimes(1);
    });

    it('усі отримують помилку, а наступний виклик не «застряє»', async () => {
      let reject!: (e: Error) => void;
      inner.getRate = vi.fn(
        () => new Promise<number>((_, rej) => (reject = rej)),
      );

      const calls = [
        cached.getRate('USD', 'UAH'),
        cached.getRate('USD', 'UAH'),
      ];
      const assertion = expect(Promise.all(calls)).rejects.toThrow('TIMEOUT');
      reject(new Error('TIMEOUT'));
      await assertion;

      inner.getRate = vi.fn().mockResolvedValue(42);
      expect(await cached.getRate('USD', 'UAH')).toBe(42);
    });
  });
});

describe('CachedRateProvider — системний годинник за замовчуванням', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-15T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('використовує Date.now(): оновлює курс через 60 с системного часу', async () => {
    const inner: RateProvider = { getRate: vi.fn().mockResolvedValue(41) };
    const cached = new CachedRateProvider(inner);

    await cached.getRate('USD', 'UAH');
    vi.advanceTimersByTime(59_999);
    await cached.getRate('USD', 'UAH');
    expect(inner.getRate).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await cached.getRate('USD', 'UAH');
    expect(inner.getRate).toHaveBeenCalledTimes(2);
  });
});
