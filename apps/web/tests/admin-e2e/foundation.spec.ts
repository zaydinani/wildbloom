import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { accounts } from './env';

/*
 * Dashboard foundation: sign-in, protected pages, sign-out, roles, languages,
 * phone layout. Runs against the e2e API and database (playwright.admin.config.ts).
 */

async function login(page: Page, account: { email: string; password: string }) {
  await page.goto('/admin/login');
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Mot de passe').fill(account.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL('**/admin');
}

const sidebarLinks = (page: Page) =>
  page.getByRole('navigation', { name: 'Navigation du tableau de bord' }).getByRole('link');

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

test('a logged-out visitor is sent to the login page, in each language', async ({ page }) => {
  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();

  await page.goto('/en/admin/users');
  await expect(page).toHaveURL(/\/en\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('a wrong password shows a translated error and stays on login', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('E-mail').fill(accounts.owner.email);
  await page.getByLabel('Mot de passe').fill('not-the-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  // Next.js adds its own (empty) route announcer with role=alert: pick the form's alert.
  const alert = page.getByRole('alert').filter({ hasText: 'Connexion impossible' });
  await expect(alert).toContainText('E-mail ou mot de passe incorrect.');
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('the owner signs in, opens a protected page, and signs out', async ({ page }) => {
  await login(page, accounts.owner);
  // The overview greets the signed-in user.
  await expect(
    page.getByRole('heading', { level: 1, name: `Bonjour ${accounts.owner.name}` }),
  ).toBeVisible();
  await expect(page.getByRole('banner')).toContainText(`${accounts.owner.name}Propriétaire`);
  await expect(sidebarLinks(page)).toHaveCount(10);

  await sidebarLinks(page).filter({ hasText: 'Commandes' }).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
  await expect(page.getByRole('heading', { name: 'Commandes' })).toBeVisible();
  await expect(sidebarLinks(page).filter({ hasText: 'Commandes' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // Already signed in: the login page sends the user back to the dashboard.
  await page.goto('/admin/login');
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('staff don’t see owner sections, and can’t open them by URL', async ({ page }) => {
  await login(page, accounts.staff);
  await expect(page.getByRole('banner')).toContainText(`${accounts.staff.name}Équipe`);
  await expect(sidebarLinks(page)).toHaveText([
    'Vue d’ensemble',
    'Commandes',
    'Produits',
    'Catégories',
    'Occasions',
    'Suppléments',
    'Clients',
  ]);

  for (const path of ['/admin/delivery', '/admin/settings', '/admin/users']) {
    await page.goto(path);
    await expect(page.getByRole('main')).toContainText('Accès réservé');
  }
});

test('the dashboard works in English and on a phone', async ({ page }) => {
  await login(page, accounts.owner);

  await page.goto('/en/admin/products');
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
  await expect(page).toHaveTitle('Products · Wildbloom dashboard');

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/admin');
  // The sidebar is hidden on phones; the menu button opens it in a drawer.
  await expect(page.getByRole('complementary')).toBeHidden();
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await menu.getByRole('link', { name: 'Clients' }).click();
  await expect(page).toHaveURL(/\/admin\/customers$/);
  await expect(menu).toBeHidden();
});

test('dashboard pages are private and accessible', async ({ page }) => {
  await page.goto('/admin/login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expectAccessible(page, 'login');

  await login(page, accounts.owner);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expectAccessible(page, 'overview');

  const robots = await page.request.get('/robots.txt');
  expect(await robots.text()).toContain('Disallow: /admin');
});

test('every dashboard section is accessible', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page, accounts.owner);
  const paths = [
    '/admin/orders',
    '/admin/products',
    '/admin/products/new',
    '/admin/products/p-001',
    '/admin/categories',
    '/admin/categories/roses',
    '/admin/occasions',
    '/admin/occasions/new',
    '/admin/add-ons',
    '/admin/add-ons/vase',
    '/admin/delivery',
    '/admin/customers',
    '/admin/settings',
    '/admin/users',
    '/en/admin',
  ];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page, path);
  }
});
