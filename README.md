# Wildbloom — Flower shop template

A complete, bilingual flower shop built with **Next.js (App Router)**, **TypeScript** and **CSS Modules**. No UI library, no Tailwind: every component is hand-built, documented and reusable.

The demo is a florist in **Tangier, Morocco** (French first, English second), but everything shop-specific — name, city, neighbourhoods, fees, hours, currency, colours — lives in a few config files.

## Features

- **Catalogue**: shop with filters (occasion, category, flower type, colour, price, stock), sorting and pagination stored in the URL; product pages with sizes (Classic / Deluxe / Grand), add-ons (vase, chocolates, balloon, card) and live total; occasion landing pages.
- **Cart & wishlist**: saved in the browser, slide-out cart drawer, cart page with delivery fee per neighbourhood, wishlist with "move to cart", toast notifications. No hydration flashes.
- **Checkout (cash on delivery)**: 3 steps with Zod validation — customer, delivery (neighbourhood, date, time slot, recipient, gift message), review. Same-day cutoff and slots are computed in the shop's time zone. Prices are re-checked against the catalogue before ordering.
- **WhatsApp**: floating chat button, "Order via WhatsApp" on every product, and the order summary sent to the shop from the confirmation page.
- **i18n**: `next-intl`, French without URL prefix (`/boutique`), English under `/en` (`/en/shop`), localized slugs, language switcher.
- **Local SEO**: per-page metadata, canonical + hreflang, Open Graph / Twitter cards with generated share images, JSON-LD (`Florist`, `Product`, `BreadcrumbList`, `FAQPage`, `WebSite`), `sitemap.xml`, `robots.txt`.
- **Pages**: home, shop, product, occasions, cart, wishlist, checkout, confirmation, about, contact (form + map), FAQ, delivery info, 404 — and a hidden `/styleguide` showing every component.
- **Accessible**: keyboard navigation, visible focus, skip link, labelled controls, focus kept inside drawers and modals, `prefers-reduced-motion` respected. Layout uses logical CSS properties, ready for right-to-left languages.

---

## Quick start

Requirements: **Node.js 20.9+**.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. French is at `/`, English at `/en`.

| Script                        | What it does                                   |
| ----------------------------- | ---------------------------------------------- |
| `npm run dev`                 | Development server                             |
| `npm run build` / `npm start` | Production build / serve it                    |
| `npm run lint`                | ESLint, including the architecture rules below |
| `npm run typecheck`           | TypeScript, no emit                            |
| `npm run format`              | Prettier                                       |

### Environment

| Variable               | Purpose                                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Your public URL (`https://your-domain.com`, no trailing slash). Used for canonical links, hreflang, the sitemap, share cards and structured data. **Set it in production.** |

---

## Project structure

```
src/
  app/            Routes only. Pages are thin: they fetch data and compose components.
    [locale]/     Every page, per language (folder names are the internal, English paths)
    api/          /api/products (for the wishlist & price checks), /api/og (share images)
    sitemap.ts, robots.ts, icon.svg
  config/         site.config.ts, shop.config.ts, nav.ts   ← the files you edit most
  data/           Demo content (products, categories, occasions, add-ons, page images)
  lib/
    data/         The ONLY way pages read content: getProducts(), getProductBySlug()…
    cart/         Cart types and totals (pure functions)
    orders/       Order types + the repository that stores orders
    seo/          Metadata builder, JSON-LD builders, URL helpers
    format/       Money, time, opening hours
  components/
    ui/           Primitives: Button, Input, Select, Modal, Drawer, Toast, Stepper…
    layout/       Header, Footer, Container, Section, PageHeader, LanguageSwitcher…
    commerce/     ProductCard, ProductGrid, PriceTag, VariantPicker, CartDrawer…
    sections/     Marketing blocks: Hero, FeatureList, CtaBanner, MediaText, MapEmbed…
    seo/          JsonLd
  features/       Stateful logic: cart, wishlist, checkout, delivery, products, contact, faq
  i18n/           Locales, routing (localized URLs), navigation helpers
  messages/       fr.json, en.json — every piece of UI text
  styles/         tokens.css (design tokens), globals.css, fonts.ts
```

Each component lives in its own folder (`Button/Button.tsx`, `Button.module.css`, `index.ts`) with typed props and a short doc comment.

### Architecture rules (enforced by ESLint)

Dependencies flow one way: `app → features → components → lib → config`.

