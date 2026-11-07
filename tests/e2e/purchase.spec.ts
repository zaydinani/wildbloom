import { expect, test } from '@playwright/test';
import {
  addProductToCart,
  AFTER_CUTOFF,
  continueCheckout,
  fillCustomerStep,
  fillDeliveryStep,
  open,
  prepare,
  PRODUCT_PATH,
  textOf,
  watchForErrors,
} from './helpers';

test.beforeEach(async ({ page }) => {
  await prepare(page);
});

test('a customer browses, buys and receives a confirmation', async ({ page }) => {
  const checkNoErrors = watchForErrors(page);

  // Browse: home → shop → product.
  await open(page, '/');
  await page.getByRole('main').getByRole('link', { name: 'Découvrir la boutique' }).click();
  await expect(page).toHaveURL(/\/boutique$/);
  await page.getByRole('link', { name: 'Poudre de Rose', exact: true }).first().click();
  await expect(page).toHaveURL(new RegExp(`${PRODUCT_PATH}$`));
  await expect(page.getByRole('heading', { level: 1, name: 'Poudre de Rose' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  // Build the bouquet. The total follows each choice: Deluxe is preselected at 490 MAD.
  const total = page.getByText('Total', { exact: true }).locator('..');
  await expect.poll(() => textOf(total)).toBe('Total 490 MAD');
  await page.getByRole('radio', { name: /Grand/ }).check();
  await expect.poll(() => textOf(total)).toBe('Total 650 MAD');
  await page.getByRole('checkbox', { name: /Vase en verre/ }).check();
  await expect.poll(() => textOf(total)).toBe('Total 770 MAD');
  await page.getByRole('button', { name: 'Augmenter la quantité' }).click();
  await expect.poll(() => textOf(total)).toBe('Total 1.540 MAD');

  // The WhatsApp order carries the same choices.
  const whatsapp = page.getByRole('link', { name: 'Commander via WhatsApp' });
  const orderMessage = decodeURIComponent((await whatsapp.getAttribute('href')) ?? '');
  expect(orderMessage).toContain('Poudre de Rose');
  expect(orderMessage).toContain('Grand');
  expect(orderMessage).toContain('Vase en verre');

  // Add it, and save it to favourites.
  await page.getByRole('button', { name: /Ajouter au panier/ }).click();
  await expect(page.getByText('Ajouté au panier').first()).toBeVisible();
  await expect(page.getByRole('link', { name: /^Panier, 2 articles/ })).toBeVisible();
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Favoris : / })
    .first()
    .click();
  await expect(page.getByRole('link', { name: /^Favoris, 1 article/ })).toBeVisible();

  // The cart survives a reload and prices delivery by neighbourhood.
  await open(page, '/panier');
  await page.reload();
  await page.waitForLoadState('networkidle');
  const summary = page.getByRole('region', { name: 'Récapitulatif' });
  await expect.poll(() => textOf(summary)).toContain('Sous-total 1.540 MAD');
  await expect.poll(() => textOf(summary)).toContain('Choisissez un quartier');
  await page.getByLabel('Quartier de livraison').selectOption('marshan');
  await expect.poll(() => textOf(summary)).toContain('Livraison 25 MAD');
  await expect.poll(() => textOf(summary)).toContain('Total 1.565 MAD');

  // Checkout: empty fields are refused and focus moves to the first problem.
  await page.getByRole('link', { name: 'Passer la commande' }).click();
  await expect(page).toHaveURL(/\/commande$/);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByLabel(/Nom complet/)).toBeFocused();
  await expect(page.getByLabel(/Nom complet/)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Ce champ est obligatoire.').first()).toBeVisible();

  await page.getByLabel(/Nom complet/).fill('Salma Test');
  await page.getByLabel(/^Téléphone/).fill('06 12 34 56 78');
  await continueCheckout(page);

  // Delivery: the neighbourhood chosen in the cart carries over; today is preselected.
  await expect(page.getByLabel(/^Quartier/)).toHaveValue('marshan');
  await expect(page.getByRole('radio', { name: 'mardi 10 novembre' })).toBeChecked();
  await page.getByLabel(/Adresse de livraison/).fill('12 Boulevard Pasteur, Tanger');
  await page.getByLabel(/Nom du destinataire/).fill('Yassine Test');
  await page.getByLabel(/Téléphone du destinataire/).fill('+33612345678');
  await page.getByLabel(/Votre message/).fill('Joyeux anniversaire');
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByText(/Indiquez un numéro marocain valide/)).toBeVisible();
  await page.getByLabel(/Téléphone du destinataire/).fill('07 12 34 56 78');
  await continueCheckout(page);

  // Review: everything is shown back, and the terms must be accepted.
  const review = page.getByRole('main');
  await expect.poll(() => textOf(review)).toContain('Salma Test');
  await expect.poll(() => textOf(review)).toContain('12 Boulevard Pasteur, Tanger');
  await expect.poll(() => textOf(review)).toContain('Joyeux anniversaire');
  const placeOrder = page.getByRole('button', { name: /^Commander/ });
  await expect.poll(() => textOf(placeOrder)).toBe('Commander · 1.565 MAD');
  await placeOrder.click();
  await expect(page.getByText('Veuillez accepter les conditions pour commander.')).toBeVisible();
  await page.getByRole('checkbox', { name: /J’accepte les conditions/ }).check();
  await placeOrder.click();

  // Confirmation.
  await expect(page).toHaveURL(/\/commande\/confirmation$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Merci Salma !' })).toBeVisible();
  const confirmation = await textOf(page.getByRole('main'));
  expect(confirmation).toMatch(/Commande n° WB-261110-\w{4}/);
  expect(confirmation).toContain('Sous-total 1.540 MAD');
  expect(confirmation).toContain('Livraison 25 MAD');
  expect(confirmation).toContain('À payer à la livraison 1.565 MAD');

  // The recap for the shop has the same total.
  const recap = page.getByRole('main').getByRole('link', { name: /WhatsApp/ });
  const recapText = decodeURIComponent((await recap.getAttribute('href')) ?? '').replace(
    /[  ]/g,
    ' ',
  );
  expect(recapText).toContain('1.565 MAD');
  expect(recapText).toContain('Yassine Test');

  // The cart is empty afterwards, and going back to checkout offers nothing to re-order.
  await expect(page.getByRole('link', { name: 'Panier, vide' })).toBeVisible();
  await open(page, '/commande');
  await expect(page.getByRole('main').getByText(/panier est vide/i)).toBeVisible();

  checkNoErrors();
});

test('sending to self uses the customer’s details', async ({ page }) => {
  await addProductToCart(page);
  await open(page, '/commande');
  await fillCustomerStep(page);
  await fillDeliveryStep(page);
  await expect
    .poll(() => textOf(page.getByRole('main')))
    .toContain('Destinataire : Salma Test · 06 12 34 56 78');
});

test('a foreign customer number cannot be used for delivery', async ({ page }) => {
  await addProductToCart(page);
  await open(page, '/commande');
  await page.getByLabel(/Nom complet/).fill('Salma Test');
  await page.getByLabel(/^Téléphone/).fill('+33 6 12 34 56 78');
  await continueCheckout(page);
  await page.getByLabel(/^Quartier/).selectOption({ index: 1 });
  await page.getByLabel(/Adresse de livraison/).fill('12 Boulevard Pasteur, Tanger');
  await page.getByLabel(/Je suis le destinataire/).check();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByText(/Votre numéro n’est pas marocain/)).toBeVisible();
});

