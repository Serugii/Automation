import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Проєкт використовує ES-модулі ("type": "module"), де __dirname недоступний
const sampleFile = fileURLToPath(
  new URL('./files/upload-sample.txt', import.meta.url),
);

test.describe('Файлові операції', () => {
  test('вивантаження файлу на сервер', async ({ page }) => {
    await page.goto('/upload');

    await page.locator('#file-upload').setInputFiles(sampleFile);
    await page.getByRole('button', { name: 'Upload' }).click();

    await expect(page.locator('#uploaded-files')).toHaveText(
      'upload-sample.txt',
    );
  });

  test('завантаження файлу зі сторінки', async ({ page }) => {
    await page.goto('/download');

    // Перше посилання сторінки веде не до файлу (це «Skip to content»),
    // тому беруться посилання лише з блоку з переліком файлів
    const fileLink = page.locator('.example a').first();
    await expect(fileLink).toBeVisible();

    // Очікування створюється до дії й не очікується (без await)
    const downloadPromise = page.waitForEvent('download');
    await fileLink.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBeTruthy();

    // Каталог результатів тесту унікальний для кожного тесту: прибирання
    // між прогонами й безпечне паралельне виконання
    const target = path.join(
      test.info().outputDir,
      download.suggestedFilename(),
    );
    await download.saveAs(target);

    expect(fs.existsSync(target)).toBe(true);
    expect(fs.statSync(target).size).toBeGreaterThan(0);
  });
});
