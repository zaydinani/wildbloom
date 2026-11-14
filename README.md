# Wildbloom — Flower shop template

A complete, bilingual flower shop built with **Next.js (App Router)**, **TypeScript** and **SCSS Modules**. No UI library, no Tailwind: every component is hand-built, documented and reusable.

The demo is a florist in **Tangier, Morocco** (French first, English second), but everything shop-specific — name, city, delivery fee, hours, currency, colours — lives in a few config files.

> **Before you sell or launch:** the demo photos are from Unsplash and must be replaced. See [CREDITS.md](CREDITS.md).

## Features

- **Catalogue**: shop with filters (occasion, category, flower type, colour, price, stock), sorting and pagination stored in the URL; product pages with sizes (Classic / Deluxe / Grand), add-ons (vase, chocolates, balloon, card) and live total; occasion landing pages.
- **Cart & wishlist**: saved in the browser, slide-out cart drawer, cart page with the delivery fee and free-delivery progress, wishlist with "move to cart", toast notifications. No hydration flashes.
- **Checkout (cash on delivery)**: 3 steps with Zod validation — customer, delivery (address, date, time slot, recipient, gift message), review. Same-day cutoff and slots are computed in the shop's time zone. Prices are re-checked against the catalogue before ordering.
- **WhatsApp**: floating chat button, "Order via WhatsApp" on every product, and the order summary sent to the shop from the confirmation page.
- **i18n**: `next-intl`, French without URL prefix (`/boutique`), English under `/en` (`/en/shop`), localized slugs, language switcher.
- **Local SEO**: per-page metadata, canonical + hreflang, Open Graph / Twitter cards with generated share images, JSON-LD (`Florist`, `Organization`, `Product`, `BreadcrumbList`, `FAQPage`, `WebSite`), `sitemap.xml`, `robots.txt`.
- **Pages**: home, shop, product, occasions, cart, wishlist, checkout, confirmation, about, contact (form + map), FAQ, delivery info, 404 — and a hidden `/styleguide` showing every component.
- **Tested**: unit tests, end-to-end customer journeys and automated accessibility checks.
- **Accessible**: keyboard navigation, visible focus, skip link, labelled controls, focus kept inside drawers and modals, `prefers-reduced-motion` respected. Layout uses logical CSS properties, ready for right-to-left languages.

---

## Quick start

Requirements: **Node.js 20.9+**.

```bash
npm install
cp apps/web/.env.example apps/web/.env.local
npm run dev
```

Open http://localhost:3000. French is at `/`, English at `/en`.

| Script                         | What it does                                           |
| ------------------------------ | ------------------------------------------------------ |
| `npm run dev`                  | Development server                                     |
| `npm run build` / `npm start`  | Production build / serve it                            |
| `npm run lint`                 | ESLint, including the architecture rules below         |
| `npm run typecheck`            | TypeScript, no emit                                    |
| `npm run format`               | Prettier                                               |
| `npm test`                     | Unit tests (Vitest)                                    |
| `npm run test:e2e`             | Builds, then customer journeys and accessibility tests |
| `npm run test:visual`          | Screenshot comparison (needs a build and a baseline)   |
| `npm run test:visual:baseline` | Captures the screenshots to compare against            |

### Environment

`apps/web/.env.example` lists the only variable, with comments:

| Variable               | Purpose                                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Your public URL (`https://your-domain.com`, no trailing slash). Used for canonical links, hreflang, the sitemap, share cards and structured data. **Set it in production.** |

---

## Project structure

The repository is an npm workspaces monorepo. The storefront lives in `apps/web`; root scripts (`npm run dev`, `build`, `lint`, `typecheck`, `test`) run across every workspace.

```
packages/shared/   Zod schemas and types shared by the storefront and the API (@wildbloom/shared)
apps/api/          Express API (@wildbloom/api), in progress: see CLAUDE.md
apps/web/          The Next.js storefront (everything below is inside it)
src/
  app/            Routes only. Pages are thin: they fetch data and compose components.
    [locale]/     Every page, per language (folder names are the internal, English paths)
    api/          /api/products (for the wishlist & price checks), /api/og (share images)
    sitemap.ts, robots.ts, icon.svg
  config/         site.config.ts, shop.config.ts, nav.ts, money.ts   ← the files you edit most
  data/           Demo content (products, categories, occasions, add-ons, page images)
  lib/
    data/         The ONLY way pages read content: getProducts(), getProductBySlug()…
    money/        Price arithmetic (refuses to mix currencies)
    cart/         Cart types, totals and delivery fees (pure functions)
    delivery/     Same-day cutoff, delivery days and time slots (pure functions)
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
    abstracts/    SCSS helpers: color(), space(), mq(), on-hover, touch-target…
tests/
  unit/           Pure logic and validators
  e2e/            Customer journeys and accessibility
  visual/         Screenshot comparison
```