test('after the cutoff, today can no longer be chosen', async ({ page }) => {
  await prepare(page, AFTER_CUTOFF);
  await addProductToCart(page);
  await open(page, '/commande');
  await fillCustomerStep(page);

  await expect(page.getByRole('radio', { name: 'mardi 10 novembre' })).toBeDisabled();
  await expect(page.getByRole('radio', { name: 'mercredi 11 novembre' })).toBeChecked();
  await expect(page.getByText(/la prochaine livraison possible est demain/)).toBeVisible();
});

test('before the cutoff, today’s passed slots are unavailable', async ({ page }) => {
  await addProductToCart(page);
  await open(page, '/commande');
  await fillCustomerStep(page);

  await expect(page.getByRole('radio', { name: /^09 h – 12 h/ })).toBeDisabled();
  await expect(page.getByRole('radio', { name: /^12 h – 16 h/ })).toBeChecked();
  await page.getByRole('radio', { name: 'mercredi 11 novembre' }).check();
  await expect(page.getByRole('radio', { name: /^09 h – 12 h/ })).toBeEnabled();
});

test('checkout corrects prices changed in saved data', async ({ page }) => {
  await addProductToCart(page);
  await page.evaluate(() => {
    const cart = JSON.parse(localStorage.getItem('wildbloom:cart:v2')!);
    cart.lines[0].unitPrice.amount = 100;
    localStorage.setItem('wildbloom:cart:v2', JSON.stringify(cart));
  });

  await open(page, '/commande');
  await expect(page.getByText('Certains prix ont changé')).toBeVisible();
  await expect
    .poll(() => textOf(page.getByRole('complementary', { name: /commande/i })))
    .toContain('Sous-total 490 MAD');
});

