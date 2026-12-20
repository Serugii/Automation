import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      'no-console': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        // «const { ownerId: _ownerId, ...rest }» — свідоме вилучення поля
        { ignoreRestSiblings: true, varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Запуск сервера та Newman — консольні програми, виведення в консоль доречне
    files: ['src/server.ts', 'scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    ignores: ['node_modules/', 'coverage/', 'dist/'],
  },
);
