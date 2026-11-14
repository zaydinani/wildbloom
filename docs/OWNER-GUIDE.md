# Wildbloom — Owner's crash course (A to Z)

> Private guide for you, the template owner. It explains how the site works, where every piece of data lives, how to set it up for a client, and how to fix things when they break. A simpler client-facing guide can be derived from it later.

---

## Table of contents

1. [The big picture (read this first)](#1-the-big-picture-read-this-first)
2. [Running the project](#2-running-the-project)
3. [New client checklist (in order)](#3-new-client-checklist-in-order)
4. [Shop identity: name, logo, contact, socials](#4-shop-identity-name-logo-contact-socials)
5. [Location, hours and delivery rules](#5-location-hours-and-delivery-rules)
6. [Products](#6-products)
7. [Categories, occasions, flower types, colours, add-ons](#7-categories-occasions-flower-types-colours-add-ons)
8. [Home page and About page content](#8-home-page-and-about-page-content)
9. [Editing text (French and English)](#9-editing-text-french-and-english)
10. [Menus and links](#10-menus-and-links)
11. [Design: colours, fonts, shapes](#11-design-colours-fonts-shapes)
12. [Pages and URLs](#12-pages-and-urls)
13. [How the shop works for a customer](#13-how-the-shop-works-for-a-customer)
14. [Orders: what the shop owner receives](#14-orders-what-the-shop-owner-receives)
15. [SEO (Google)](#15-seo-google)
16. [Languages: removing or adding one](#16-languages-removing-or-adding-one)
17. [Putting the site online](#17-putting-the-site-online)
18. [Your workflow per client](#18-your-workflow-per-client)
19. [Reusing components in other projects](#19-reusing-components-in-other-projects)
20. [Going further: database, payments, dashboard](#20-going-further-database-payments-dashboard)
21. [Troubleshooting](#21-troubleshooting)
22. [Cheat sheet: "I want to… → edit this"](#22-cheat-sheet-i-want-to--edit-this)

---

## 1. The big picture (read this first)

There is **no admin panel and no database** yet. All content is in code files. You change a file, the site updates (instantly in development, after a redeploy in production).

You will spend 95% of your time in **five places**:

| What               | File / folder                                                    | Examples                                                               |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Shop settings      | `apps/web/src/config/site.config.ts`                             | Name, phone, WhatsApp, address, city, hours, delivery fee, cutoff time |
| Catalogue settings | `apps/web/src/config/shop.config.ts`                             | Products per page, price filter ranges                                 |
| Catalogue content  | `apps/web/src/data/*.ts`                                         | Products, categories, occasions, add-ons, home/about photos            |
| All visible text   | `apps/web/src/messages/fr.json`, `apps/web/src/messages/en.json` | Headings, buttons, FAQ, page descriptions                              |
| Look & feel        | `apps/web/src/styles/tokens.css`, `apps/web/src/styles/fonts.ts` | Colours, fonts, spacing, roundness                                     |

Everything else (components, pages, logic) you normally don't touch for a client.

### Folder map

```
wildBloom/
├─ apps/web/         ← the storefront: everything below is inside it
├─ src/
│  ├─ config/        ← shop settings (edit)
│  ├─ data/          ← products & content (edit)
│  ├─ messages/      ← all text, FR + EN (edit)
│  ├─ styles/        ← colours & fonts (edit)
│  ├─ app/           ← pages / URLs (rarely)
│  ├─ components/    ← building blocks (rarely)
│  │  ├─ ui/         buttons, inputs, modal, drawer, toast…
│  │  ├─ layout/     header, footer, page header…
│  │  ├─ commerce/   product card, cart item, price…
│  │  └─ sections/   hero, feature list, banners, map…
│  ├─ features/      ← cart, wishlist, checkout, delivery logic (rarely)
│  ├─ lib/           ← helpers: data access, formatting, SEO (rarely)
│  └─ i18n/          ← languages and translated URLs (sometimes)
├─ public/           ← your own images, files (add)
├─ docs/             ← this guide
├─ .env.local        ← site URL (create apps/web/.env.local from apps/web/.env.example)
└─ README.md         ← technical readme for buyers
```

### Three rules that save you time

1. **Prices are in centimes, with their currency.** `minorUnits(45000)` means 450.00 MAD. (In `products.ts` you can write MAD directly thanks to a helper — see §6.)
2. **Every text exists twice**: once in French, once in English. In data files you'll see `{ fr: '…', en: '…' }`; in messages there are two files. Always fill both.
3. **IDs are permanent.** Product slugs, category ids and time slot ids appear in URLs, carts and orders. Change their _labels_ freely, avoid changing the _ids_ after launch.

---

## 2. Running the project

### First time

You need **Node.js 20.9 or newer** (`node -v` to check).

```bash
npm install
```

```bash
cp apps/web/.env.example apps/web/.env.local
```

```bash
npm run dev
```

Open the address shown in the terminal (usually http://localhost:3000). If port 3000 is busy (another project), run:

```bash
npm run dev -- -p 3001
```

- French: `http://localhost:3000/`
- English: `http://localhost:3000/en`
- Component gallery: `http://localhost:3000/styleguide`

While `npm run dev` runs, every saved file refreshes the browser automatically.

### Useful commands

| Command             | Use it when                                                                   |
| ------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`       | Working on the site                                                           |
| `npm run typecheck` | After editing config or data: it tells you exactly what's missing or mistyped |
| `npm run lint`      | Before delivering: checks code quality and architecture rules                 |
| `npm run format`    | Tidies indentation of every file                                              |
| `npm test`          | After changing prices or delivery logic: runs the unit tests                  |
| `npm run test:e2e`  | Before delivering: buys a bouquet in a real browser and checks accessibility  |
| `npm run build`     | Final check before going online: builds the real production site              |
| `npm start`         | Runs the production build locally (after `npm run build`)                     |

**Golden habit:** after any change to `config/` or `data/`, run `npm run typecheck`. If you forgot an English translation, a field, or used an id that doesn't exist, TypeScript tells you the file and line.

---

## 3. New client checklist (in order)

Do these in this order and the site will be fully converted:

1. **Copy the project** into a new folder / repo for the client (§18).
2. **`.env.local`**: set `NEXT_PUBLIC_SITE_URL` (their domain, or keep localhost for now).
3. **`site.config.ts`**: name, logo text, phone, email, WhatsApp, socials (§4).
4. **`site.config.ts`**: city, address, coordinates, hours, time zone, currency (§5).
5. **`site.config.ts`**: delivery fee, free-delivery amount, cutoff, slots (§5).
6. **`data/products.ts`**: replace demo products with theirs (§6).
7. **`data/categories.ts`, `occasions.ts`, `taxonomy.ts`, `addOns.ts`**: adapt (§7).
8. **`data/home.ts`, `data/pages.ts`**: hero and about photos (§8).
9. **`messages/fr.json` + `en.json`**: about story, FAQ answers, taglines (§9).
10. **`styles/tokens.css`**: brand colours; `styles/fonts.ts`: fonts (§11).
11. **Logo**: text or image; replace `apps/web/src/app/icon.svg` (favicon) (§4).
12. **Share image colours**: `apps/web/src/app/api/og/route.tsx` (§11).
13. `npm run typecheck` → `npm run build` → deploy (§17).
14. **Google**: Search Console + Google Business Profile (§15).
15. **Test order** end to end with the client watching (§13–14).

---

## 4. Shop identity: name, logo, contact, socials

File: **`apps/web/src/config/site.config.ts`**

```ts
name: 'Wildbloom',                 // shop name: titles, footer, emails, structured data
url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',  // don't edit, use .env.local

logo: {
  text: 'Wildbloom',               // the wordmark next to the flower icon
  image: null,                     // or '/logo.svg' to use an image instead (see below)
},

contact: {
  phone: '+212 6 00 00 00 00',     // shown as written; spaces are fine
  email: 'bonjour@wildbloom.example',
  whatsapp: '212600000000',        // international format, DIGITS ONLY: no +, no spaces, no leading 0
},

social: {
  instagram: 'https://instagram.com/…',
  facebook: 'https://facebook.com/…',
  tiktok: 'https://tiktok.com/@…',
  // pinterest: 'https://pinterest.com/…',  (also supported)
},
```

### WhatsApp number format (common mistake)

Moroccan mobile `06 61 23 45 67` → `212661234567` (country code 212, drop the leading 0, digits only).
French mobile `06 12 34 56 78` → `33612345678`.

This number is used by: the floating green button, "Commander via WhatsApp" on products, the cart confirmation, the contact form and the footer.

### Socials

Delete a line to hide that network in the footer. Only `instagram`, `facebook`, `tiktok`, `pinterest` are supported out of the box.

### Logo

- **Text logo (default):** just change `logo.text`. The flower icon stays and uses the brand colours.
- **Image logo:** put the file in `apps/web/public/` (e.g. `apps/web/public/logo.svg`, ideally SVG or a PNG ~320×80), then set `image: '/logo.svg'`. It replaces icon + text everywhere.
- **Favicon (browser tab icon):** replace `apps/web/src/app/icon.svg` with the client's icon (keep the same filename). PNG works too: delete `icon.svg` and add `apps/web/src/app/icon.png` (512×512).

---

## 5. Location, hours and delivery rules

Same file: **`apps/web/src/config/site.config.ts`**. Everything here is reused automatically by: page titles, the announcement bar, the footer, the contact page, the map, FAQ answers, checkout and Google structured data.

### Location

```ts
location: {
  city: { fr: 'Tanger', en: 'Tangier' },
  region: { fr: 'Tanger-Tétouan-Al Hoceïma', en: 'Tangier-Tetouan-Al Hoceima' },
  country: { fr: 'Maroc', en: 'Morocco' },
  countryCode: 'MA',                // 2 letters (FR, BE, MA…)
  streetAddress: '12 Boulevard Pasteur',
  postalCode: '90000',
  geo: { latitude: 35.7806, longitude: -5.8137 },
  mapEmbedUrl: null,
  localPhonePattern: '^(?:\\+212|00212|0)[5-7]\\d{8}$',
},
```

**Getting coordinates:** in Google Maps, right-click the shop → the first line is `latitude, longitude` → click it to copy.

**Exact map pin (recommended):** by default the contact page shows a map centred on the coordinates. To show the client's real Google listing: Google Maps → search the business → **Share → Embed a map → Copy HTML**, then paste only the `src="…"` URL into `mapEmbedUrl: 'https://www.google.com/maps/embed?pb=…'`.

**Recipient phone validation (`localPhonePattern`):** at checkout the recipient's number must be local (the courier calls it). It's a regular expression. Ready-made ones:

| Country         | Pattern                                   |
| --------------- | ----------------------------------------- |
| Morocco         | `'^(?:\\+212\|00212\|0)[5-7]\\d{8}$'`     |
| France          | `'^(?:\\+33\|0033\|0)[1-9]\\d{8}$'`       |
| Belgium         | `'^(?:\\+32\|0032\|0)4\\d{8}$'` (mobiles) |
| Accept anything | `'^\\+?\\d{8,15}$'`                       |

(In the file, write `|` without the backslash shown in this table.) If you change country, also update the two error messages `checkout.errors.localPhone` and `selfPhoneNotLocal` in both message files (they mention Morocco and an example number).

### Time zone and currency

```ts
timeZone: 'Africa/Casablanca',   // e.g. 'Europe/Paris', 'Europe/Brussels'
currency: { code: currencyCode }, // change it in apps/web/src/config/money.ts, e.g. 'EUR'
```

The time zone matters: the same-day cutoff and today's slots are computed in **the shop's** time, not the visitor's.

To change currency, edit `currencyCode` in `apps/web/src/config/money.ts`, then check `apps/web/src/i18n/locales.ts → intlLocale` (`fr: 'fr-MA'`): it controls number formatting (`1.250 MAD` vs `1 250,00 €`). For France use `fr-FR`.

### Opening hours

```ts
hours: [
  { days: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], opens: '09:00', closes: '20:00' },
  { days: ['Su'], opens: '10:00', closes: '14:00' },
],
```

Day codes: `Mo Tu We Th Fr Sa Su`. Each line becomes one row in the footer and contact page ("lun. – sam. 09:00 – 20:00") and is sent to Google. Use consecutive days in a line (the display shows first – last). Closed on Sunday? Just remove the Sunday line.

### Delivery rules

```ts
delivery: {
  sameDayCutoff: '14:00',     // orders before this time can be delivered today
  maxDaysAhead: 14,           // how many days customers can book ahead
  leadTimeMinutes: 90,        // preparation time: today's slots starting sooner are hidden
  closedDays: [],             // days without delivery, e.g. ['Su']
  city,                       // the city delivered to (shared with the address above)
  fee: minorUnits(3000),      // one fee anywhere in the city; minorUnits(0) = always free
  freeAbove: minorUnits(50000), // free from 500 MAD; null = always charge the fee
  timeSlots: [
    { id: 'morning',   start: '09:00', end: '12:00' },
    { id: 'afternoon', start: '12:00', end: '16:00' },
    { id: 'evening',   start: '16:00', end: '20:00' },
  ],
},
```

How they interact (good to explain to clients):

- At 11:00 with cutoff 14:00 and lead time 90 min → today is bookable; the 09:00 slot is hidden (already passed), the 12:00 slot is offered only if 11:00 + 90 min ≤ 12:00 (no → hidden), the 16:00 slot is offered.
- At 15:00 → today is greyed out ("next delivery tomorrow").
- `closedDays: ['Su']` → every Sunday is greyed out in the date picker.

**Delivery fee:**

- There are no zones: the shop delivers to any address in the city at one price, and customers type their neighbourhood in the address.
- `fee` is in centimes: `minorUnits(3000)` = 30 MAD, `minorUnits(0)` = always free (shows "Gratuite").
- `freeAbove`: orders of this amount or more are delivered free; the cart shows how much is left. `null` turns it off.
- These values automatically appear in: the home page delivery section, the delivery page, the cart, the checkout, the product page, the FAQ answer and Google's "area served".

**Time slots:** labels are generated from the times ("09 h – 12 h" / "9 am – 12 pm"), so no translation needed. Keep `id`s simple and unique.

---

## 6. Products

File: **`apps/web/src/data/products.ts`**. Each product is one object in the `productInputs` list. The demo has 20 (`p-001` … `p-020`).

### Anatomy of a product

```ts
{
  id: 'p-021',                       // unique, never reused. Convention: p-001, p-002…
  slug: 'bouquet-printanier',        // URL: /boutique/bouquet-printanier — lowercase, hyphens, unique
  name: { fr: 'Bouquet Printanier', en: 'Spring Bouquet' },
  shortDescription: {                // 1 sentence: product cards, Google description
    fr: 'Un bouquet léger aux couleurs du printemps.',
    en: 'A light bouquet in spring colours.',
  },
  description: {                     // full paragraph on the product page
    fr: '…',
    en: '…',
  },
  images: [                          // first = main photo; second = shown on hover in the shop
    { src: unsplash('1561181286-d3fee7d55364'), alt: { fr: 'Description de la photo', en: 'Photo description' } },
    { src: '/images/products/printanier-2.jpg', alt: { fr: '…', en: '…' } },
  ],
  variants: sizes([350, 450, 600]),  // Classique / Deluxe / Grand prices in MAD (see below)
  addOnIds: ['vase', 'chocolats', 'ballon', 'carte'],   // extras offered on this product
  categoryIds: ['bouquets'],         // must exist in categories.ts
  occasionIds: ['anniversaire', 'merci'],               // must exist in occasions.ts
  flowerTypeIds: ['tulipes'],        // must exist in taxonomy.ts (can be [])
  colorIds: ['rose', 'blanc'],       // must exist in taxonomy.ts
  tags: ['new'],                     // 'new' | 'bestseller' | 'seasonal' → badges
  inStock: true,                     // false = "Épuisé" badge, can't be added to cart
  featured: false,                   // true = shown in "Nos coups de cœur" on the home page
  createdAt: '2026-11-01',           // used by the "Nouveautés" sort (newest first)
},
```

You don't write `price`: it's computed from the cheapest size.

### Sizes and prices — three ways

```ts
// 1. Classic / Deluxe / Grand (most bouquets) — prices in MAD
variants: sizes([350, 450, 600]),

// 2. Same, with a detail line under each size
variants: sizes(
  [300, 450, 750],
  [
    { fr: '12 roses', en: '12 roses' },
    { fr: '24 roses', en: '24 roses' },
    { fr: '50 roses', en: '50 roses' },
  ],
),

// 3. One size only (no size picker shown) — price in MAD
variants: single(150),
```

Custom: only two sizes (e.g. plants), written by hand — prices go through `mad()`:

```ts
variants: [
  { id: 'classic', price: mad(290), details: { fr: 'Pot Ø 14 cm', en: '14 cm pot' } },
  { id: 'deluxe',  price: mad(420), details: { fr: 'Pot Ø 19 cm', en: '19 cm pot' } },
],
```

Size ids are always `classic`, `deluxe` or `grand` (their names "Classique / Deluxe / Grand" are in the messages under `product.sizes` — rename them there, e.g. "Petit / Moyen / Grand"). The product page preselects **Deluxe** when it exists.

### Product photos

Two options:

1. **Your own files (recommended for clients):** put them in `apps/web/public/images/products/` and use `src: '/images/products/name.jpg'`.
   - Format: JPG or WebP, around **1200 × 1500 px (portrait 4:5)**, under ~400 KB. Next.js resizes them automatically.
2. **Online images:** any `https://` URL. The host must be allowed in **`apps/web/next.config.ts`** (`images.remotePatterns`). Unsplash is already allowed; the `unsplash('photo-id')` helper builds the URL from an Unsplash photo id.

Always write a real `alt` text (what's in the photo): it's used by screen readers and Google Images.

### Common product tasks

| Task                 | How                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------ |
| Add a product        | Copy an existing block in `productInputs`, change `id`, `slug` and everything else   |
| Remove a product     | Delete its block (its page, sitemap entry and related links disappear automatically) |
| Mark sold out        | `inStock: false`                                                                     |
| Put on the home page | `featured: true` (max 8 shown, in file order — `shop.config.ts → featuredCount`)     |
| Show "Nouveau"       | `tags: ['new']`                                                                      |
| Change price         | Edit the numbers in `sizes([…])` / `single(…)`                                       |
| Change display order | Default "Recommandés" sort = featured first, then newest `createdAt`                 |

Products in customers' carts keep the price they had when added, **but** checkout re-checks every price against this file before ordering and corrects it (the customer sees a "prices changed" notice). So editing prices is safe.

---

## 7. Categories, occasions, flower types, colours, add-ons

All in **`apps/web/src/data/`**. Each creates filters and pages automatically.

### Categories — `categories.ts`

Bouquets, Roses, Plantes, Compositions, Mariage, Deuil.

```ts
{
  id: 'bouquets', slug: 'bouquets',             // keep id = slug, lowercase-hyphens
  name: { fr: 'Bouquets', en: 'Bouquets' },
  description: { fr: '…', en: '…' },
  image: { src: …, alt: { fr: '…', en: '…' } },
},
```

Used by: shop filter "Catégorie", home "Parcourir par catégorie" tiles (which ones and in what order: `data/home.ts → featuredCategoryIds`), shop links `/boutique?category=bouquets`.

### Occasions — `occasions.ts`

Anniversaire, Amour, Mariage, Condoléances, Merci, Naissance, Bon rétablissement.

Same shape as categories. **Each occasion automatically gets its own landing page** (`/occasions/anniversaire`) with its products, a Google-friendly title ("Fleurs Anniversaire — Livraison à Tanger") and a sitemap entry. These pages are strong for local SEO: keep good descriptions.

To link a product to an occasion, add the occasion id to the product's `occasionIds`.

### Flower types and colours — `taxonomy.ts`

Shop filters "Type de fleur" and "Couleur".

```ts
{ id: 'roses', name: { fr: 'Roses', en: 'Roses' } },
{ id: 'rose', name: { fr: 'Rose', en: 'Pink' }, swatch: '#e59bb0' },   // swatch = any CSS colour
```

### Add-ons — `addOns.ts`

Vase (120), chocolates (90), balloon (60), premium card (30).

```ts
{
  id: 'vase',
  name: { fr: 'Vase en verre', en: 'Glass vase' },
  description: { fr: '…', en: '…' },
  price: minorUnits(12000),          // centimes here (= 120 MAD)
  image: { src: …, alt: { … } },
},
```

A product only offers the add-ons listed in its `addOnIds`. The free handwritten **message card** is not an add-on: it's always offered at checkout.

> If you delete an id (category, occasion, flower type, colour, add-on) that products still reference, the product simply won't match that filter. Run `npm run typecheck` and search the id in `products.ts` to clean up.

### Shop settings — `apps/web/src/config/shop.config.ts`

```ts
pageSize: 12,          // products per shop page
featuredCount: 8,      // products in "Nos coups de cœur" on home
relatedCount: 4,       // "Vous aimerez aussi" on product pages
priceRanges: [         // price filter buckets, in centimes
  { id: '0-300', max: minorUnits(30000) },
  { id: '300-500', min: minorUnits(30000), max: minorUnits(50000) },
  …
],
```

Price filter labels ("Moins de 300 MAD", "300 MAD – 500 MAD") are generated from these numbers.

---

## 8. Home page and About page content

### Photos — `apps/web/src/data/home.ts` and `apps/web/src/data/pages.ts`

```ts
// home.ts
hero: {
  image: { src: …, alt: {…} },            // big arch photo
  secondaryImage: { src: …, alt: {…} },   // small round photo (optional: delete to hide)
},
featuredCategoryIds: ['bouquets', 'roses', 'plantes', 'mariage'],  // category tiles on home

// pages.ts (About page)
storyImage: { … },    // next to "Des fleurs fraîches, composées à la main…"
studioImage: { … },   // next to "Du marché aux fleurs jusqu'à votre porte"
```

The hero image is also used as the shop's picture in Google structured data.

### Texts

All in the messages files (§9):

- Home: `home.hero.*`, `home.occasions.*`, `home.featured.*`, `home.features.*`, `home.categories.*`, `home.delivery.*`, `home.cta.*`
- About: `about.*` (story, values, studio, call-to-action)

What each home block is, top to bottom:

1. **Hero** — headline, intro, 2 buttons, 2 reassurance lines (cutoff + cash on delivery)
2. **Occasions rail** — automatic from `occasions.ts`
3. **Featured products** — products with `featured: true`
4. **4 selling points** — `home.features.*`
5. **Category tiles** — from `featuredCategoryIds`
6. **Delivery** — "Livraison partout à …" with three highlights (same day, fee, time slots), automatic from `site.config.ts`
7. **WhatsApp banner** — `home.cta.*`

The headline supports one emphasised part in italic colour: `"Des fleurs qui racontent <em>votre histoire</em>"`.

---

## 9. Editing text (French and English)

All visible text is in **`apps/web/src/messages/fr.json`** and **`apps/web/src/messages/en.json`**. They have exactly the same structure; only the values differ.

### Where things are

| Section in the file                       | What it controls                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `meta`                                    | Default page title, description, Google keywords                          |
| `nav`                                     | Menu and footer link labels                                               |
| `header`, `footer`, `announcement`        | Top bar, header, footer                                                   |
| `home`                                    | Home page                                                                 |
| `product`                                 | Product page (size names, buttons, delivery/care texts, WhatsApp message) |
| `shop`                                    | Shop page, filters, sorting, empty results                                |
| `occasions`                               | Occasion pages                                                            |
| `cart`, `wishlist`                        | Cart drawer, cart page, wishlist                                          |
| `checkout`                                | Checkout steps, labels, **error messages**                                |
| `confirmation`                            | Thank-you page + WhatsApp order recap                                     |
| `about`, `contact`, `faq`, `deliveryPage` | Static pages                                                              |
| `notFound`                                | 404 page                                                                  |
| `whatsapp`                                | Floating button label and default message                                 |
| `styleguide`                              | Only the hidden `/styleguide` page                                        |

### Syntax you'll meet

```json
"title": "Livraison de fleurs à {city}"
```

`{city}` is a **variable** filled automatically (from `site.config.ts`). Keep the braces and the name exactly; you can move it in the sentence.

```json
"resultCount": "{count, plural, =0 {Aucun produit} one {# produit} other {# produits}}"
```

A **plural**: `#` is replaced by the number. Edit only the words.

```json
"title": "Des fleurs qui racontent <em>votre histoire</em>"
```

A **tag**: the part inside `<em>` gets a special style. Keep the tag.

```json
"answer": "Bonjour,\nje souhaite…"
```

`\n` = line break (used in WhatsApp messages).

### Rules to avoid breaking things

- Use the **typographic apostrophe `’`** (as in the existing texts) rather than `'`. A straight `'` next to `{…}` can break a variable.
- Keep quotes `"` and commas valid JSON. If the site shows an error after editing, it's usually a missing comma or quote — your editor (VS Code) underlines it in red.
- When you add a key in one language, add it in the other.

### Check both languages have the same keys

```bash
node -e "const k=(o,p='')=>Object.entries(o).flatMap(([a,v])=>typeof v=='object'?k(v,p+a+'.'):[p+a]);const f=new Set(k(require('./src/messages/fr.json'))),e=new Set(k(require('./src/messages/en.json')));console.log('missing in EN:',[...f].filter(x=>!e.has(x)));console.log('missing in FR:',[...e].filter(x=>!f.has(x)))"
```

### The FAQ

Questions are in `faq.groups.<group>.items.<id>` (groups: order, delivery, payment, flowers). Answers can use: `{city}`, `{cutoff}`, `{price}` (the delivery fee, e.g. "30 MAD, gratuite dès 500 MAD d’achat"), `{slots}`, `{days}`, `{phone}`, `{name}` — they stay correct when you change the config.

**To add a question:** add its text in both message files, then add its id to the list in **`apps/web/src/features/faq/getFaq.ts`** (`structure`). Order in that list = order on the page. The FAQ is also sent to Google as structured data (can appear as rich results).

---

## 10. Menus and links

File: **`apps/web/src/config/nav.ts`**

```ts
export const mainNav = [               // header menu, in order
  { href: '/shop', labelKey: 'shop' },
  { href: '/occasions', labelKey: 'occasions' },
  { href: '/delivery', labelKey: 'delivery' },
  { href: '/about', labelKey: 'about' },
  { href: '/contact', labelKey: 'contact' },
];

export const footerNav = [ … ];        // footer columns
```

- `href` is the **internal** page name (English), not the public URL — the site converts it (`/shop` → `/boutique` in French).
- `labelKey` points to `nav.<key>` in the messages.
- To add "FAQ" to the header: add `{ href: '/faq', labelKey: 'faq' }`.

Header icons (wishlist ♡, cart 🛍) and the language switcher are built in.

---

## 11. Design: colours, fonts, shapes

### Colours — `apps/web/src/styles/tokens.css`

Two layers:

1. **Palette** (top) — raw colours: `--palette-rose-500: #b4566a;`
2. **Semantic** (below) — roles: `--color-primary: var(--palette-rose-500);`

Components only use the roles. To rebrand, **change the palette values** and you're done in most cases.

Main roles:

| Token                                                    | Used for                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------ |
| `--color-primary` (+ `-hover`, `-active`, `-soft`)       | Main buttons, links, active states, badges, light pink backgrounds |
| `--color-secondary` (+ `-soft`)                          | Sage green: secondary buttons, notes                               |
| `--color-accent`                                         | Gold dot in the logo                                               |
| `--color-bg`, `--color-surface`, `--color-surface-muted` | Page background, cards, light sections                             |
| `--color-text`, `--color-text-muted`                     | Text                                                               |
| `--color-border`                                         | Lines, card borders                                                |
| `--color-success/-warning/-danger/-info`                 | Messages and alerts                                                |
| `--color-whatsapp*`                                      | WhatsApp buttons (keep green)                                      |

**Example — sage green brand instead of pink:** change `--palette-rose-500/600/700/50` to green shades (e.g. `#5f7a5a`, `#4d6649`, `#3d5239`, `#eef3ec`). Check contrast: white text must stay readable on `--color-primary` (aim for a darkish colour).

**Also update** (they can't read CSS variables):

- `apps/web/src/app/api/og/route.tsx` → `colors` (share images on WhatsApp/Facebook)
- `apps/web/src/app/icon.svg` → hex colours of the favicon
- `apps/web/src/app/[locale]/layout.tsx` → `themeColor` (mobile browser bar)

### Fonts — `apps/web/src/styles/fonts.ts`

```ts
import { Cormorant_Garamond, Manrope } from 'next/font/google';
export const displayFont = Cormorant_Garamond({ … variable: '--font-display-family' });  // headings
export const bodyFont = Manrope({ … variable: '--font-body-family' });                    // text
```

Pick any Google Font, replace the import name and the function name, keep the `variable` lines. Good pairs: Playfair Display + Inter, DM Serif Display + DM Sans, Fraunces + Work Sans. For share images to match, change `family=Cormorant+Garamond` in `apps/web/src/app/api/og/route.tsx`.

### Shapes, spacing, shadows

Also in `tokens.css`: `--radius-*` (roundness — set to small values for a sharper look), `--space-*`, `--shadow-*`, `--container-*` (max widths), `--header-height`.

**Preview every component** at `/styleguide` after changing tokens.

---

## 12. Pages and URLs

| Page                | French URL                    | English URL                 | Folder in `apps/web/src/app/[locale]/`     |
| ------------------- | ----------------------------- | --------------------------- | ------------------------------------------ |
| Home                | `/`                           | `/en`                       | `page.tsx`                                 |
| Shop                | `/boutique`                   | `/en/shop`                  | `shop/`                                    |
| Product             | `/boutique/<slug>`            | `/en/shop/<slug>`           | `shop/[slug]/`                             |
| Occasions           | `/occasions`                  | `/en/occasions`             | `occasions/`                               |
| One occasion        | `/occasions/<slug>`           | `/en/occasions/<slug>`      | `occasions/[slug]/`                        |
| Cart                | `/panier`                     | `/en/cart`                  | `cart/`                                    |
| Wishlist            | `/favoris`                    | `/en/wishlist`              | `wishlist/`                                |
| Checkout            | `/commande`                   | `/en/checkout`              | `checkout/`                                |
| Confirmation        | `/commande/confirmation`      | `/en/checkout/confirmation` | `checkout/confirmation/`                   |
| About               | `/a-propos`                   | `/en/about`                 | `about/`                                   |
| Contact             | `/contact`                    | `/en/contact`               | `contact/`                                 |
| FAQ                 | `/faq`                        | `/en/faq`                   | `faq/`                                     |
| Delivery            | `/livraison`                  | `/en/delivery`              | `delivery/`                                |
| Styleguide (hidden) | `/styleguide`                 | `/en/styleguide`            | `styleguide/`                              |
| Sitemap / robots    | `/sitemap.xml`, `/robots.txt` |                             | `apps/web/src/app/sitemap.ts`, `robots.ts` |

Shop filters live in the URL, so you can share filtered links with clients or in Instagram bios, e.g. `/boutique?occasion=anniversaire&color=rouge`, `/boutique?category=plantes&sort=price-asc`.

### Change a public URL

File: **`apps/web/src/i18n/routing.ts`** → `pathnames`:

```ts
'/shop': { fr: '/boutique', en: '/shop' },
```

Change `fr: '/boutique'` to `'/fleurs'` and every link updates. The left side (`'/shop'`) is the folder name — don't change it. Avoid changing URLs after launch (Google has indexed them).

### Add a simple new page (e.g. "Événements")

1. Create `apps/web/src/app/[locale]/events/page.tsx` — copy `about/page.tsx` and simplify.
2. Add `'/events': { fr: '/evenements', en: '/events' }` to `pathnames` in `routing.ts`.
3. Add its texts in both message files (e.g. a new `events` section).
4. Optional: link it in `config/nav.ts` (+ a `nav.events` label).
5. Add `{ href: '/events', priority: 0.6 }` to `staticPages` in `apps/web/src/app/sitemap.ts`.

Building blocks you can use in pages: `PageHeader`, `Section`, `MediaText`, `FeatureList`, `CtaBanner`, `CollectionGrid`, `MapEmbed` (see them at `/styleguide` and in existing pages).

### Remove the styleguide (before delivering to a client)

Delete `apps/web/src/app/[locale]/styleguide/` and the `styleguide` section in both message files. (It's already hidden from Google.)

---

## 13. How the shop works for a customer

Useful to explain/demo to clients.

### Browsing

- **Home** → occasion tiles, favourites, categories.
- **Shop** → filters on the left (phone: "Filtres" button), sort at the top, 12 per page.
- **Product page** → photos, choose size, add extras (vase, chocolates…), quantity, live total. Two ways to buy:
  - **Ajouter au panier** → toast "Ajouté au panier" with "Voir le panier".
  - **Commander via WhatsApp** → opens WhatsApp with product, size, quantity, extras and price pre-written.
- **♡ heart** on any product → saved in **Favoris** (header heart shows the count).

### Cart

- Header bag → slide-out cart: change quantities, remove, see subtotal.
- Cart page: the delivery fee and total appear straight away, with how much is left for free delivery.
- Cart and favourites are saved **in the customer's browser** (they survive closing the tab, but not switching device or browser).

### Checkout (3 steps)

1. **Vos coordonnées** — name, phone (international OK), optional email.
2. **Livraison** — address (street, neighbourhood, landmark), courier notes, **day** (chips: Aujourd'hui, Demain…), **time slot**, recipient name + local phone (or "Je suis le destinataire"), **free card message**, anonymous option.
3. **Récapitulatif** — review with "Modifier" links, payment = cash on delivery, accept terms, **Commander · total**.

Rules applied automatically: cutoff and slots (§5), Moroccan number for the recipient, prices re-checked.

### Confirmation

Thank-you page with the **order number** (`WB-YYMMDD-XXXX`), delivery summary, items, total to pay in cash, and the green **"Envoyer sur WhatsApp"** button.

### Test it yourself

Add 2 products with extras → cart → checkout with fake data (recipient phone like `06 12 34 56 78`) → place order → tap the WhatsApp button and see the message that arrives on the shop's phone.

---

## 14. Orders: what the shop owner receives

**Important to explain to every client:** there is no backend yet, so the site **does not store orders on a server and does not send emails**.

The order reaches the shop when the customer taps **"Envoyer sur WhatsApp"** on the confirmation page. The shop receives a message like:

```
Bonjour, je viens de passer la commande WB-261030-V8R5 :
• 1 × Tulipes de Printemps (Deluxe)
• 1 × Jardin d'Été (Deluxe, + Vase en verre)

Livraison : vendredi 30 octobre, 09 h – 12 h
Adresse : 14 Rue de la Kasbah, 2e étage
Destinataire : Yasmine Alaoui (0612345678)
Client : Salma Benali (+33612345678)

Total à payer à la livraison : 945 MAD
```

The shop then calls/replies to confirm. Customers can also order directly via the WhatsApp buttons on product pages.

**Recommended for clients:** use **WhatsApp Business** on the shop's number (quick replies, labels "Nouvelle commande / Livrée", catalogue).

If a client needs real order storage, email notifications or a dashboard, see §20.

---

## 15. SEO (Google)

### Already automatic

- Every page has a title, description and keywords targeting "Fleuriste à {city}", "Livraison de fleurs {city}", etc. (`meta.keywords` in the messages).
- French ↔ English versions are linked for Google (hreflang).
- Share previews (WhatsApp, Facebook, X): product/occasion pages use their photo; other pages get a generated card with the page title.
- Structured data: the shop as a **Florist** (address, coordinates, hours, delivery areas), **Product** (prices, stock), **Breadcrumbs**, **FAQ**.
- `sitemap.xml` (all public pages in both languages) and `robots.txt` (cart/checkout/wishlist hidden).

### What you must do per client

1. **Set `NEXT_PUBLIC_SITE_URL`** to the real domain (in the host's environment settings). Otherwise Google sees `localhost` links.
2. Real **address, phone, coordinates, hours** in `site.config.ts`.
3. **Google Search Console**: add the domain → submit `https://domain.com/sitemap.xml`.
4. **Google Business Profile** for the shop (biggest impact for "fleuriste + ville"): same name, address and phone as the site, add the website link.
5. Good **product and occasion descriptions** (unique, mention the city naturally).
6. Real photos with descriptive `alt` texts.

### Edit SEO texts

- Default site title/description: `meta.defaultTitle`, `meta.defaultDescription`.
- Per page: `<page>.metaTitle` and `<page>.description` (e.g. `shop.metaTitle`, `deliveryPage.description`).
- Product page title: `product.metaTitle` ("{name} — Livraison de fleurs à {city}"); description = the product's `shortDescription`.
- Occasion pages: `occasions.landingMetaTitle` / `landingMetaDescription`.

### Test tools

- Google **Rich Results Test** → paste a product URL.
- Share a link in WhatsApp to yourself to see the preview.
- Preview the share image directly: `/api/og?title=Mon%20titre&locale=fr`.

---

## 16. Languages: removing or adding one

### French only (remove English)

The cleanest approach is to keep both languages (English helps tourists/expats). If a client really wants French only:

1. `apps/web/src/i18n/locales.ts` → `locales = ['fr'] as const` and remove `en` from `localeDirection`, `localeLabel`, `intlLocale`.
2. `apps/web/src/i18n/routing.ts` → turn `{ fr: '/boutique', en: '/shop' }` into `'/boutique'` style values (keep only French).
3. Run `npm run typecheck`: it lists every `en:` entry to delete in config and data files (and in `lib/seo/metadata.ts → ogLocale`, `api/og/route.tsx → taglines`).
4. Delete `apps/web/src/messages/en.json`.
5. Hide the language switcher: remove `<LanguageSwitcher …/>` from `components/layout/Header/Header.tsx` and `Footer/Footer.tsx`.

### Add a language (e.g. Arabic, RTL)

1. `locales.ts` → add `'ar'`, `localeDirection: ar: 'rtl'`, label `{ short: 'ع', long: 'العربية' }`, `intlLocale: ar: 'ar-MA'`.
2. Copy `fr.json` to `ar.json` and translate.
3. `routing.ts` → add `ar` URLs for each localized path.
4. `npm run typecheck` → add the `ar` entry everywhere it's listed.
5. Add `ar` in `lib/seo/metadata.ts → ogLocale` and `api/og/route.tsx → taglines`.
6. Consider an Arabic-friendly font in `fonts.ts`.

The layout already mirrors for right-to-left (logical CSS, flipping arrows and drawers).

---

## 17. Putting the site online

### Vercel (simplest, free tier available)

1. Push the client's project to GitHub (private repo).
2. vercel.com → **Add New → Project** → import the repo.
3. **Environment Variables** → add `NEXT_PUBLIC_SITE_URL` = `https://client-domain.com`.
4. **Deploy**.
5. **Settings → Domains** → add the client's domain and follow the DNS instructions (usually an `A` record or `CNAME` at their registrar).
6. Update `NEXT_PUBLIC_SITE_URL` if the domain changed, then **Redeploy**.

### Updating content after launch

Content is in code, so **every change = commit + push**; Vercel redeploys automatically in ~1 minute. For a client who changes products often, plan for the database/dashboard upgrade (§20).

### Other hosts

Any host running Node.js 20+ works (Netlify, Render, a VPS): `npm install && npm run build && npm start`, with `NEXT_PUBLIC_SITE_URL` set.

### Before every deployment

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm run build
```

If `build` passes locally, it will pass on Vercel.

---

## 18. Your workflow per client

1. **Keep a clean master copy** of the template (this repo). Never put client data in it.
2. **New client** → copy the template into a new folder and a new private repo (e.g. `client-fleurs-dupont`):
   ```bash
   git clone <template-repo-url> client-fleurs-dupont
   ```
   then point it to the client's own GitHub repo.
3. Follow the **checklist** (§3). Commit by step ("Configure shop identity", "Add products", "Brand colours") so you can roll back.
4. Show the client a **preview URL** (Vercel gives one per deployment) before connecting the domain.
5. **Template improvements** (bug fixes, new features) go into the master copy first; then copy the changed files into client projects as needed.

What to hand over to a client: the domain, the live site, their WhatsApp flow explained (§14), and (later) the client guide.

---

## 19. Reusing components in other projects

The components are written to be portable:

- **`components/ui/`** (buttons, inputs, modal, drawer, toast, stepper, accordion…) depend only on:
  `apps/web/src/styles/tokens.css`, `apps/web/src/styles/abstracts/`, the `clsx` and `sass` packages, a Sass load path in `apps/web/next.config.ts`, and `apps/web/src/lib/hooks/useDialog.ts` (modal/drawer).
  Copy those + the components you need into another Next.js/React project.
- **`components/sections/`** (Hero, FeatureList, MediaText, CtaBanner, CardRail, MapEmbed…) also need `components/layout/Container`.
- **`components/commerce/`** need `next-intl` (they read translations) and the cart/product types.

They receive all text as props (ui) or translations (commerce), and all colours from tokens — so they adapt to any brand by changing `tokens.css`. ESLint enforces that `ui/` never depends on shop logic.

---

## 20. Going further: database, payments, dashboard

The template was built so these can be added without rewriting pages.

| Upgrade                               | Where it plugs in                          | Notes                                                                                                                                |
| ------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Products in a database** (MongoDB…) | `apps/web/src/lib/data/*.ts`               | Re-implement `getProducts`, `getProductBySlug`, `getOccasions`… returning the same types (`lib/data/types.ts`). Pages don't change.  |
| **Store orders + email the shop**     | `apps/web/src/lib/orders/`                 | Write a repository whose `create()` POSTs to an API route that saves the order and sends an email; swap it in `lib/orders/index.ts`. |
| **Online payment** (Stripe, CMI)      | `apps/web/src/features/checkout/payments/` | Implement a `PaymentProvider`, register it in `payments/index.ts`, add its labels under `checkout.payment`.                          |
| **Admin dashboard**                   | New `app/admin/` area                      | Once products/orders are in a database: CRUD for products, list of orders with status.                                               |
| **Customer accounts**                 | Auth library (Auth.js, Clerk…)             | Optional; cash-on-delivery shops rarely need it.                                                                                     |

---

## 21. Troubleshooting

| Problem                                              | Cause → fix                                                                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev` says port in use                       | Another app uses it → `npm run dev -- -p 3001`                                                                              |
| "Another next dev server is already running"         | A previous `npm run dev` is still running for this project → use its URL, or close that terminal                            |
| Red error page after editing a `.json`               | Invalid JSON (missing comma/quote) → check the line in the error / VS Code red underline                                    |
| Text shows like `home.hero.title`                    | Key missing in that language's messages file → add it                                                                       |
| `npm run typecheck` error "Property 'en' is missing" | You added something with only `fr` → add the `en` value                                                                     |
| Typecheck error on an id (e.g. size)                 | Typo in an id (`'delux'`) → use the exact ids                                                                               |
| Image error "hostname is not configured"             | Image from a new website → add its host to `next.config.ts → images.remotePatterns`, or put the image in `apps/web/public/` |
| Image not showing from `apps/web/public/`            | Path must start with `/` and not include `public`: `'/images/products/x.jpg'`                                               |
| Product doesn't appear on home                       | Needs `featured: true` (and only the first 8 featured show)                                                                 |
| Product page 404                                     | Slug typo in the URL, or slug changed                                                                                       |
| Old prices in a cart after editing                   | Normal: checkout re-checks and corrects them automatically                                                                  |
| Want to reset your test cart                         | Browser DevTools → Application → Local storage → delete `wildbloom:cart:v2` / `wildbloom:wishlist:v1`                       |
| Today can't be selected at checkout                  | It's past the cutoff, or no slot fits the lead time, or the day is in `closedDays` (by design)                              |
| Wrong times at checkout                              | `timeZone` in `site.config.ts`                                                                                              |
| Share preview shows old image                        | WhatsApp/Facebook cache previews; use Facebook's Sharing Debugger to refresh                                                |
| Google shows `localhost` links                       | `NEXT_PUBLIC_SITE_URL` not set on the host → set it and redeploy                                                            |
| Map shows the wrong place                            | Coordinates in `site.config.ts`, or paste the Google embed URL in `mapEmbedUrl`                                             |
| Some demo images blank in dev                        | The dev image optimizer occasionally times out on Unsplash → refresh; doesn't happen with your own images                   |

---

## 22. Cheat sheet: "I want to… → edit this"

| I want to…                               | Edit                                                                        |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| Change shop name / logo text             | `config/site.config.ts` → `name`, `logo.text`                               |
| Use an image logo                        | Put file in `apps/web/public/`, set `logo.image`                            |
| Change favicon                           | `apps/web/src/app/icon.svg`                                                 |
| Change phone / email / WhatsApp          | `site.config.ts` → `contact`                                                |
| Change social links                      | `site.config.ts` → `social`                                                 |
| Change city / address / map              | `site.config.ts` → `location`                                               |
| Change opening hours                     | `site.config.ts` → `hours`                                                  |
| Change the delivery fee                  | `site.config.ts` → `delivery.fee`                                           |
| Change same-day cutoff                   | `site.config.ts` → `delivery.sameDayCutoff`                                 |
| Change time slots                        | `site.config.ts` → `delivery.timeSlots`                                     |
| Free delivery above an amount            | `site.config.ts` → `delivery.freeAbove`                                     |
| Close deliveries on Sunday               | `site.config.ts` → `delivery.closedDays: ['Su']`                            |
| Change currency                          | `config/money.ts` → `currencyCode` + `i18n/locales.ts` → `intlLocale`       |
| Add / edit / remove a product            | `data/products.ts`                                                          |
| Mark a product sold out                  | `data/products.ts` → `inStock: false`                                       |
| Feature a product on home                | `data/products.ts` → `featured: true`                                       |
| Add a category / occasion                | `data/categories.ts` / `data/occasions.ts`                                  |
| Add a filter colour / flower             | `data/taxonomy.ts`                                                          |
| Change extras (vase…) and prices         | `data/addOns.ts`                                                            |
| Rename sizes (Classique/Deluxe/Grand)    | messages → `product.sizes`                                                  |
| Change home photos                       | `data/home.ts`                                                              |
| Change home category tiles               | `data/home.ts` → `featuredCategoryIds`                                      |
| Change about photos                      | `data/pages.ts`                                                             |
| Change any text                          | `messages/fr.json` + `messages/en.json`                                     |
| Change the top announcement bar          | messages → `announcement.sameDay`                                           |
| Edit FAQ                                 | messages → `faq.groups` (+ `features/faq/getFaq.ts` to add questions)       |
| Change Google titles / descriptions      | messages → `meta`, `<page>.metaTitle`, `<page>.description`                 |
| Change menu links                        | `config/nav.ts`                                                             |
| Change a page URL                        | `i18n/routing.ts` → `pathnames`                                             |
| Change products per page / price filters | `config/shop.config.ts`                                                     |
| Change colours                           | `styles/tokens.css` (+ `api/og/route.tsx`, `icon.svg`, layout `themeColor`) |
| Change fonts                             | `styles/fonts.ts` (+ `api/og/route.tsx`)                                    |
| Set the live domain                      | `.env.local` / host env → `NEXT_PUBLIC_SITE_URL`                            |
| See all components                       | `/styleguide`                                                               |
| Remove the styleguide                    | delete `app/[locale]/styleguide/` + `styleguide` in messages                |
