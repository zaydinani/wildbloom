import { variantSizeLabels, type Locale, type Money, type Order } from '@wildbloom/shared';
import type { MailMessage } from './types';

/*
 * The emails sent for a new order: one to the shop (in its main language, with
 * a link to the order in the dashboard) and an optional confirmation to the
 * customer (in the language they ordered in). Every value a visitor typed is
 * escaped before it goes into the HTML.
 */

export type ShopInfo = {
  name: string;
  email: string;
  phone: string;
};

const intlLocale: Record<Locale, string> = { fr: 'fr-MA', en: 'en-GB' };

/** "Label : value" in French (space before the colon), "Label: value" in English. */
const colon: Record<Locale, string> = { fr: ' : ', en: ': ' };

const copy = {
  fr: {
    ownerSubject: (number: string, total: string) => `Nouvelle commande ${number} — ${total}`,
    ownerIntro: (number: string) => `Une nouvelle commande vient d'arriver : ${number}.`,
    customerSubject: (number: string, shop: string) => `Votre commande ${number} chez ${shop}`,
    customerIntro: (name: string) =>
      `Bonjour ${name}, merci pour votre commande ! Nous la préparons avec soin.`,
    items: 'Articles',
    size: 'Taille',
    addOns: 'Suppléments',
    subtotal: 'Sous-total',
    deliveryFee: 'Livraison',
    free: 'Offerte',
    total: 'Total',
    delivery: 'Livraison',
    slot: 'Créneau',
    recipient: 'Destinataire',
    address: 'Adresse',
    instructions: 'Instructions',
    giftMessage: 'Message de la carte',
    anonymous: 'Carte anonyme',
    customer: 'Client',
    payment: 'Paiement à la livraison (espèces).',
    openOrder: 'Voir la commande dans le tableau de bord',
    questions: (shop: ShopInfo) =>
      `Une question ? Écrivez-nous à ${shop.email} ou appelez le ${shop.phone}.`,
    signature: (shop: string) => `L'équipe ${shop}`,
  },
  en: {
    ownerSubject: (number: string, total: string) => `New order ${number} — ${total}`,
    ownerIntro: (number: string) => `A new order just came in: ${number}.`,
    customerSubject: (number: string, shop: string) => `Your ${shop} order ${number}`,
    customerIntro: (name: string) =>
      `Hello ${name}, thank you for your order! We're preparing it with care.`,
    items: 'Items',
    size: 'Size',
    addOns: 'Add-ons',
    subtotal: 'Subtotal',
    deliveryFee: 'Delivery',
    free: 'Free',
    total: 'Total',
    delivery: 'Delivery',
    slot: 'Time slot',
    recipient: 'Recipient',
    address: 'Address',
    instructions: 'Instructions',
    giftMessage: 'Card message',
    anonymous: 'Anonymous card',
    customer: 'Customer',
    payment: 'Cash on delivery.',
    openOrder: 'Open the order in the dashboard',
    questions: (shop: ShopInfo) => `Any question? Write to ${shop.email} or call ${shop.phone}.`,
    signature: (shop: string) => `The ${shop} team`,
  },
} satisfies Record<Locale, unknown>;

/** Makes text safe to put inside HTML. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatMoney({ amount, currency }: Money, locale: Locale): string {
  const major = amount / 100;
  return new Intl.NumberFormat(intlLocale[locale], {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major);
}

/** "2026-12-03" → "jeudi 3 décembre 2026" / "Thursday 3 December 2026". */
export function formatDate(isoDate: string, locale: Locale): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Intl.DateTimeFormat(intlLocale[locale], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year!, month! - 1, day!)));
}

type Row = [label: string, value: string];