Each component lives in its own folder (`Button/Button.tsx`, `Button.module.scss`, `index.ts`) with typed props and a short doc comment. Components are server components unless they need the browser; only the smallest interactive parts are marked `"use client"`.

### Architecture rules (enforced by ESLint)

Dependencies flow one way: `app → features → components → lib → config`.

- `components/ui` never imports from `features`, `commerce`, `layout`, `app` or data.
- `components/commerce` and `components/sections` never import from `features`: state (cart, wishlist) is passed in through props or slots. The connected versions live in `features/` (e.g. `WishlistToggle`, `CartDrawerContainer`, `ShopProductGrid`).
- Only `lib/data` reads the mock files in `apps/web/src/data`.

`npm run lint` fails if a rule is broken, so the components stay reusable in other projects.

---

## Rebrand the shop

### Name, logo and contact

Edit **`apps/web/src/config/site.config.ts`**: `name`, `logo.text`, `contact` (phone, email, WhatsApp number in international format, digits only) and `social` links.

To use an image logo, put it in `apps/web/public` and set `logo.image: '/logo.svg'`. The SVG flower is replaced everywhere. Replace `apps/web/src/app/icon.svg` for the favicon.

### Colours

Open **`apps/web/src/styles/tokens.css`**. The **palette** block at the top holds the raw colours; the **semantic** block maps them to roles (`--color-primary`, `--color-surface`…). Changing the palette is usually enough. Components only use semantic tokens — never raw values.

The generated share image (`apps/web/src/app/api/og/route.tsx`) can't read CSS variables: update its `colors` object to match. The browser theme colour is in `apps/web/src/app/[locale]/layout.tsx` (`viewport.themeColor`).

### Fonts

Swap the two `next/font/google` imports in **`apps/web/src/styles/fonts.ts`**. Also change the font family requested in `apps/web/src/app/api/og/route.tsx` if you want share cards to match.

### Spacing, radius, shadows

All in `tokens.css` (`--space-*`, `--radius-*`, `--shadow-*`).

### Writing styles

Every module starts with `@use 'abstracts' as *;`, which gives you:

| Helper                                                                | Use                                                  |
| --------------------------------------------------------------------- | ---------------------------------------------------- |
| `color(primary)`, `space(4)`, `radius(md)`, `shadow(sm)`, `z(sticky)` | Read a design token                                  |
| `token(duration-fast)`                                                | Read any other token                                 |
| `rem(40)`                                                             | A one-off size in design pixels (`2.5rem`)           |
| `@include mq(md)` / `mq-down(2xs)`                                    | Breakpoints from `abstracts/_variables.scss`         |
| `@include on-hover`                                                   | Hover styles for pointer devices only                |
| `@include reduced-motion`                                             | Styles for visitors who ask for less motion          |
| `@include text(sm, $weight: medium)`                                  | Type styles from tokens                              |
| `@include flex-center`, `flex-row-center`, `flex-column`              | Common flex layouts                                  |
| `@include touch-target`                                               | Grows the tap area to 44px without changing the look |

Class names are descriptive camelCase: component + part + state (`productCardPriceRow`, `wishlistButtonIsActive`).

---

## Change the city, delivery fee and rules

