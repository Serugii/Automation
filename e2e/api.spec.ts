import { test, expect } from '@playwright/test';

// Swag Labs не має відкритого API, тому рівень HTTP перевіряється без браузера.
test.describe('HTTP-рівень стенда', () => {
  test('головна сторінка віддається з кодом 200', async ({ request }) => {
    const response = await request.get('/');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/html');
  });

  test('HTML містить назву застосунку', async ({ request }) => {
    const response = await request.get('/');

    expect(await response.text()).toContain('<title>Swag Labs</title>');
  });

  test('маніфест застосунку доступний', async ({ request }) => {
    const response = await request.get('/manifest.json');

    expect(response.ok()).toBe(true);
    expect(await response.json()).toHaveProperty('name');
  });
});