- `components/ui` never imports from `features`, `commerce`, `layout`, `app` or data.
- `components/commerce` and `components/sections` never import from `features`: state (cart, wishlist) is passed in through props or slots. The connected versions live in `features/` (e.g. `WishlistToggle`, `CartDrawerContainer`, `ShopProductGrid`).
- Only `lib/data` reads the mock files in `src/data`.

`npm run lint` fails if a rule is broken, so the components stay reusable in other projects.

---

## Rebrand the shop

### Name, logo and contact

Edit **`src/config/site.config.ts`**: `name`, `logo.text`, `contact` (phone, email, WhatsApp number in international format, digits only) and `social` links.

To use an image logo, put it in `/public` and set `logo.image: '/logo.svg'`. The SVG flower is replaced everywhere. Replace `src/app/icon.svg` for the favicon.

### Colours

Open **`src/styles/tokens.css`**. The **palette** block at the top holds the raw colours; the **semantic** block maps them to roles (`--color-primary`, `--color-surface`…). Changing the palette is usually enough. Components only use semantic tokens — never raw values.

The generated share image (`src/app/api/og/route.tsx`) can't read CSS variables: update its `colors` object to match. The browser theme colour is in `src/app/[locale]/layout.tsx` (`viewport.themeColor`).

### Fonts

Swap the two `next/font/google` imports in **`src/styles/fonts.ts`**. Also change the font family requested in `src/app/api/og/route.tsx` if you want share cards to match.

### Spacing, radius, shadows

All in `tokens.css` (`--space-*`, `--radius-*`, `--shadow-*`).

---

## Change the city, delivery zones and rules

Everything location-related comes from **`src/config/site.config.ts`**. Change it once and the whole site follows: titles, SEO keywords, structured data, the map, FAQ answers, delivery and checkout.

```ts
location: {
  city: { fr: 'Tanger', en: 'Tangier' },
  streetAddress: '12 Boulevard Pasteur',
  postalCode: '90000',
  geo: { latitude: 35.7806, longitude: -5.8137 },
  localPhonePattern: '^(?:\\+212|00212|0)[5-7]\\d{8}$', // recipient phone validation
  mapEmbedUrl: null, // or a Google Maps "Embed a map" URL for your exact pin
},
timeZone: 'Africa/Casablanca',   // cutoffs and slots are computed in this zone
hours: [{ days: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], opens: '09:00', closes: '20:00' }],
currency: { code: 'MAD' },
delivery: {
  sameDayCutoff: '14:00',
  maxDaysAhead: 14,
  leadTimeMinutes: 90,          // today's slots starting sooner are hidden
  closedDays: [],               // e.g. ['Su']
  freeDeliveryThreshold: null,  // e.g. 50000 (= 500 MAD) to enable free delivery
  timeSlots: [{ id: 'morning', start: '09:00', end: '12:00' }, …],
  zones: [{ id: 'centre-ville', name: { fr: 'Centre-ville', en: 'City centre' }, fee: 2000 }, …],
},
```

**Money is stored in minor units** (centimes): `2000` = 20.00. This avoids rounding errors. Prices are displayed with `Intl.NumberFormat` for each locale (`src/i18n/locales.ts → intlLocale`).

Zone `id`s are stored with orders: add, rename the label or change fees freely, but avoid changing an existing `id`.

Two checkout messages name the country (`checkout.errors.localPhone` and `selfPhoneNotLocal`, with an example number). Update them along with `localPhonePattern` when you change country.

---

## Content

### Products, categories, occasions, add-ons

Demo content lives in **`src/data/`**. Each file is typed, so your editor lists required fields.

- **`products.ts`** — add an object to `productInputs`. Use `sizes([classic, deluxe, grand])` (MAD) for three sizes, or `single(price)` for one. The listing price is computed from the cheapest size. Tags `new`, `bestseller`, `seasonal` show as badges; `featured: true` puts it on the home page.
- **`categories.ts`, `occasions.ts`** — `id` / `slug` appear in URLs (`/occasions/anniversaire`, `/boutique?category=roses`).
- **`taxonomy.ts`** — flower types and colours used by the filters. A colour's `swatch` is any CSS background.
- **`addOns.ts`** — extras offered on product pages; each product lists the ones it accepts in `addOnIds`.
- **`home.ts`, `pages.ts`** — home hero and about-page images.

Shop display settings (products per page, featured count, price filter ranges) are in **`src/config/shop.config.ts`**.

### Images

