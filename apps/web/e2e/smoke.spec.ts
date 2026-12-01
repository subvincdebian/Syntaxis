import { expect, test } from '@playwright/test';

test.describe('Syntaxis critical flows', () => {
  test('renders home page without console or hydration errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/Syntaxis/i);
    expect(errors).toEqual([]);
  });

  test('opens command palette with keyboard shortcut', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
  });
});
