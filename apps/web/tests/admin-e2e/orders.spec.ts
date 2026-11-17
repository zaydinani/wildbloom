import { expect, test, type Page } from '@playwright/test';
import { accounts, API_URL } from './env';

/*
 * Orders in the dashboard: a real order placed through the public checkout
 * API, then found, moved through its statuses and printed by a staff member.
 */

/** Tomorrow's date in the shop's time zone (always bookable, whatever the hour). */
function shopTomorrow(): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(
    new Date(),
  );
  const [year, month, day] = today.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day! + 1)).toISOString().slice(0, 10);
}

const customerName = 'Cliente E2E Commandes';
let orderNumber = '';

test.beforeAll(async ({ request }) => {
  const response = await request.post(`${API_URL}/api/orders`, {
    data: {
      locale: 'fr',
      customer: { fullName: customerName, phone: '0611112222' },
      delivery: {
        date: shopTomorrow(),
        slotId: 'afternoon',
        recipientName: 'Destinataire E2E',
        recipientPhone: '0633334444',
        address: '7 avenue Pasteur, Tanger',
        instructions: 'Deuxième étage',
        giftMessage: 'Joyeux anniversaire !',
        anonymous: false,
      },
      lines: [{ productId: 'p-001', size: 'deluxe', addOnIds: ['vase'], quantity: 1 }],
    },
  });
  expect(response.status()).toBe(201);
  orderNumber = (await response.json()).order.number;
});

async function login(page: Page) {
  await page.goto('/admin/login');
  await page.getByLabel('E-mail').fill(accounts.staff.email);
  await page.getByLabel('Mot de passe').fill(accounts.staff.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL('**/admin');
}

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('staff find an order, move it through its statuses, and the history follows', async ({
  page,
}) => {
  await login(page);
  await page.goto('/admin/orders');
  await page.getByLabel('Rechercher').fill(customerName);
  await page.getByLabel('Rechercher').press('Enter');
  await expect(page).toHaveURL(/q=Cliente/);
  await expect(page.getByRole('row')).toHaveCount(2); // header + our order
  await page.getByRole('link', { name: orderNumber }).click();

  await expect(heading(page)).toContainText(orderNumber);
  await expect(heading(page)).toContainText('En attente');
  await expect(page).toHaveTitle(`Commande ${orderNumber} · Tableau de bord Wildbloom`);

  await page.getByLabel('Note (facultatif)').fill('Client rappelé, tout est bon');
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await expect(heading(page)).toContainText('Confirmée');
  const history = page.getByRole('list').filter({ hasText: 'Commande passée sur le site' });
  await expect(history.getByRole('listitem')).toHaveCount(2);
  await expect(history.getByRole('listitem').nth(1)).toContainText('En attente → Confirmée');
  await expect(history.getByRole('listitem').nth(1)).toContainText(accounts.staff.name);
  await expect(history.getByRole('listitem').nth(1)).toContainText('Client rappelé, tout est bon');

  await page.getByRole('button', { name: 'Commencer la préparation' }).click();
  await expect(heading(page)).toContainText('En préparation');

  // Cancelling asks first.
  await page.getByRole('button', { name: 'Annuler la commande' }).click();
  const dialog = page.getByRole('dialog', { name: 'Annuler cette commande ?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Oui, annuler' }).click();
  await expect(heading(page)).toContainText('Annulée');
  await expect(history.getByRole('listitem')).toHaveCount(4);
  await expect(page.getByText('Cette commande est terminée')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmer', exact: true })).toHaveCount(0);
});

test('the delivery slip is what prints', async ({ page }, testInfo) => {
  await login(page);
  await page.goto(`/admin/orders?q=${encodeURIComponent(orderNumber)}`);
  await page.getByRole('link', { name: orderNumber }).click();
  await expect(heading(page)).toContainText(orderNumber);

  const whatsapp = page.getByRole('link', { name: 'WhatsApp destinataire' });
  expect(await whatsapp.getAttribute('href')).toMatch(
    /^https:\/\/wa\.me\/212633334444\?text=Bonjour%20Destinataire%20E2E/,
  );

  await page.emulateMedia({ media: 'print' });
  // The slip is the only part printed: check its content inside it.
  const slip = page.locator('section').filter({ hasText: `Bon de livraison ${orderNumber}` });
  await expect(slip).toBeVisible();
  await expect(slip).toContainText('Destinataire E2E');
  await expect(slip).toContainText('0633334444');
  await expect(slip).toContainText('7 avenue Pasteur, Tanger');
  await expect(slip).toContainText('Deuxième étage');
  await expect(slip).toContainText('Joyeux anniversaire !');
  await expect(slip).toContainText('De la part de Cliente E2E Commandes');
  // Prices aren't on the courier's slip.
  await expect(slip).not.toContainText('MAD');
  // Screen-only parts disappear: the dashboard navigation and the action buttons.
  await expect(page.getByRole('button', { name: 'Imprimer le bon de livraison' })).toBeHidden();
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.getByRole('link', { name: 'Toutes les commandes' })).toBeHidden();
  // Kept in test-results/admin for a look at the printed slip.
  await page.screenshot({ path: testInfo.outputPath('delivery-slip.png'), fullPage: true });
});
