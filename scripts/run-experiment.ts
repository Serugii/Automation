/* Крок 6: запускає три варіанти перевірки переходу після входу під
   performance_glitch_user по 10 разів і друкує таблицю для звіту.
   Запуск: npm run e2e:experiment */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const REPEATS = 10;
const VARIANTS = [
  { label: 'Пауза 1000 мс', file: 'pause-1000' },
  { label: 'Твердження очікування', file: 'auto-wait' },
  { label: 'Пауза 5000 мс', file: 'pause-5000' },
] as const;

interface JsonStats {
  expected: number;
  unexpected: number;
  flaky: number;
  duration: number;
}

mkdirSync('results', { recursive: true });
const rows: string[] = [];

for (const { label, file } of VARIANTS) {
  const output = `results/experiment-${file}.json`;
  spawnSync(
    'npx',
    [
      'playwright',
      'test',
      '-c',
      'playwright.experiment.config.ts',
      `e2e/experiments/${file}.experiment.ts`,
      `--repeat-each=${REPEATS}`,
      '--reporter=json',
    ],
    {
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: output },
    },
  );

  const { stats } = JSON.parse(readFileSync(output, 'utf8')) as {
    stats: JsonStats;
  };
  const failed = stats.unexpected + stats.flaky;
  const seconds = (stats.duration / 1000).toFixed(1);
  rows.push(`| ${label} | ${failed} із ${REPEATS} | ${seconds} с |`);
}

console.log('\n| Варіант | Невдалих прогонів | Загальний час |');
console.log('| --- | --- | --- |');
console.log(rows.join('\n'));
