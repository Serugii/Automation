import type { Clock } from '../../src/cached-rate-provider';

/** Підробка годинника: час змінюється лише викликом advance(). */
export class FakeClock implements Clock {
  constructor(private current = 0) {}

  now(): number {
    return this.current;
  }

  advance(ms: number): void {
    this.current += ms;
  }
}
