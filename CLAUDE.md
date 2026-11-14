# CLAUDE.md — Wildbloom project memory

Read this first. Update it after every phase or important change, before reporting the work as done.

## 1. Project overview

Wildbloom is a bilingual (FR/EN) flower shop e-commerce template, sold to other shops; the demo shop is in Tangier, Morocco, and its components must be reusable in other projects. It is an npm workspaces monorepo; today it contains only the **frontend Next.js storefront with mock data** (`apps/web`). The backend phases have started: no API, database, auth or dashboard exist yet. Version 1.1.0 on `main`.

**GitHub:** https://github.com/zaydinani/wildbloom (private). Commit and push at the end of each phase.

## 2. Tech stack

| Area       | Choice (installed version)                                                                  |
| ---------- | ------------------------------------------------------------------------------------------- |
| Framework  | Next.js 16.4.3 (App Router, Turbopack), React 19.3.1, TypeScript 5.9.3 (strict)             |
| i18n       | next-intl 4.14.9                                                                            |
| Styling    | SCSS Modules (sass 1.107.1) + CSS custom properties, clsx 2.1.1. No Tailwind, no UI library |
| Validation | zod 4.6.7                                                                                   |
| Fonts      | Cormorant Garamond + Manrope via `next/font/google` (OFL)                                   |
| Tests      | Vitest 5.1.0, Playwright 1.64.1 (Chromium), @axe-core/playwright 4.14.0                     |
| Tooling    | ESLint 9.39.5 (architecture rules), Prettier 3.9.10                                         |
| Runtime    | Node >= 20.9 (developed on Node 24)                                                         |

## 3. Project structure

```
package.json         Workspace root (workspaces: apps/*, packages/*); scripts run across workspaces
tsconfig.base.json   Shared compiler options; each package extends it
scripts/dev.mjs      Runs every workspace's `dev` script together (no extra dependency)
.prettierrc          Prettier config for the whole repo
docs/, README.md, CREDITS.md, CHANGELOG.md, CLAUDE.md
packages/shared/     @wildbloom/shared: zod schemas + types for both apps (locale, money, catalog, cart, delivery, order). Ships TS source; web lists it in transpilePackages
apps/web/            The storefront. Paths below are inside it:
  package.json       @wildbloom/web
  next.config.ts, eslint.config.mjs, playwright.config.ts, vitest.config.mts, .env.example
src/
  app/[locale]/        Routes (thin pages). /styleguide is hidden + noindex. error.tsx, shop/loading.tsx
  app/api/             /api/products (wishlist + price re-check), /api/og (share images)
  app/global-error.tsx, sitemap.ts, robots.ts, icon.svg
  config/              site.config.ts (shop, location, delivery), shop.config.ts, nav.ts, money.ts (currency), types.ts
  data/                Mock content (products, categories, occasions, add-ons, taxonomy, page images)
  lib/data/            ONLY access to data: getProducts()… + catalogue.ts (validates mock data with the shared schemas at load) + schemas.ts (storefront-only: shopMoneySchema, page content)
  lib/money/           Money arithmetic (refuses to mix currencies)
  lib/cart/            Cart types, totals, getDeliveryFee() (pure)
  lib/delivery/        Same-day cutoff, delivery days, time slots (pure)
  lib/orders/          Order types + OrderRepository (sessionStorage implementation)
  lib/seo/             buildMetadata, productTitle, JSON-LD builders, URL helpers
  lib/format/          Money, time, opening-hours formatting
  components/ui/       Primitives (Button, Input, Drawer, Modal, Toast…) — never import features
  components/layout/   Header (+ HeaderNavLink, HeaderMobileMenu, HeaderIconLink), Footer, Section, PageHeader…
  components/commerce/ ProductCard, PriceTag, CartDrawer… — state passed via props/slots
  components/sections/ Hero, FeatureList, CtaBanner, MediaText…
  features/            Stateful logic: cart, wishlist, checkout (checkoutLogic.ts, useCheckout.ts, payments/), delivery, products (shop filters), contact, faq, shell
  i18n/                Locales, routing (localized pathnames), navigation
  messages/            fr.json, en.json (all UI text, typed keys)
  styles/              tokens.css (design tokens), globals.css, fonts.ts, abstracts/ (SCSS functions, mixins, variables)
  proxy.ts             next-intl middleware
tests/unit/            Vitest: money, cart, schedule, checkout, data
tests/e2e/             Playwright: purchase journeys + axe accessibility
tests/visual/          Playwright screenshot comparison (baselines local, not committed)
(planned) apps/api/   Express API — Phase 3
```

