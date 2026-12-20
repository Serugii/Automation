import { test, expect } from '@playwright/test';

test.describe('Елементи форм', () => {
  test('вибір значення у випадному списку', async ({ page }) => {
    await page.goto('/dropdown');
    const dropdown = page.getByRole('combobox');

    await dropdown.selectOption('2');

    await expect(dropdown).toHaveValue('2');
    await expect(dropdown.locator('option:checked')).toHaveText('Option 2');
  });

  test('керування станом прапорців', async ({ page }) => {
    await page.goto('/checkboxes');
    const boxes = page.getByRole('checkbox');

    await expect(boxes).toHaveCount(2);

    // check() і uncheck() встановлюють потрібний стан незалежно від
    // поточного, на відміну від click(), який його перемикає.
    // На стенді початковий стан прапорців різний, тож click() дав би
    // протилежний результат для одного з них.
    await boxes.nth(0).check();
    await boxes.nth(1).uncheck();

    await expect(boxes.nth(0)).toBeChecked();
    await expect(boxes.nth(1)).not.toBeChecked();
  });

  test('повторне встановлення стану не змінює прапорець', async ({ page }) => {
    await page.goto('/checkboxes');
    const box = page.getByRole('checkbox').nth(1); // спочатку позначений

    await box.check(); // стан уже правильний: нічого не відбувається
    await expect(box).toBeChecked();
  });

  test('переміщення повзунка клавіатурою', async ({ page }) => {
    await page.goto('/horizontal_slider');
    const slider = page.getByRole('slider');

    // focus(), а не click(): клік посередині повзунка одразу встановлює
    // значення 2.5, і подальші натискання стрілок дали б інший результат
    await slider.focus();
    for (let i = 0; i < 3; i++) {
      await slider.press('ArrowRight');
    }

    // Крок повзунка 0.5, тож три натискання дають 1.5
    await expect(page.locator('#range')).toHaveText('1.5');
  });
});