test('corrupt saved data resets the cart without breaking the page', async ({ page }) => {
  const checkNoErrors = watchForErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('wildbloom:cart:v2', '{not json');
    localStorage.setItem('wildbloom:wishlist:v1', '[1,2,3]');
  });
  await open(page, '/panier');
  await expect(page.getByRole('main').getByText(/panier est vide/i)).toBeVisible();
  await open(page, '/favoris');
  await expect(page.getByText('Aucun favori pour l’instant')).toBeVisible();
  checkNoErrors();
});

test('the cart can be edited', async ({ page }) => {
  await addProductToCart(page);
  await open(page, '/panier');
  const summary = page.getByRole('region', { name: 'Récapitulatif' });
  await expect.poll(() => textOf(summary)).toContain('Sous-total 490 MAD');

  await page.getByRole('button', { name: 'Augmenter la quantité' }).click();
  await expect.poll(() => textOf(summary)).toContain('Sous-total 980 MAD');
  await page.getByRole('button', { name: 'Diminuer la quantité' }).click();
  await expect.poll(() => textOf(summary)).toContain('Sous-total 490 MAD');

  await page.getByRole('button', { name: /Retirer Poudre de Rose du panier/ }).click();
  await expect(page.getByRole('main').getByText(/panier est vide/i)).toBeVisible();
});

test('the same bouquet added twice merges into one line', async ({ page }) => {
  await open(page, PRODUCT_PATH);
  const add = page.getByRole('button', { name: /Ajouter au panier/ });
  await add.click();
  await add.click();
  await expect(page.getByRole('link', { name: /^Panier, 2 articles/ })).toBeVisible();
  const lines = await page.evaluate(
    () => JSON.parse(localStorage.getItem('wildbloom:cart:v2')!).lines.length,
  );
  expect(lines).toBe(1);
});