## 4. Decisions log

Undated lines were decided before this file existed (on or before 2026-11-13).

- Next.js App Router + TypeScript; no UI libraries (no Tailwind, no shadcn).
- Demo shop in Tangier, Morocco; components reusable in other projects.
- next-intl: French default without URL prefix, English under `/en`, localized slugs; `localeDetection: false`.
- Styling: SCSS Modules with `abstracts` (functions/mixins), tokens as CSS custom properties, camelCase class names (component + part + state), logical properties.
- Keep current colours, fonts and design. Never change the design without asking.
- Data access only through typed async functions in `src/lib/data`; mock data validated with zod at load (bad data stops the build).
- Money: integer minor units + currency code (`{ amount, currency: 'MAD' }`), formatted with Intl; currency set in `src/config/money.ts`.
- Cart (`wildbloom:cart:v2`) and wishlist (`wildbloom:wishlist:v1`) in localStorage, validated on read.
- Checkout: cash on delivery only, behind a `PaymentProvider` interface; implementation is `cashOnDelivery` (id `'cod'`). Name `payOnSite` was proposed and declined.
- Orders: `OrderRepository` interface; current implementation stores the last order in sessionStorage (no server).
- Server components by default; `"use client"` only on interactive leaves.
- Visual regression suite (Playwright screenshots) used to prove refactors keep the design.
- 2026-11-07: Contrast colours darkened slightly to reach WCAG AA (approved): ink-500 #786c66, rose-500 #ac5266, sage-500 #6b7b60, amber-600 #9e601a, green-600 #3f7954.
- 2026-11-07: Invisible 44px tap areas via `touch-target` mixin; hover styles only for pointer devices (`on-hover`).
- 2026-11-07: Product titles use the longest form that fits 60 characters; FR home title "Wildbloom — Fleuriste à {city}, fleurs livrées le jour même".
- 2026-11-07: Organization JSON-LD added next to Florist and WebSite.
- 2026-11-07: Only client-used translation namespaces are sent to the browser (`serverOnlyNamespaces` in layout).
- 2026-11-07: CREDITS flags Unsplash demo photos and social icons as needing attention before resale.
- 2026-11-13: Delivery: no zones. One fee for the whole city: `delivery.city`, `delivery.fee` = 30 MAD, `delivery.freeAbove` = 500 MAD (free when subtotal >= 500). City always from config.
- 2026-11-13: Florist JSON-LD `areaServed` = the city only.
- 2026-11-13: Tests, builds, e2e and Lighthouse only at big milestones or when asked.
- 2026-11-14: Code hosted in a private GitHub repo (`zaydinani/wildbloom`); default branch renamed `master` → `main`, full history kept.
- 2026-11-13: SCSS abstracts import each other with explicit relative paths (`@use './variables'`), because the dev server failed to resolve bare names.
- 2026-11-14: Monorepo with npm workspaces (`apps/*`, `packages/*`); storefront moved to `apps/web` as `@wildbloom/web`, code unchanged. Planned packages: `apps/api` (`@wildbloom/api`), `packages/shared` (`@wildbloom/shared`).
- 2026-11-14: `@wildbloom/shared` holds the contracts both apps need: locales/Localized, Money (any ISO currency; the storefront narrows it to its own with `shopMoneySchema`), catalog types + schemas, CartLine + schema, delivery settings/time slots, checkout schemas (`customerSchema`, `deliveryDetailsSchema(localPhonePattern)`, `orderInputSchema` with no prices), order types. Web modules (`config/types`, `lib/data/types`, `lib/cart/types`, `lib/orders/types`, `i18n/locales`) re-export them so components keep their imports.
- 2026-11-14: Shared package ships TypeScript source (no build step); Next compiles it via `transpilePackages`.
- 2026-11-14: ESLint for non-Next packages reuses `eslint-config-next/typescript` (typescript-eslint's recommended rules) rather than adding typescript-eslint as a dependency.
- 2026-11-14: Root `npm run dev` uses `scripts/dev.mjs` (plain Node) instead of a dependency like concurrently.
- 2026-11-14: `tsconfig.base.json` at the root; ESLint config stays per package (web keeps the Next.js config and boundary rules); one root Prettier config.
- Planned: Express + TypeScript API in `apps/api`, PostgreSQL in Docker, Prisma ORM.
- Planned: orders created server-side in one transaction; server recalculates prices, checks cutoff, stores price snapshots.
- Planned: auth with email + password (bcrypt), JWT in httpOnly cookie, roles OWNER and STAFF.
- Planned: dashboard in `apps/web` under `/admin`, FR and EN. Page order: orders, products, overview, categories/occasions/add-ons, delivery + store settings, customers, users.
- Planned: storefront `DATA_SOURCE=mock|api` switch.
- Planned: deployment — web on Vercel, API on Render or Railway, Postgres on Neon or Supabase, API on a subdomain.

## 5. Rules and conventions

- **Design**: don't change colours, fonts, spacing, layout, images, icons, animations or copy without asking.
- **Dependencies**: ask before adding any dependency.
- **Components**: one folder per component (`Name/Name.tsx`, `Name.module.scss`, `index.ts`); props typed as `type NameProps`; variants/sizes via lookup tables; `clsx` for classes; JSDoc on components; comments explain why.
- **Boundaries (ESLint-enforced)**: `ui` never imports features/commerce/layout/app/data; `commerce` and `sections` never import features; only `lib/data` reads `src/data`; nothing imports from `app`.
- **SCSS**: start modules with `@use 'abstracts' as *;`; use `color()`, `space()`, `radius()`, `shadow()`, `z()`, `token()`, `rem()`, `mq()`/`mq-down()`, `on-hover`, `reduced-motion`, `text()`, `touch-target`; no raw hex/px/z-index in modules (add a token instead); no `!important`, no ID selectors, nesting max 3, split files over ~250 lines; logical properties only.
- **Class names**: camelCase component + part + state, e.g. `productCardPriceRow`, `wishlistButtonIsActive`.
- **i18n**: no hard-coded copy; every key in both `fr.json` and `en.json`; natural French, not literal translation; keep routes/slugs; city and shop data always from config.
- **Data layer**: components only use `src/lib/data` functions, never `src/data` files.
- **Money**: never use floats or plain numbers for prices; use `lib/money` helpers and `formatMoney`.
- **Testing**: run tests, builds, e2e or Lighthouse only at big milestones or when asked. During normal work, at most `npm run typecheck` when types or shared code change. Report results as a short summary.
- **Git**: commit only when asked; branch first when on `main`. Commit and push to GitHub (`origin`) at the end of each phase.

## 6. Features (working today)

- Catalogue: shop with filters (occasion, category, flower, colour, price, stock), sort and pagination in the URL; product pages with sizes Classic/Deluxe/Grand, add-ons and live total; occasion pages.
- Cart (drawer + page) and wishlist with "move to cart", saved in localStorage; toasts.
- Checkout, 3 steps (customer, delivery, review) with zod validation: address, recipient, gift message, anonymous card, delivery date picker, time slots, same-day cutoff (shop time zone); prices re-checked before ordering; cash on delivery; confirmation page.
- Delivery: one city-wide fee (30 MAD, free from 500 MAD), "Livraison partout à Tanger" section with three highlights on home and delivery pages.
- WhatsApp: floating button, "Order via WhatsApp" on products, order recap from the confirmation page.
- Pages: home, shop, product, occasions, cart, wishlist, checkout, confirmation, about, contact (form → WhatsApp, map), FAQ, delivery, 404, error pages, hidden styleguide.
- SEO: metadata, canonical, hreflang, Open Graph/Twitter, generated OG images; JSON-LD Florist, Organization, WebSite, Product, BreadcrumbList, FAQPage; sitemap and robots.
- Accessibility: WCAG AA contrast, skip link, landmarks, focus management in dialogs, 44px tap areas, reduced motion; axe reports 0 issues (last full run before the delivery change).

## 7. Roadmap

- ✅ Storefront refactor (SCSS, structure, data/logic, a11y, SEO, tests, packaging) — v1.0.0
- ✅ City-wide delivery model — v1.1.0
- ✅ Monorepo (npm workspaces; storefront in apps/web)
- ✅ Shared package (@wildbloom/shared: zod schemas + types)
- ⏳ Express foundation (apps/api)
- ⏳ Database (PostgreSQL in Docker + Prisma)
- ⏳ Auth (email + password, bcrypt, JWT httpOnly cookie, OWNER/STAFF)
- ⏳ Public API + checkout (server-side prices, cutoff check, transactional orders, price snapshots)
- ⏳ Connect storefront (`DATA_SOURCE=mock|api`)
- ⏳ Dashboard foundation (`/admin`, FR/EN)
- ⏳ Dashboard pages (orders, products, overview, categories/occasions/add-ons, delivery + store settings, customers, users)
- ⏳ Images (upload/storage)
- ⏳ Tests (API + dashboard)
- ✅ Private GitHub repo
- ⏳ Docs + deployment (Vercel, Render/Railway, Neon/Supabase, API subdomain)

## 8. How to run

Run everything from the repository root.

```bash
npm install
cp apps/web/.env.example apps/web/.env.local
npm run dev            # every workspace with a dev script (web: http://localhost:3000, FR at /, EN at /en)
npm run dev:web        # storefront only
npm run dev:api        # API only (once apps/api exists)
npm run build && npm start
npm run lint           # all workspaces
npm run typecheck      # all workspaces
npm test               # unit tests in all workspaces (Vitest)
npm run test:e2e       # builds, then Playwright journeys + axe (run `npx playwright install chromium` once)
npm run test:visual    # needs a build and a local baseline (npm run test:visual:baseline)
```

- Env vars: `apps/web/.env.local` → `NEXT_PUBLIC_SITE_URL` (public URL, no trailing slash; required in production).
- Docker: none yet (planned with the database phase).

## 9. Known issues / TODO

- SCSS abstracts fix (relative `@use` paths, commit `fd07cec`): only the home page was checked in dev; the root cause of the dev-only resolution error is unknown.
- Full test suite not run since the delivery change and the SCSS fix; visual baselines still show the old zone design (recapture when testing).
- Lighthouse mobile performance 72–88 (a11y/best practices/SEO 100); remaining cost is JS start-up, fonts and photos.
- Replace the 31 Unsplash demo photos before selling (licence restricts resale). Add a licence file for buyers. Social icons are trademarks.
- Open question: remove `robots.txt` `Disallow` for private pages and rely on `noindex`?
- Open question: remove the shop `loading.tsx` until there is a real database (no-JS visitors may see skeletons)?
- Hidden `/styleguide` scrolls sideways on phones.
- Form placeholders and breadcrumb separators use `ink-300` (2.31:1 contrast); not flagged by axe.
- Only Chromium is tested; no CI.
- Repo uses `core.autocrlf=true`: working files may show as modified only because of line endings.

## 10. Last session summary

2026-11-14: Phase 2 (shared package) done. `packages/shared` created as `@wildbloom/shared`; the storefront now takes its locale, money, catalog, cart, delivery and order types and schemas from it, with no visual or behaviour change. `orderInputSchema` is defined for the API but not used by the storefront yet.

Next step: Phase 3 — Express foundation in `apps/api` (config with zod, routes/controllers/services/middleware, helmet, CORS, cookies, rate limits, error shape, `GET /api/health`, vitest + supertest).
