import { test, expect } from '@playwright/test';

test('a dashboard inicial carrega', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Olympics Sim' })).toBeVisible();
});
