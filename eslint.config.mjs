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
    // Лабораторні 6 і 8 (e2e/*.spec.ts; тести лабораторної 7 в e2e/lab7/
    // не рефакторилися): локатори живуть лише в сторінкових і компонентних
    // об'єктах, у тестах їх немає. Правило повторює заборону пауз, бо
    // no-restricted-syntax з пізнішого блоку замінює правило з попереднього.
    files: ['e2e/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message:
            'Не використовуйте waitForTimeout: застосовуйте await expect(locator)...',
        },
        {
          selector:
            'CallExpression[callee.property.name=/^(locator|frameLocator|getByRole|getByTestId|getByPlaceholder|getByText|getByLabel|getByAltText|getByTitle)$/]',
          message:
            "Локатори визначайте в сторінкових або компонентних об'єктах (e2e/pages, e2e/components), а не в тестах.",
        },
      ],
    },
  },
  {
    // Лабораторна 8: у сторінкових і компонентних об'єктах немає тверджень,
    // що саме перевіряти, вирішує тест
    files: ['e2e/pages/**/*.ts', 'e2e/components/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='expect']",
          message: "Сторінкові й компонентні об'єкти не містять тверджень.",
        },
        {
          selector: "CallExpression[callee.object.name='expect']",
          message: "Сторінкові й компонентні об'єкти не містять тверджень.",
        },
        {
          selector: "ImportSpecifier[imported.name='expect']",
          message: "Сторінкові й компонентні об'єкти не імпортують expect.",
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
      '.auth/',
      'allure-results/',
      'allure-report/',
      'blob-report/',
      'all-blob-reports/',
    ],
  },
);
