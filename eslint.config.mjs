import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      'no-console': 'warn',
      '@typescript-eslint/no-unused-vars': 'error',
    },
  },
  {
    // У робочих E2E-тестах явні паузи заборонені: лише очікувальні твердження.
    // Експерименти (*.experiment.ts) цю заборону не стосується.
    files: ['e2e/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message:
            'Не використовуйте waitForTimeout: застосовуйте await expect(locator)...',
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    ignores: [
      'node_modules/',
      'coverage/',
      'dist/',
      'playwright-report/',
      'test-results/',
      'playwright-report-lab7/',
      'test-results-lab7/',
    ],
  },
);
