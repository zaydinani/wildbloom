import { expect, test, type Page } from '@playwright/test';
import { accounts, API_URL } from './env';

/*
 * Products in the dashboard, checked in the shop (the e2e storefront runs in
 * api mode): a product created with an uploaded photo appears in both
 * languages, a new price and a stock change reach the shop, and a product
 * that has been ordered can be archived but not deleted.
 */

// The smallest valid PNG (1×1 pixel).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function login(page: Page) {
  await page.goto('/admin/login');
  await page.getByLabel('E-mail').fill(accounts.staff.email);
  await page.getByLabel('Mot de passe').fill(accounts.staff.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL('**/admin');
}

/** Tomorrow's date in the shop's time zone (always bookable, whatever the hour). */
function shopTomorrow(): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(
    new Date(),
  );
  const [year, month, day] = today.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day! + 1)).toISOString().slice(0, 10);
}

test('a product created with a photo appears in the shop, and follows price and stock changes', async ({
  page,
}) => {
  await login(page);
  await page.goto('/admin/products/new');

  // Saving an empty form shows translated errors and stays on the page.
  await page.getByRole('button', { name: 'Créer le produit' }).click();
  await expect(page.getByText('Certains champs sont à corriger.')).toBeVisible();
  await expect(page.locator('#product-fr-name')).toHaveAttribute('aria-invalid', 'true');

  await page.locator('#product-fr-name').fill('Brise E2E');
  await expect(page.locator('#product-fr-slug')).toHaveValue('brise-e2e');
  await page.locator('#product-fr-short').fill('Un bouquet léger aux tons pastel.');
  await page.locator('#product-fr-description').fill('Pivoines et roses, composées à la main.');

  await page.getByRole('tab', { name: /Anglais/ }).click();
  await page.locator('#product-en-name').fill('Breeze E2E');
  await expect(page.locator('#product-en-slug')).toHaveValue('breeze-e2e');
  await page.locator('#product-en-short').fill('A light bouquet in pastel tones.');
  await page.locator('#product-en-description').fill('Peonies and roses, arranged by hand.');

  await page.locator('#product-price-classic').fill('425,50');
  await page.getByLabel('Grand').check();
  await page.locator('#product-price-grand').fill('690');

  await page.locator('input[type=file]').setInputFiles({
    name: 'bouquet.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await page.getByLabel('Texte alternatif (Français)').fill('Bouquet pastel');
  await page.getByLabel('Texte alternatif (Anglais)').fill('Pastel bouquet');
  await page.getByLabel('Bouquets', { exact: true }).check();

  await page.getByRole('button', { name: 'Créer le produit' }).click();
  await page.waitForURL(/\/admin\/products\/(?!new)[^/]+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Brise E2E' })).toBeVisible();
  const productId = page.url().split('/').pop()!;

  // In the shop, in French and in English.
  await page.goto('/boutique/brise-e2e');
  await expect(page.getByRole('heading', { level: 1, name: 'Brise E2E' })).toBeVisible();
  await expect(page.getByText(/425,50/).first()).toBeVisible();
  await expect(page.getByRole('img', { name: 'Bouquet pastel' }).first()).toBeVisible();
  await page.goto('/en/shop/breeze-e2e');
  await expect(page.getByRole('heading', { level: 1, name: 'Breeze E2E' })).toBeVisible();

  // The slugs differ per language: the language switcher and the English shop's
  // cards still land on the right page.
  await page.goto('/boutique/brise-e2e');
  await page.getByRole('link', { name: 'EN, English' }).first().click();
  await expect(page).toHaveURL(/\/en\/shop\/breeze-e2e$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Breeze E2E' })).toBeVisible();
  await page.getByRole('link', { name: 'FR, Français' }).first().click();
  await expect(page).toHaveURL(/\/boutique\/brise-e2e$/);
  await page.goto('/en/shop/brise-e2e');
  await expect(page).toHaveURL(/\/en\/shop\/breeze-e2e$/);
  await page.goto('/en/shop?category=bouquets');
  await expect(page.getByRole('link', { name: /Breeze E2E/ }).first()).toHaveAttribute(
    'href',
    '/en/shop/breeze-e2e',
  );

  // A new price reaches the shop (the API asks the storefront to revalidate).
  await page.goto(`/admin/products/${productId}`);
  await page.locator('#product-price-classic').fill('480');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Modifications enregistrées')).toBeVisible();
  await page.goto('/boutique/brise-e2e');
  await expect(page.getByText(/^480\sMAD$/).first()).toBeVisible();
  await expect(page.getByText(/425,50/)).toHaveCount(0);

  // Out of stock from the list's switch: the shop shows it unavailable.
  await page.goto('/admin/products?q=Brise%20E2E');
  const stock = page.getByRole('switch', { name: 'En stock : Brise E2E' });
  await expect(stock).toHaveAttribute('aria-checked', 'true');
  await stock.click();
  await expect(stock).toHaveAttribute('aria-checked', 'false');
  await expect(stock).toBeEnabled();
  await page.goto('/boutique/brise-e2e');
  await expect(page.getByRole('button', { name: 'Épuisé' })).toBeDisabled();
});

test('a product that has been ordered can be archived, not deleted', async ({ page, request }) => {
  const order = await request.post(`${API_URL}/api/orders`, {
    data: {
      locale: 'fr',
      customer: { fullName: 'Cliente E2E Produits', phone: '0611113333' },
      delivery: {
        date: shopTomorrow(),
        slotId: 'afternoon',
        recipientName: 'Destinataire E2E',
        recipientPhone: '0633335555',
        address: '7 avenue Pasteur, Tanger',
        anonymous: false,
      },
      lines: [{ productId: 'p-002', size: 'classic', addOnIds: [], quantity: 1 }],
    },
  });
  expect(order.status()).toBe(201);
  const slug = (await (await request.get(`${API_URL}/api/products?ids=p-002&locale=fr`)).json())
    .items[0].slug as string;

  await login(page);
  await page.goto('/admin/products/p-002');
  await expect(page.getByText('Ce produit a déjà été commandé')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Supprimer' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Archiver' }).click();
  await expect(page.getByText(/Ce produit est archivé/)).toBeVisible();
  const hidden = await page.goto(`/boutique/${slug}`);
  expect(hidden?.status()).toBe(404);

  // Put it back for the other tests.
  await page.goto('/admin/products/p-002');
  await page.getByRole('button', { name: 'Remettre en ligne' }).click();
  await expect(page.getByText(/Ce produit est archivé/)).toHaveCount(0);
  const back = await page.goto(`/boutique/${slug}`);
  expect(back?.status()).toBe(200);
});