/** The parts both emails share, as label/value rows and item lines. */
function orderParts(order: Order, locale: Locale) {
  const t = copy[locale];
  const money = (value: Money) => formatMoney(value, locale);
  const items = order.lines.map((line) => {
    const details = [
      ...(line.showSize
        ? [`${t.size}${colon[locale]}${variantSizeLabels[line.size][locale]}`]
        : []),
      ...(line.addOns.length > 0
        ? [
            `${t.addOns}${colon[locale]}${line.addOns.map((addOn) => addOn.name[locale]).join(', ')}`,
          ]
        : []),
    ];
    const lineTotal = {
      amount:
        (line.unitPrice.amount + line.addOns.reduce((sum, addOn) => sum + addOn.price.amount, 0)) *
        line.quantity,
      currency: line.unitPrice.currency,
    };
    return { title: `${line.quantity} × ${line.name[locale]}`, details, price: money(lineTotal) };
  });
  const totals: Row[] = [
    [t.subtotal, money(order.subtotal)],
    [t.deliveryFee, order.deliveryFee.amount === 0 ? t.free : money(order.deliveryFee)],
    [t.total, money(order.total)],
  ];
  const { delivery } = order;
  const deliveryRows: Row[] = [
    [t.delivery, formatDate(delivery.date, locale)],
    [t.slot, `${delivery.slot.start} – ${delivery.slot.end}`],
    [t.recipient, `${delivery.recipient.name} (${delivery.recipient.phone})`],
    [t.address, delivery.address],
    ...(delivery.instructions ? ([[t.instructions, delivery.instructions]] as Row[]) : []),
    ...(delivery.giftMessage ? ([[t.giftMessage, delivery.giftMessage]] as Row[]) : []),
    ...(delivery.anonymous ? ([[t.anonymous, '✓']] as Row[]) : []),
  ];
  return { items, totals, deliveryRows };
}

function renderText(
  locale: Locale,
  intro: string,
  parts: ReturnType<typeof orderParts>,
  extraRows: Row[],
  outro: string[],
): string {
  const rows = (list: Row[]) => list.map(([label, value]) => `${label}${colon[locale]}${value}`);
  return [
    intro,
    '',
    ...parts.items.flatMap((item) => [
      `${item.title} — ${item.price}`,
      ...item.details.map((detail) => `   ${detail}`),
    ]),
    '',
    ...rows(parts.totals),
    '',
    ...rows(parts.deliveryRows),
    ...rows(extraRows),
    '',
    ...outro,
  ].join('\n');
}

function renderHtml(
  intro: string,
  parts: ReturnType<typeof orderParts>,
  extraRows: Row[],
  outro: string[],
  link?: { href: string; label: string },
): string {
  const e = escapeHtml;
  const table = (rows: Row[]) =>
    `<table cellpadding="4" cellspacing="0">${rows
      .map(([label, value]) => `<tr><td><strong>${e(label)}</strong></td><td>${e(value)}</td></tr>`)
      .join('')}</table>`;
  return [
    '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#2b2522">',
    `<p>${e(intro)}</p>`,
    '<ul>',
    ...parts.items.map(
      (item) =>
        `<li>${e(item.title)} — ${e(item.price)}${item.details
          .map((detail) => `<br><small>${e(detail)}</small>`)
          .join('')}</li>`,
    ),
    '</ul>',
    table(parts.totals),
    '<hr>',
    table([...parts.deliveryRows, ...extraRows]),
    link ? `<p><a href="${e(link.href)}">${e(link.label)}</a></p>` : '',
    ...outro.map((line) => `<p>${e(line)}</p>`),
    '</div>',
  ].join('\n');
}

/** The shop's email about a new order, in the shop's main language. */
export function ownerOrderEmail(
  order: Order,
  options: { locale: Locale; dashboardUrl: string },
): Omit<MailMessage, 'to'> {
  const { locale, dashboardUrl } = options;
  const t = copy[locale];
  const parts = orderParts(order, locale);
  const { customer } = order;
  const customerRows: Row[] = [
    [
      t.customer,
      `${customer.fullName} (${customer.phone}${customer.email ? `, ${customer.email}` : ''})`,
    ],
  ];
  const intro = t.ownerIntro(order.number);
  const outro = [`${t.openOrder}${colon[locale]}${dashboardUrl}`];
  return {
    subject: t.ownerSubject(order.number, formatMoney(order.total, locale)),
    text: renderText(locale, intro, parts, customerRows, outro),
    html: renderHtml(intro, parts, customerRows, [], { href: dashboardUrl, label: t.openOrder }),
  };
}

/** The customer's confirmation, in the language they ordered in. */
export function customerOrderEmail(order: Order, shop: ShopInfo): Omit<MailMessage, 'to'> {
  const locale = order.locale;
  const t = copy[locale];
  const parts = orderParts(order, locale);
  const intro = t.customerIntro(order.customer.fullName);
  const outro = [t.payment, t.questions(shop), t.signature(shop.name)];
  return {
    subject: t.customerSubject(order.number, shop.name),
    text: renderText(locale, intro, parts, [], outro),
    html: renderHtml(intro, parts, [], outro),
  };
}
