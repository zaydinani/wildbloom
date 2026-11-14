import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  addProductToCart,
  continueCheckout,
  fillCustomerStep,
  fillDeliveryStep,
  open,
  prepare,
  PRODUCT_PATH,
} from './helpers';

const pages = [
  '/',
  '/en',
  '/boutique',
  '/boutique?occasion=anniversaire',
  PRODUCT_PATH,
  '/occasions',
  '/occasions/anniversaire',
  '/a-propos',
  '/contact',
  '/faq',
  '/livraison',
  '/panier',
  '/favoris',
  '/commande',
  '/commande/confirmation',
  '/page-inconnue',
  '/styleguide',
];

/** Fails on any serious or critical issue, and says exactly which elements are affected. */
async function expectAccessible(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const blocking = violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .flatMap((violation) =>
      violation.nodes.map((node) => `${violation.id}: ${String(node.target)}`),
    );
  expect(blocking, label).toEqual([]);
}

for (const [device, viewport] of [
  ['phone', { width: 375, height: 812 }],
  ['desktop', { width: 1280, height: 800 }],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await prepare(page);
    });

    for (const path of pages) {
      test(`page ${path} has no serious issues`, async ({ page }) => {
        await open(page, path);
        await expectAccessible(page, path);
      });
    }

    test('interactive states have no serious issues', async ({ page }) => {
      await addProductToCart(page);
      await expectAccessible(page, 'toast');

      await page.getByRole('link', { name: /^Panier, 1/ }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectAccessible(page, 'cart drawer');
      await page.keyboard.press('Escape');

      await open(page, '/panier');
      await expectAccessible(page, 'cart with items');

      await open(page, '/commande');
      await page.getByRole('button', { name: 'Continuer' }).click();
      await expect(page.getByLabel(/Nom complet/)).toBeFocused();
      await expectAccessible(page, 'checkout errors');

      await fillCustomerStep(page);
      await expectAccessible(page, 'checkout delivery');

      await fillDeliveryStep(page);
      await expectAccessible(page, 'checkout review');

      await page.getByRole('checkbox', { name: /J’accepte les conditions/ }).check();
      await page.getByRole('button', { name: /^Commander/ }).click();
      await expect(page).toHaveURL(/\/commande\/confirmation$/);
      await expectAccessible(page, 'confirmation');
    });
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeEach(async ({ page }) => {
    await prepare(page);
  });

  test('menu and filter drawers have no serious issues', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectAccessible(page, 'menu');

    await open(page, '/boutique');
    await page.getByRole('button', { name: /^Filtres/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectAccessible(page, 'filter drawer');
  });

  test('the skip link is the first stop and jumps past the header', async ({ page }) => {
    await open(page, '/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Aller au contenu' });
    await expect(skip).toBeFocused();
    const box = await skip.boundingBox();
    expect(box?.y).toBeGreaterThanOrEqual(0);

    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    const landedInMain = await page.evaluate(() => !!document.activeElement?.closest('main'));
    expect(landedInMain).toBe(true);
  });

  test('keyboard focus stays inside an open drawer', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    for (let press = 0; press < 20; press += 1) {
      await page.keyboard.press('Tab');
      const outside = await page.evaluate(
        () =>
          document.activeElement !== document.body && !document.activeElement?.closest('dialog'),
      );
      expect(outside).toBe(false);
    }
  });

  test('every page has exactly one main heading', async ({ page }) => {
    for (const path of pages) {
      await open(page, path);
      await expect(page.getByRole('heading', { level: 1 }), path).toHaveCount(1);
      await expect(page.getByRole('main'), path).toHaveCount(1);
    }
  });

  test('every image has a description', async ({ page }) => {
    for (const path of ['/', '/boutique', PRODUCT_PATH, '/a-propos']) {
      await open(page, path);
      const missing = await page.locator('img:not([alt])').count();
      expect(missing, path).toBe(0);
    }
  });
});

test('continuing the checkout keeps working after a validation error', async ({ page }) => {
  await prepare(page);
  await addProductToCart(page);
  await open(page, '/commande');
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByLabel(/Nom complet/)).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel(/Nom complet/).fill('Salma Test');
  await expect(page.getByLabel(/Nom complet/)).not.toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel(/^Téléphone/).fill('0612345678');
  await continueCheckout(page);
  await expect(page.getByLabel(/Adresse de livraison/)).toBeVisible();
});