Everything location-related comes from **`apps/web/src/config/site.config.ts`**. Change it once and the whole site follows: titles, SEO keywords, structured data, the map, FAQ answers, delivery and checkout.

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
currency: { code: currencyCode }, // set in apps/web/src/config/money.ts
delivery: {
  sameDayCutoff: '14:00',
  maxDaysAhead: 14,
  leadTimeMinutes: 90,          // today's slots starting sooner are hidden
  closedDays: [],               // e.g. ['Su']
  city,                         // the city delivered to, everywhere in it
  fee: minorUnits(3000),        // one fee for any address; minorUnits(0) = always free
  freeAbove: minorUnits(50000), // free from this order amount; null to always charge
  timeSlots: [{ id: 'morning', start: '09:00', end: '12:00' }, …],
},
```

**Prices carry their currency and are stored in minor units** (centimes): `{ amount: 2000, currency: 'MAD' }` is 20.00 MAD. This avoids rounding errors, and mixing two currencies throws an error instead of showing a wrong total. Write them with `minorUnits(2000)`. Prices are displayed with `Intl.NumberFormat` for each locale (`apps/web/src/i18n/locales.ts → intlLocale`).

To change currency, edit `currencyCode` in **`apps/web/src/config/money.ts`** and check `intlLocale`, which controls number formatting. The display assumes two decimal places, so a currency like the yen needs a small change in `apps/web/src/lib/format/money.ts`.

The shop delivers anywhere in `delivery.city` at one price. The fee comes from `getDeliveryFee(subtotal)` (**`apps/web/src/lib/cart/totals.ts`**): `fee`, or nothing once the subtotal reaches `freeAbove`. The home page, delivery page, cart, checkout, FAQ and structured data all read these values, so changing them here is enough. Customers type their neighbourhood as part of the address.

Two checkout messages name the country (`checkout.errors.localPhone` and `selfPhoneNotLocal`, with an example number). Update them along with `localPhonePattern` when you change country.

---

## Content

### Products, categories, occasions, add-ons

Demo content lives in **`apps/web/src/data/`**. Each file is typed, so your editor lists required fields. It is also checked when it loads (`apps/web/src/lib/data/catalogue.ts`): a missing translation, duplicate slug or mistyped id stops the build with a message naming the entry.

- **`products.ts`** — add an object to `productInputs`. Use `sizes([classic, deluxe, grand])` (MAD) for three sizes, or `single(price)` for one. The listing price is computed from the cheapest size. Tags `new`, `bestseller`, `seasonal` show as badges; `featured: true` puts it on the home page.
- **`categories.ts`, `occasions.ts`** — `id` / `slug` appear in URLs (`/occasions/anniversaire`, `/boutique?category=roses`).
- **`taxonomy.ts`** — flower types and colours used by the filters. A colour's `swatch` is any CSS background.
- **`addOns.ts`** — extras offered on product pages, priced with `minorUnits(12000)`; each product lists the ones it accepts in `addOnIds`.
- **`home.ts`, `pages.ts`** — home hero and about-page images.

Shop display settings (products per page, featured count, price filter ranges) are in **`apps/web/src/config/shop.config.ts`**.

### Images

**Replace the demo photos before selling or launching**: they come from Unsplash (`apps/web/src/data/images.ts`), whose licence restricts selling them. See [CREDITS.md](CREDITS.md). For your own, use any URL and add its host to `images.remotePatterns` in **`apps/web/next.config.ts`**, or put files in `apps/web/public` and use `/images/…` paths.

### Navigation

Header and footer links are in **`apps/web/src/config/nav.ts`**. Labels are translation keys under `nav`.

---

## Text and languages

All UI text is in **`apps/web/src/messages/fr.json`** and **`en.json`** — components contain no hard-coded copy. Keys are type-checked against `fr.json`: using a key that doesn't exist fails `npm run typecheck`. Keep `en.json` (and any other language) with the same keys. To keep pages light, namespaces only server components read aren't sent to the browser (`serverOnlyNamespaces` in `apps/web/src/app/[locale]/layout.tsx`): if a client component starts using one, remove it from that list. Texts use [ICU syntax](https://next-intl.dev/docs/usage/messages) for variables (`{city}`) and plurals.

Localized URLs (`/boutique` ↔ `/en/shop`) are defined in **`apps/web/src/i18n/routing.ts → pathnames`**.

### Add a language (e.g. Arabic)

1. `apps/web/src/i18n/locales.ts`: add `'ar'` to `locales`, its direction (`ar: 'rtl'`), label and Intl locale (`'ar-MA'`).
2. Create `apps/web/src/messages/ar.json` (copy `fr.json` and translate).
3. `apps/web/src/i18n/routing.ts`: add `ar` slugs to each localized pathname.
4. Run `npm run typecheck`: TypeScript lists every `Localized` value missing an `ar` entry (config, data). Fill them in.
5. Add its Open Graph code in `apps/web/src/lib/seo/metadata.ts` (`ogLocale`) and a tagline in `apps/web/src/app/api/og/route.tsx`.

Styles already use logical properties (`margin-inline-start`, `inset-inline-end`…), and arrows and the cart drawer flip automatically, so RTL layouts work without CSS changes.

---

## Orders, payments and going live

### How checkout works today

There is **no backend**: placing an order validates everything, re-checks prices, then stores the order in the browser session and shows the confirmation page. **The shop is not notified automatically** — the confirmation page has a **"Send on WhatsApp"** button that sends the full order summary to your WhatsApp number. Many small shops run exactly like this. For automatic notifications, add a backend (below).

### Store orders in a database / send emails

Checkout talks to an `OrderRepository` (**`apps/web/src/lib/orders/types.ts`**). Implement `create()` with a call to your API route or database, then swap the export in **`apps/web/src/lib/orders/index.ts`**. Nothing else changes.

### Add a payment method (Stripe, CMI…)

Payment methods implement `PaymentProvider` (**`apps/web/src/features/checkout/payments/`**). Cash on delivery is `cashOnDelivery.ts`. To add one: add its id to `PaymentMethodId`, implement `process()` (create the payment session on your server and return `redirectUrl` for hosted pages), register it in `payments/index.ts`, and add its texts under `checkout.payment` in the messages.

### Move the catalogue to a database (MongoDB…)

Pages only call the async functions in **`apps/web/src/lib/data`** (`getProducts`, `getProductBySlug`, `getOccasions`…). Re-implement them against your database and return the same types (`apps/web/src/lib/data/types.ts`). Pages, components and SEO stay untouched. `getProducts()` already accepts a query (filters, sort, limit, offset) you can map to a database query.

### Saved data in the browser

The cart and wishlist are saved in localStorage under `wildbloom:cart:v2` and `wildbloom:wishlist:v1` (`apps/web/src/features/cart/cartStore.ts`, `apps/web/src/features/wishlist/components/WishlistProvider/`). Saved data is validated on read; bump the version suffix if you change the shape of a cart line.

---

## SEO checklist before launch

- [ ] Set `NEXT_PUBLIC_SITE_URL` to your domain.
- [ ] Real address, phone, coordinates and hours in `site.config.ts` (they feed the `Florist` structured data).
- [ ] Optional: your Google Maps embed URL in `location.mapEmbedUrl`.
- [ ] Replace the demo photos and their alt texts (required: see [CREDITS.md](CREDITS.md)).
- [ ] Review titles and descriptions in `messages/*.json` (`meta`, and each page's `metaTitle` / `description`).
- [ ] Submit `https://your-domain.com/sitemap.xml` in Google Search Console.
- [ ] Test a product page with Google's Rich Results Test.

---

## The styleguide

`/styleguide` (hidden, `noindex`) shows every component with its variants and states — handy when changing tokens. To remove it from your site, delete `apps/web/src/app/[locale]/styleguide/` and the `styleguide` block in the message files.

## Testing

```bash
npm test
```

```bash
npm run test:e2e
```

The first covers pure logic: money, cart totals, delivery fees, cutoff, time slots, validators. The second builds the site and runs real customer journeys in Chromium, plus accessibility checks that fail on any serious [axe](https://github.com/dequelabs/axe-core) issue. Run `npx playwright install chromium` once before the browser tests.

To prove a change leaves the design untouched: on the unchanged code run `npm run build` and `npm run test:visual:baseline`, make your change, then run `npm run build` and `npm run test:visual`. Screenshots depend on the machine, so they aren't committed.

## Deploy to Vercel

1. Push the project to a GitHub, GitLab or Bitbucket repository.
2. On [vercel.com](https://vercel.com), choose **Add New → Project** and import it. The Next.js settings are detected automatically.
3. Under **Environment Variables**, add `NEXT_PUBLIC_SITE_URL` with your final address, e.g. `https://your-domain.com`.
4. Click **Deploy**. Then add your domain under **Settings → Domains**. If the address changed, update the variable and redeploy.

Any other Node.js host works too: `npm install && npm run build && npm start`, with the same variable. Product, occasion and static pages are pre-rendered at build time; the shop page renders on demand because filters live in the URL.

## Tech stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript (strict) · next-intl 4 · Zod 4 · SCSS Modules + custom properties · clsx · Vitest + Playwright + axe · ESLint + Prettier.

## Licences and changes

Fonts, images, icons and libraries are listed in [CREDITS.md](CREDITS.md). Version history is in [CHANGELOG.md](CHANGELOG.md).