Demo photos come from Unsplash (`src/data/images.ts`). For your own, use any URL and add its host to `images.remotePatterns` in **`next.config.ts`**, or put files in `/public` and use `/images/…` paths.

### Navigation

Header and footer links are in **`src/config/nav.ts`**. Labels are translation keys under `nav`.

---

## Text and languages

All UI text is in **`src/messages/fr.json`** and **`en.json`** — components contain no hard-coded copy. Keys are type-checked against `fr.json`: using a key that doesn't exist fails `npm run typecheck`. Keep `en.json` (and any other language) with the same keys. Texts use [ICU syntax](https://next-intl.dev/docs/usage/messages) for variables (`{city}`) and plurals.

Localized URLs (`/boutique` ↔ `/en/shop`) are defined in **`src/i18n/routing.ts → pathnames`**.

### Add a language (e.g. Arabic)

1. `src/i18n/locales.ts`: add `'ar'` to `locales`, its direction (`ar: 'rtl'`), label and Intl locale (`'ar-MA'`).
2. Create `src/messages/ar.json` (copy `fr.json` and translate).
3. `src/i18n/routing.ts`: add `ar` slugs to each localized pathname.
4. Run `npm run typecheck`: TypeScript lists every `Localized` value missing an `ar` entry (config, data). Fill them in.
5. Add its Open Graph code in `src/lib/seo/metadata.ts` (`ogLocale`) and a tagline in `src/app/api/og/route.tsx`.

Styles already use logical properties (`margin-inline-start`, `inset-inline-end`…), and arrows and the cart drawer flip automatically, so RTL layouts work without CSS changes.

---

## Orders, payments and going live

### How checkout works today

There is **no backend**: placing an order validates everything, re-checks prices, then stores the order in the browser session and shows the confirmation page. **The shop is not notified automatically** — the confirmation page has a **"Send on WhatsApp"** button that sends the full order summary to your WhatsApp number. Many small shops run exactly like this. For automatic notifications, add a backend (below).

### Store orders in a database / send emails

Checkout talks to an `OrderRepository` (**`src/lib/orders/types.ts`**). Implement `create()` with a call to your API route or database, then swap the export in **`src/lib/orders/index.ts`**. Nothing else changes.

### Add a payment method (Stripe, CMI…)

Payment methods implement `PaymentProvider` (**`src/features/checkout/payments/`**). Cash on delivery is `cashOnDelivery.ts`. To add one: add its id to `PaymentMethodId`, implement `process()` (create the payment session on your server and return `redirectUrl` for hosted pages), register it in `payments/index.ts`, and add its texts under `checkout.payment` in the messages.

### Move the catalogue to a database (MongoDB…)

Pages only call the async functions in **`src/lib/data`** (`getProducts`, `getProductBySlug`, `getOccasions`…). Re-implement them against your database and return the same types (`src/lib/data/types.ts`). Pages, components and SEO stay untouched. `getProducts()` already accepts a query (filters, sort, limit, offset) you can map to a database query.

### Saved data in the browser

The cart and wishlist are saved in localStorage under `wildbloom:cart:v1` and `wildbloom:wishlist:v1` (`src/features/cart/cartStore.ts`, `src/features/wishlist/WishlistProvider.tsx`). Saved data is validated on read; bump the `v1` suffix if you change the shape of a cart line.

---

## SEO checklist before launch

- [ ] Set `NEXT_PUBLIC_SITE_URL` to your domain.
- [ ] Real address, phone, coordinates and hours in `site.config.ts` (they feed the `Florist` structured data).
- [ ] Optional: your Google Maps embed URL in `location.mapEmbedUrl`.
- [ ] Replace the demo photos and their alt texts.
- [ ] Review titles and descriptions in `messages/*.json` (`meta`, and each page's `metaTitle` / `description`).
- [ ] Submit `https://your-domain.com/sitemap.xml` in Google Search Console.
- [ ] Test a product page with Google's Rich Results Test.

---

## The styleguide

`/styleguide` (hidden, `noindex`) shows every component with its variants and states — handy when changing tokens. To remove it from your site, delete `src/app/[locale]/styleguide/` and the `styleguide` block in the message files.

## Deployment

Any Node.js host that supports Next.js works. On **Vercel**: import the repository, set `NEXT_PUBLIC_SITE_URL`, deploy. Product, occasion and static pages are pre-rendered at build time; the shop page renders on demand because filters live in the URL.

## Tech stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript (strict) · next-intl 4 · Zod 4 · CSS Modules + custom properties · ESLint + Prettier.
