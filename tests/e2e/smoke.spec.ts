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

test('inicia uma campanha escolhendo o clube e gere o elenco', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Menu' }).click();

  // Nova campanha: gerar mundo e escolher explicitamente um clube.
  await page.getByRole('button', { name: 'Gerar mundo' }).click();
  await expect(page.getByText('Selecione o clube controlado:')).toBeVisible();
  await page.locator('button.club').first().click();
  await page.getByRole('button', { name: 'Iniciar campanha' }).click();

  // Vai para o clube e percorre as abas de gestão.
  await page.getByRole('link', { name: 'Clube' }).click();
  await expect(page.getByRole('button', { name: 'Elenco' })).toBeVisible();
  await page.getByRole('button', { name: 'Instalações' }).click();
  await expect(page.getByRole('button', { name: 'Melhorar' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Mercado', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Agentes livres' })).toBeVisible();
  await page.getByRole('button', { name: 'Finanças' }).click();
  await expect(page.getByRole('heading', { name: 'Receitas' })).toBeVisible();
});
