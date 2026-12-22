// Ручна мутаційна перевірка: вносить одну мутацію, запускає тести, повертає код.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const FILE = 'src/discount.ts';
const original = readFileSync(FILE, 'utf8');
const mutations: [string, string][] = [
  ['>= 2000', '> 2000'],
  ['0.25', '0.3'],
  ['gold: 0.1', 'gold: 0.01'],
  ["if (promo < 0) throw new Error('INVALID_PROMO');", ''],
  ['rate + promo', 'rate'],
];

try {
  for (const [from, to] of mutations) {
    if (!original.includes(from)) throw new Error(`Не знайдено: ${from}`);
    writeFileSync(FILE, original.replace(from, to));
    const run = spawnSync('npx vitest run tests/discount.test.ts', {
      shell: true,
      encoding: 'utf8',
    });
    const failed = /Tests\s+.*?(\d+) failed/.exec(run.stdout)?.[1];
    console.log(
      `${from}  ->  ${to || '(видалено)'}: ${run.status ? `тест упав (${failed})` : 'МУТАНТ ВИЖИВ'}`,
    );
  }
} finally {
  writeFileSync(FILE, original);
}
