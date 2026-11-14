import { expect, test, type Locator, type Page } from '@playwright/test';

/*
 * Proves a refactor changed nothing on screen: every page and key state must
 * match its baseline screenshot, in three viewport sizes.
 */

const viewports = {
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 800 },
};
type ViewportName = keyof typeof viewports;

const pages: Record<string, string> = {
  home: '/',
  'home-en': '/en',
  shop: '/boutique',
  'shop-filtered': '/boutique?occasion=anniversaire&sort=price-asc',
  'shop-page-2': '/boutique?page=2',
  'shop-empty': '/boutique?minPrice=999999',
  product: '/boutique/poudre-de-rose',
  'product-en': '/en/shop/poudre-de-rose',
  occasions: '/occasions',
  occasion: '/occasions/anniversaire',
  about: '/a-propos',
  contact: '/contact',
  faq: '/faq',
  delivery: '/livraison',
  'cart-empty': '/panier',
  'wishlist-empty': '/favoris',
  'checkout-empty': '/commande',
  'confirmation-missing': '/commande/confirmation',
  'not-found': '/page-inconnue',
  styleguide: '/styleguide',
  'styleguide-en': '/en/styleguide',
};

/** A striped stand-in for every photo: no network, and cropping changes still show. */
const placeholderImage = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
  <defs><linearGradient id="g" x2="1" y2="1">
    <stop offset="0" stop-color="#d9b8a8"/><stop offset="1" stop-color="#6f8064"/>
  </linearGradient></defs>
  <rect width="1200" height="800" fill="url(#g)"/>
  <circle cx="600" cy="400" r="240" fill="#fdfaf6" opacity=".4"/>
</svg>`;

async function prepare(page: Page, viewport: ViewportName) {
  await page.setViewportSize(viewports[viewport]);
  // The order number is random, and its width moves what's around it.
  await page.addInitScript(() => {
    crypto.getRandomValues = ((array: Uint32Array) => array) as typeof crypto.getRandomValues;
  });
  // Before the same-day cutoff, so delivery days and slots never vary.
  await page.clock.setFixedTime(new Date('2026-11-10T09:00:00+01:00'));
  await page.route('**/_next/image*', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: placeholderImage }),
  );
  await page.route(/^https:\/\/(?!localhost)/, (route) => route.abort());
  // Each build downloads slightly different font files from Google, which shifts glyphs.
  await page.route('**/*.woff2', (route) => route.abort());
}

/** Loads lazy images, then returns to the top. */
async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await document.fonts.ready;
  });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
}

async function capture(page: Page, name: string, mask: Locator[] = []) {
  // Soft, so one difference doesn't hide the later states of a flow.
  await expect.soft(page).toHaveScreenshot(`${name}.png`, { fullPage: true, mask });
}

for (const viewport of Object.keys(viewports) as ViewportName[]) {
  test.describe(viewport, () => {
    for (const [name, path] of Object.entries(pages)) {
      test(`page ${name}`, async ({ page }) => {
        await prepare(page, viewport);
        await page.goto(path);
        await settle(page);
        // The styleguide is very tall, and its header logo rasterizes slightly differently under load.
        const mask = name.startsWith('styleguide')
          ? [page.getByRole('banner').getByRole('link').first()]
          : [];
        await capture(page, `${viewport}/page-${name}`, mask);
      });
    }

    test('purchase flow', async ({ page }) => {
      await prepare(page, viewport);
      // Sticky and floating elements follow the scroll position, which focus changes move.
      // Steps scroll smoothly to the top, so wait it out before clicking: a click lands by coordinates.
      const snap = async (name: string) => {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(150);
        await capture(page, name);
      };
      await page.goto('/boutique/poudre-de-rose');
      await settle(page);

      await page.getByRole('button', { name: /Ajouter au panier/ }).click();
      // Hovering pauses the toast's timer: the comparison can outlast its four seconds.
      await page.getByText('Ajouté au panier').hover();
      await page.waitForTimeout(800);
      await snap(`${viewport}/flow-after-add`);

      await page.goto('/panier');
      await settle(page);
      await snap(`${viewport}/flow-cart`);

      await page.goto('/commande');
      await settle(page);
      await snap(`${viewport}/flow-checkout-customer`);

      await page.getByRole('button', { name: 'Continuer' }).click();
      await page.waitForTimeout(800);
      await snap(`${viewport}/flow-checkout-customer-errors`);

      await page.getByLabel(/Nom complet/).fill('Salma Test');
      await page.getByLabel(/^Téléphone/).fill('0612345678');
      await page.getByRole('button', { name: 'Continuer' }).click();
      await page.waitForTimeout(800);
      // Park the pointer: it would otherwise rest where "Continuer" was, which after scrolling
      // is the logo's tap area (mobile) or the address field (tablet, desktop). Whether the
      // browser applies that hover style before the screenshot varies from run to run.
      await page.mouse.move(0, 0);
      await snap(`${viewport}/flow-checkout-delivery`);

      await page.getByLabel(/Adresse de livraison/).fill('12 Boulevard Pasteur, Tanger');
      // Radios are visually hidden inside their labels. The second day is tomorrow.
      await page.locator('input[type="radio"]').nth(1).check();
      await page.locator('input[type="radio"]').last().check();
      await page.getByLabel(/Je suis le destinataire/).check();
      await page.getByLabel(/Votre message/).fill('Joyeux anniversaire');
      await page.waitForTimeout(800);
      await snap(`${viewport}/flow-checkout-delivery-filled`);

      await page.getByRole('button', { name: 'Continuer' }).click();
      await page.waitForTimeout(800);
      await snap(`${viewport}/flow-checkout-review`);

      await page.getByLabel(/J’accepte les conditions/).check();
      await page.getByRole('button', { name: /^Commander/ }).click();
      await page.waitForURL('**/commande/confirmation');
      await settle(page);
      await snap(`${viewport}/flow-confirmation`);
    });
  });
}

test('mobile menu', async ({ page }) => {
  await prepare(page, 'mobile');
  await page.goto('/');
  await settle(page);
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  await page.waitForTimeout(500);
  await capture(page, 'mobile/state-menu-open');
});

test('shop filters on mobile', async ({ page }) => {
  await prepare(page, 'mobile');
  await page.goto('/boutique');
  await settle(page);
  await page
    .getByRole('button', { name: /Filtres/ })
    .first()
    .click();
  await page.waitForTimeout(500);
  await capture(page, 'mobile/state-filter-drawer');
});

test('hover states', async ({ page }) => {
  await prepare(page, 'desktop');
  await page.goto('/');
  await settle(page);
  const targets: Record<string, Locator> = {
    'nav-link': page.getByRole('navigation').first().getByRole('link').first(),
    'primary-button': page.locator('main a[href="/boutique"]').first(),
    'product-card': page.locator('main article').first(),
    'icon-button': page.getByRole('link', { name: /^Panier/ }),
    'footer-link': page.getByRole('contentinfo').getByRole('link').first(),
  };
  for (const [name, target] of Object.entries(targets)) {
    await target.scrollIntoViewIfNeeded();
    await target.hover();
    await page.waitForTimeout(450);
    await capture(page, `desktop/hover-${name}`);
  }
});