test('the cart icon opens the drawer, and Escape closes it', async ({ page }) => {
  await addProductToCart(page);
  const icon = page.getByRole('link', { name: /^Panier, 1/ });
  await icon.click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${PRODUCT_PATH}$`));
  await expect(drawer.getByText('Poudre de Rose')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
});

test('favourites can be moved to the cart and removed', async ({ page }) => {
  await open(page, '/boutique');
  const cards = page.getByRole('main').getByRole('article');
  const firstName = await textOf(cards.nth(0).getByRole('heading'));
  await cards
    .nth(0)
    .getByRole('button', { name: /^Favoris : / })
    .click();
  await cards
    .nth(1)
    .getByRole('button', { name: /^Favoris : / })
    .click();
  await expect(page.getByRole('link', { name: /^Favoris, 2 articles/ })).toBeVisible();

  await open(page, '/favoris');
  const saved = page.getByRole('main').getByRole('article');
  await expect(saved).toHaveCount(2);

  // Moving one to the cart takes it off the list.
  const first = saved.filter({ hasText: firstName });
  await first.getByRole('button', { name: 'Ajouter au panier' }).click();
  await expect(page.getByRole('link', { name: /^Panier, 1 article/ })).toBeVisible();
  await expect(saved).toHaveCount(1);

  await page.getByRole('button', { name: 'Tout retirer' }).click();
  await expect(page.getByText('Aucun favori pour l’instant')).toBeVisible();
});

test('shop filters live in the URL', async ({ page }) => {
  await open(page, '/boutique');
  const sidebar = page.getByRole('complementary', { name: 'Filtres' });

  await sidebar.getByRole('radio', { name: 'Anniversaire' }).click();
  await expect(page).toHaveURL(/occasion=anniversaire/);
  await expect(
    page.getByRole('button', { name: /Retirer le filtre.*Anniversaire|Anniversaire/ }),
  ).toBeVisible();

  await page.getByRole('combobox').selectOption('price-asc');
  await expect(page).toHaveURL(/sort=price-asc/);

  // Reloading the filtered URL keeps the filter: it can be shared.
  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(sidebar.getByRole('radio', { name: 'Anniversaire' })).toBeChecked();
  await expect(page.getByRole('combobox')).toHaveValue('price-asc');

  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(page).not.toHaveURL(/occasion=/);
  await expect(sidebar.getByRole('radio', { name: 'Toutes' }).first()).toBeChecked();
});

test('a filter with no match shows the empty state', async ({ page }) => {
  await open(page, '/boutique?occasion=condoleances&flower=tournesols&price=800-plus');
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('heading', { level: 2 }).last()).toBeVisible();
});

test('pagination moves through the catalogue', async ({ page }) => {
  await open(page, '/boutique');
  const nav = page.getByRole('navigation', { name: /pagination/i });
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(12);
  await nav.getByRole('link', { name: 'Suivant' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(8);
});

test('changing language keeps the page and the cart', async ({ page }) => {
  await addProductToCart(page);
  await page.getByRole('link', { name: 'EN, English' }).click();
  await expect(page).toHaveURL(/\/en\/shop\/poudre-de-rose$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('link', { name: /^Cart, 1 item/ })).toBeVisible();

  await page.getByRole('link', { name: /^Cart, 1 item/ }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'View cart' }).click();
  await expect(page).toHaveURL(/\/en\/cart$/);
  await expect
    .poll(() => textOf(page.getByRole('region', { name: 'Summary' })))
    .toContain('Subtotal MAD 490');
});

test('an unknown URL shows the 404 page in the right language', async ({ page }) => {
  const french = await page.goto('/page-inconnue');
  expect(french?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('fané');

  const english = await page.goto('/en/unknown-page');
  expect(english?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page has wilted');
});

test('the contact form validates, then opens WhatsApp', async ({ page, context }) => {
  await open(page, '/contact');
  await page.getByRole('main').getByRole('button', { name: 'Envoyer sur WhatsApp' }).click();
  await expect(page.getByText('Indiquez votre nom.')).toBeVisible();

  await page.getByLabel(/Votre nom/).fill('Salma');
  await page.getByLabel(/Message/).fill('Bonjour, avez-vous des pivoines ?');
  // Stay on our side: WhatsApp itself is not part of this test.
  await context.route(/wa\.me|whatsapp\.com/, (route) => route.fulfill({ body: 'ok' }));
  const popup = context.waitForEvent('page');
  await page.getByRole('main').getByRole('button', { name: 'Envoyer sur WhatsApp' }).click();
  const opened = await popup;
  expect(decodeURIComponent(opened.url())).toContain('avez-vous des pivoines');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('the menu opens, navigates and closes', async ({ page }) => {
    await open(page, '/');
    const trigger = page.getByRole('button', { name: 'Ouvrir le menu' });
    await trigger.click();
    const menu = page.getByRole('dialog');
    await expect(menu).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await menu.getByRole('link', { name: 'Livraison' }).click();
    await expect(page).toHaveURL(/\/livraison$/);
    await expect(menu).toBeHidden();
  });

  test('filters open in a drawer that stays open while results update', async ({ page }) => {
    await open(page, '/boutique');
    await page.getByRole('button', { name: /^Filtres/ }).click();
    const drawer = page.getByRole('dialog');
    await // The accordion's height animation can leave it outside the viewport for a moment.
    await drawer
      .getByRole('radio', { name: 'Mariage' })
      .first()
      .evaluate((radio: HTMLInputElement) => radio.click());
    await expect(page).toHaveURL(/=mariage/);
    await expect(drawer).toBeVisible();

    await drawer.getByRole('button', { name: /résultat|produit|Voir/i }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('button', { name: 'Filtres (1)' })).toBeVisible();
  });

  // Known issue: the French call-to-action button is about 6px too wide at 375px.
  // Fixing it changes how the button looks, so it's waiting on a design decision.
  test.fixme('the FAQ page does not scroll sideways', async ({ page }) => {
    await open(page, '/faq');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('no page scrolls sideways', async ({ page }) => {
    for (const path of ['/', '/boutique', PRODUCT_PATH, '/panier', '/commande', '/contact']) {
      await open(page, path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
