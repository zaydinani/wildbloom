import { expect, type Locator, type Page } from '@playwright/test';

export const PRODUCT_PATH = '/boutique/poudre-de-rose';

/** A Tuesday morning in Tangier: same-day delivery is open. */
export const BEFORE_CUTOFF = '2026-11-10T10:00:00+01:00';
/** The same day, once same-day delivery has closed. */
export const AFTER_CUTOFF = '2026-11-10T15:00:00+01:00';

const placeholderImage = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
  <rect width="1200" height="800" fill="#7d6a5e"/>
</svg>`;

/** Fixes the clock and serves a placeholder for photos, so tests need no network. */
export async function prepare(page: Page, time = BEFORE_CUTOFF) {
  await page.clock.setFixedTime(new Date(time));
  await page.route('**/_next/image*', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: placeholderImage }),
  );
  await page.route(/^https:\/\/(?!localhost)/, (route) => route.abort());
}

/** Goes to a page and waits until it can respond to clicks. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
}

/** Visible text of an element, with the various spaces browsers use in prices made plain. */
export async function textOf(locator: Locator) {
  return (await locator.innerText()).replace(/[\s  ]+/g, ' ').trim();
}

/** Fails on crashes and on console errors, except requests the tests block on purpose. */
export function watchForErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('Failed to load resource')) {
      errors.push(message.text());
    }
  });
  return () => expect(errors).toEqual([]);
}

export async function addProductToCart(page: Page) {
  await open(page, PRODUCT_PATH);
  await page.getByRole('button', { name: /Ajouter au panier/ }).click();
  await expect(page.getByRole('link', { name: /^Panier, 1/ })).toBeVisible();
}

/** Each step scrolls smoothly to the top: wait for that to finish before acting on the next. */
export async function continueCheckout(page: Page) {
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.waitForFunction(() => window.scrollY === 0);
}

export async function fillCustomerStep(page: Page) {
  await page.getByLabel(/Nom complet/).fill('Salma Test');
  await page.getByLabel(/^Téléphone/).fill('06 12 34 56 78');
  await continueCheckout(page);
}

export async function fillDeliveryStep(page: Page) {
  await page.getByLabel(/^Quartier/).selectOption({ index: 1 });
  await page.getByLabel(/Adresse de livraison/).fill('12 Boulevard Pasteur, Tanger');
  await page.getByLabel(/Je suis le destinataire/).check();
  await continueCheckout(page);
}
