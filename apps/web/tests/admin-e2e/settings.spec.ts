import { expect, test, type Page } from '@playwright/test';
import { accounts, API_URL } from './env';

/*
 * Phase 12 sections against the real API, with the storefront in api mode:
 * the overview, a delivery fee changed in the dashboard reaching checkout, and
 * a category still used by products refused with a clear message.
 * (STAFF being refused the owner pages is in foundation.spec.ts.)
 */

async function login(page: Page, account: { email: string; password: string }) {
  await page.goto('/admin/login');
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Mot de passe').fill(account.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL('**/admin');
}

/** The order summary's text, spaces (also French no-break ones) collapsed. */
const summaryText = async (page: Page) =>
  (
    await page.getByRole('complementary', { name: 'Récapitulatif de la commande' }).innerText()
  ).replace(/\s+/g, ' ');

test('the overview shows today’s numbers', async ({ page }) => {
  await login(page, accounts.staff);
  await expect(
    page.getByRole('heading', { level: 1, name: `Bonjour ${accounts.staff.name}` }),
  ).toBeVisible();
  const stats = page.getByRole('region', { name: 'Chiffres du jour' });
  for (const label of [
    "Commandes aujourd'hui",
    'À confirmer',
    'Ventes du jour',
    'Ventes du mois',
  ]) {
    await expect(stats).toContainText(label);
  }
  await expect(page.getByRole('heading', { name: 'Livraisons du jour' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dernières commandes' })).toBeVisible();
});

test('a delivery fee changed in the dashboard shows at checkout', async ({ page }) => {
  await login(page, accounts.owner);
  await page.goto('/admin/delivery');
  const fee = page.getByLabel('Frais de livraison (MAD)');
  await expect(fee).toHaveValue('30');
  await fee.fill('45');
  await page.getByRole('button', { name: 'Enregistrer les frais et délais' }).click();
  await expect(page.getByText('Modifications enregistrées')).toBeVisible();

  try {
    // A 150 MAD bouquet: under the free-delivery threshold, so the fee applies.
    await page.goto('/boutique/rose-solitaire');
    await page.getByRole('button', { name: /Ajouter au panier/ }).click();
    await expect(page.getByText('Ajouté au panier').first()).toBeVisible();
    await page.goto('/commande');
    await page.waitForLoadState('networkidle');
    await expect.poll(() => summaryText(page)).toContain('Livraison 45 MAD');
    await expect.poll(() => summaryText(page)).toContain('Total 195 MAD');
  } finally {
    // Put the seeded fee back for the other tests.
    const current = await (await page.request.get(`${API_URL}/api/admin/delivery`)).json();
    const restored = await page.request.put(`${API_URL}/api/admin/delivery`, {
      data: { ...current.rules, fee: 3000 },
    });
    expect(restored.status()).toBe(200);
  }
});

test('a category still used by products can’t be deleted, and the dashboard says why', async ({
  page,
}) => {
  await login(page, accounts.staff);
  await page.goto('/admin/categories');
  await page.getByRole('link', { name: 'Roses', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Roses' })).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await page.getByRole('button', { name: 'Supprimer définitivement' }).click();
  await expect(
    page
      .getByRole('alert')
      .filter({ hasText: /produits l’utilisent encore|produits l'utilisent encore/ }),
  ).toBeVisible();
  await page.goto('/admin/categories');
  await expect(page.getByRole('link', { name: 'Roses', exact: true })).toBeVisible();
});

test('the owner sets where new-order emails go', async ({ page }) => {
  await login(page, accounts.owner);
  await page.goto('/admin/settings');
  const field = page.getByLabel('E-mail des nouvelles commandes');
  await expect(field).toHaveValue('');
  await field.fill('pas-un-email');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Adresse e-mail invalide.')).toBeVisible();
  await field.fill('commandes@e2e.wildbloom.test');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Modifications enregistrées')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('E-mail des nouvelles commandes')).toHaveValue(
    'commandes@e2e.wildbloom.test',
  );
  // Back to the contact email, for the other tests.
  await page.getByLabel('E-mail des nouvelles commandes').fill('');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Modifications enregistrées')).toBeVisible();
});
