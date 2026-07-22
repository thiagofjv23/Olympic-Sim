import { test, expect } from '@playwright/test';

test('a dashboard inicial carrega', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Olympics Sim' })).toBeVisible();
});

test('navega entre as abas inferiores', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('link', { name: 'Clube' }).click();
  await expect(page).toHaveURL(/\/club$/);

  await page.getByRole('link', { name: 'Provas' }).click();
  await expect(page.getByRole('heading', { name: 'Competições' })).toBeVisible();

  await page.getByRole('link', { name: 'Mundo' }).click();
  await expect(page.getByRole('heading', { name: 'Mundo' })).toBeVisible();

  await page.getByRole('link', { name: 'Menu' }).click();
  await expect(page.getByRole('heading', { name: 'Menu' })).toBeVisible();
});

test('avança a temporada a partir da dashboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Avançar temporada' }).click();
  await expect(page.getByText(/aposentadoria\(s\) na última temporada/)).toBeVisible();
});
