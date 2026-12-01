# CLAUDE.md — Wildbloom project memory

Read this first. Update it after every phase or important change, before reporting the work as done.

## 1. Project overview

Wildbloom is a bilingual (FR/EN) flower shop e-commerce template, sold to other shops; the demo shop is in Tangier, Morocco, and its components must be reusable in other projects. It is an npm workspaces monorepo; it contains the **Next.js storefront** (`apps/web`), the **Express API** (`apps/api`: PostgreSQL in Docker + Prisma, admin auth, public catalogue/settings/delivery API, checkout `POST /api/orders`) and **`@wildbloom/shared`** (contracts and pure logic both apps use). The storefront runs on mock files (`DATA_SOURCE=mock`, default: the demo needs no backend) or on the API (`DATA_SOURCE=api`). The admin dashboard lives in apps/web under `/admin` (FR at `/admin`, EN at `/en/admin`): every section works: overview, orders, products (with image uploads), categories, occasions, add-ons, customers, and for owners delivery, shop settings and users. Version 1.1.0 on `main`.

**GitHub:** https://github.com/zaydinani/wildbloom (private). Commit and push at the end of each phase.

## 2. Tech stack

| Area       | Choice (installed version)                                                                  |
| ---------- | ------------------------------------------------------------------------------------------- |
| Framework  | Next.js 16.4.6 (App Router, Turbopack), React 19.3.1, TypeScript 5.9.3 (strict)             |
| i18n       | next-intl 4.14.9                                                                            |
| Styling    | SCSS Modules (sass 1.107.1) + CSS custom properties, clsx 2.1.1. No Tailwind, no UI library |
| Validation | zod 4.6.7                                                                                   |
| Fonts      | Cormorant Garamond + Manrope via `next/font/google` (OFL)                                   |
| Tests      | Vitest 5.1.0, Playwright 1.64.1 (Chromium), @axe-core/playwright 4.14.0                     |
| Database   | PostgreSQL 17 (Docker Compose), Prisma ORM 7.10.1 + @prisma/adapter-pg                      |
| Auth       | bcryptjs 3.0.3, jsonwebtoken 9.0.3 (+ @types/jsonwebtoken), httpOnly cookie                 |
| Email      | nodemailer 10.6.2 (ships its own types), behind a `MailProvider`                            |
| Tooling    | ESLint 9.39.5 (architecture rules), Prettier 3.9.10                                         |
| Runtime    | Node >= 20.9 (developed on Node 24)                                                         |

## 3. Project structure

```
package.json         Workspace root (workspaces: apps/*, packages/*); scripts run across workspaces
tsconfig.base.json   Shared compiler options; each package extends it
scripts/dev.mjs      Runs every workspace's `dev` script together (no extra dependency)
docker-compose.yml   Local PostgreSQL 17 (named volume, healthcheck, port from root .env, bound to 127.0.0.1)
.env.example         Root env for Docker Compose (POSTGRES_USER/PASSWORD/DB/PORT)
.prettierrc          Prettier config for the whole repo
docs/, README.md, CREDITS.md, CHANGELOG.md, CLAUDE.md
packages/shared/     @wildbloom/shared: zod schemas + types for both apps (locale, money, catalog, cart, delivery, order, auth, api query schemas, adminProducts = product input/list schemas + slugify, adminCatalog = categories/occasions/add-ons input, adminSettings = delivery rules/time slots/shop details input, adminPeople = customers list + users create/update/reset, adminStats = overview numbers, schedule = delivery cutoff/slot rules, store = public settings, security = isWeakSecret, money arithmetic, pricing = line/subtotal/fee/total, adminOrders = order statuses + allowed transitions + admin list query/types). Ships TS source; web lists it in transpilePackages
apps/web/            The storefront. Paths below are inside it:
  package.json       @wildbloom/web
  next.config.ts, eslint.config.mjs, playwright.config.ts, vitest.config.mts, .env.example
src/
  app/[locale]/layout.tsx  Root: <html>, fonts, translations, SiteConfigProvider, toasts (no shop chrome)
  app/[locale]/(shop)/ Storefront routes (thin pages) + layout with header, footer, cart, wishlist, JSON-LD. Route group: URLs unchanged. /styleguide is hidden + noindex. error.tsx, not-found.tsx, shop/loading.tsx
  app/[locale]/admin/  Dashboard: layout (noindex, admin translations), login/, (dashboard)/ (signed-in shell + one page per section), error.tsx
  app/api/             /api/products (wishlist + mock-mode price re-check), /api/og (share images), /api/revalidate (tag revalidation, secret)
  app/global-error.tsx, sitemap.ts, robots.ts, icon.svg
  config/              adminNav.ts (dashboard sections, icon, lowest role), site.config.ts (shop defaults; API-owned fields are overridden in api mode), dataSource.ts (DATA_SOURCE, API URLs), shop.config.ts, nav.ts, money.ts (currency), types.ts
  data/                Mock content (products, categories, occasions, add-ons, taxonomy, page images)
  lib/data/            ONLY access to data: getProducts()… (mock or API per DATA_SOURCE) + api.ts (cached, tagged fetches) + settings.ts (getSiteConfig) + catalogue.ts (validates mock data with the shared schemas at load) + schemas.ts (storefront-only: shopMoneySchema, page content)
  lib/money/           Re-exports the shared money arithmetic (refuses to mix currencies)
  lib/cart/            Cart types; re-exports the shared pricing, getDeliveryFee()/amountToFreeDelivery() default to siteConfig
  lib/delivery/        Re-exports the shared schedule rules + date formatting
  lib/orders/          Order types, OrderRepository (sessionStorage: mock orders + last order for the confirmation page), apiOrders.ts (submitOrder → POST /api/orders, OrderFailedError)
  lib/admin-api/       Dashboard ↔ API: client.ts (browser, credentials include, 401 → callback, upload(path, file) as multipart), server.ts (forwards the session cookie, getAdminUser cached per render), session.ts (requireAdmin), errors.ts (AdminApiError)
  lib/siteConfig/      SiteConfigProvider + useSiteConfig() / useDataSource() for client components
  lib/seo/             buildMetadata, productTitle, JSON-LD builders, URL helpers
  lib/format/          Money, time, opening-hours formatting
  components/ui/       Primitives (Button, Input, Drawer, Modal, Toast…) — never import features
  components/layout/   Header (+ HeaderNavLink, HeaderMobileMenu, HeaderIconLink), Footer, Section, PageHeader…
  components/commerce/ ProductCard, PriceTag, CartDrawer… — state passed via props/slots
  components/sections/ Hero, FeatureList, CtaBanner, MediaText…
  components/admin/    Dashboard building blocks, presentational (ESLint: no features/app/data imports): AdminLayout, Sidebar, Topbar, AdminPageHeader, DataTable (link-based sorting, empty/loading states, columns hidden on small screens), StatusBadge, SearchInput, ConfirmDialog, Tabs (keyboard tabs, panels stay mounted, error flag), FormField (fieldset + legend/hint/error for control groups), ImageUploader (drop/pick, preview, reorder by drag or buttons, remove, alt per locale; upload function passed in; maxImages), StatCard (label, value, hint, highlight); pagination reuses ui/Pagination
  features/admin/      Dashboard logic: components/ (AdminShell, LoginForm, LogoutButton, AdminForbidden = owner-only page refused to STAFF, SaveSwitch = list switch saved at once), login.ts (pure rules), useAdminClient, useAdminForm (values + saved copy, live errors after a first save, API refusal, busy, unsaved guard), formErrors.ts (zod → message keys, API codes → keys), adminForm.module.scss (shared form layout); orders/ (orderQuery.ts URL ↔ filters, OrdersFilters, OrderStatusActions, OrderNotesForm, PrintButton, orderActions.ts error keys); products/ (productQuery.ts URL ↔ filters, productFormValues.ts form state ↔ API input + field errors, productErrors.ts, productOptions.ts taxonomy/add-ons/currency for the form, ProductsFilters, ProductToggle, ProductForm); catalog/ (catalogForm.ts, TaxonomyForm, AddOnForm, CatalogPages = list/edit pages of categories, occasions, add-ons); settings/ (settingsForm.ts, DeliveryRulesForm, TimeSlotsEditor, StoreSettingsForm); customers/ (customerQuery.ts, CustomersSearch); users/UsersManager; moneyInput.ts (typed MAD ↔ minor units); useUnsavedChanges (beforeunload + confirm on in-app links)
  features/            Stateful logic: cart, wishlist, checkout (checkoutLogic.ts, useCheckout.ts, payments/), delivery, products (shop filters), contact, faq, shell
  i18n/                Locales, routing (localized pathnames), navigation
  messages/            fr.json, en.json (all UI text, typed keys)
  styles/              tokens.css (design tokens), globals.css, fonts.ts, abstracts/ (SCSS functions, mixins, variables)
  proxy.ts             next-intl middleware
tests/unit/            Vitest: money, cart, schedule, checkout, data
tests/e2e/             Playwright: purchase journeys + axe accessibility (mock mode, no backend)
tests/admin-e2e/       Playwright dashboard tests (playwright.admin.config.ts): own API on :4100 (recreates <db>_e2e before starting), own api-mode build on :3101 with revalidation, owner + staff accounts
tests/visual/          Playwright screenshot comparison (baselines local, not committed)
apps/api/            @wildbloom/api (Express 5 + TypeScript, port 4000). Inside it:
  src/config/env.ts  Env vars validated with zod at startup (fails fast)
  src/app.ts         createApp(env): helmet, CORS (WEB_ORIGIN, credentials), 100kb JSON, cookies, rate limit, /api routes, 404, error handler
  src/server.ts      Listens; graceful shutdown on SIGTERM/SIGINT
  src/routes/        Route definitions only (index.ts mounts each feature under /api)
  src/controllers/   Read request, call service, send response
  src/services/      Business logic; the only layer that imports prisma (database, auth, catalogue = products/taxonomy/add-ons mapped to shared types, settings = public settings + delivery availability, order = checkout, adminOrder = dashboard orders, adminProduct = dashboard products, adminCatalog = categories/occasions/add-ons, adminSettings = delivery rules/slots/shop details, adminPeople = customers + users, adminStats = overview, revalidation = calls the storefront's /api/revalidate, imageCleanup = deletes uploaded files nothing references any more, notification = new-order log line + emails after the order is saved)
  src/middleware/    errorHandler, notFound, validate(schemas) + validated(), rateLimit (general + strict, STRICT_RATE_LIMIT), requestLogger, auth (requireAuth, requireRole, currentUser), cache (cacheFor), upload (multer in memory, one image, size limit)
  src/lib/           logger (pino), HttpError, prisma.ts (PrismaClient singleton with the PrismaPg adapter), password.ts (bcrypt hash/verify), session.ts (JWT cookie set/clear/read), localized.ts (translation rows → { fr, en }), orderNumber.ts, fingerprint.ts (SHA-256 of a request body), zonedTime.ts (shop-day start as a UTC instant), imageType.ts (JPEG/PNG/WebP from magic bytes), storage/ (StorageProvider: local only; save/owns/remove, names checked so no path traversal), mail/ (MailProvider: console, smtp via nodemailer; orderEmails.ts builds the shop and customer emails, HTML-escaped), slug.ts (pickSlug: typed slug must be free, else made from the name with -2…), serializable.ts (SERIALIZABLE transaction retried on P2034)
  src/generated/     Prisma client output (git-ignored; `prisma generate` runs on npm install)
  prisma.config.ts   Prisma 7 config: loads .env, schema path, migrations path, seed command, datasource URL
  prisma/schema.prisma, prisma/migrations/  Database schema + SQL migrations
  prisma/seed.ts     Idempotent seed: imports the storefront catalogue/settings (web "@/" alias via prisma/tsconfig.json) + OWNER account
  tests/             Unit: vitest + supertest, Prisma mocked (no Docker)
  scripts/resetDatabase.ts  Drops/creates/migrates/seeds a throwaway database (name must end in _test or _e2e)
  tests/integration/ Real API + real Postgres: globalSetup recreates `<db>_test` with scripts/resetDatabase.ts; parity tests compare with the storefront's mock data
  vitest.integration.config.ts
  .env.example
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
- 2026-11-14: API on Express 5.3 (async errors reach the error handler without wrappers), helmet 8, cors, cookie-parser, express-rate-limit 8, pino 10, dotenv 18, zod 4; dev with `tsx watch`, tests with vitest + supertest. @types/express, @types/cors, @types/cookie-parser, @types/supertest added (approved).
- 2026-11-14: API error shape `{ error: { code, message, details? } }`; zod errors → 400 `VALIDATION_ERROR` with `details` = field path → messages; body parse → 400 `INVALID_JSON`, too large → 413 `PAYLOAD_TOO_LARGE`, unknown route → 404 `NOT_FOUND`, otherwise 500 `INTERNAL_ERROR` (message hidden in production).
- 2026-11-14: Layers: routes → controllers → services; validated input is read with `validated<typeof schemas>(response)` because Express 5 makes `request.query` read-only.
- 2026-11-14: The API port comes from `API_PORT` (default 4000); `PORT` is honoured only in production, because locally it belongs to the storefront when both run from one terminal.
- 2026-11-14: Rate limits: general 300 requests / 15 min on `/api`; `strictLimiter` 10 / 15 min ready for login and checkout. `TRUST_PROXY` env for hosting behind a proxy.
- 2026-11-14: No API production build yet (it runs TypeScript through tsx, and the shared package ships TS source); decide build/bundling in the deployment phase.
- 2026-11-14: Root `npm run dev` uses `scripts/dev.mjs` (plain Node) instead of a dependency like concurrently.
- 2026-11-14: `tsconfig.base.json` at the root; ESLint config stays per package (web keeps the Next.js config and boundary rules); one root Prettier config.
- 2026-11-14: Prisma 7.10.1 (open-source ORM only): `prisma-client` generator with output `apps/api/src/generated/prisma` (git-ignored, generated on install); connection URL in `prisma.config.ts` (uses `process.env.DATABASE_URL ?? ''` so generate works without a database); PrismaPg adapter with a 5 s connection timeout. Prisma 7 no longer runs generate or seed after migrate, so the scripts chain them.
- 2026-11-14: Schema: every customer-facing text in a *Translation table (one row per locale, unique per parent+locale), including variant labels and image alts, for one consistent pattern the dashboard can edit; slugs unique per locale. Money = Int minor units + Char(3) currency on every priced table. createdAt/updatedAt on all tables, join tables included.
- 2026-11-14: Catalogue rows keep the storefront ids (`p-001`, `bouquets`…) as primary keys so the seed upserts and storefront URLs/carts stay stable; new rows get cuid. Flower types and colours have their own tables (they drive shop filters).
- 2026-11-14: TimeSlot = key + startTime/endTime (HH:mm); label derived from the times, so no translation. StoreSettings is a single row (id 1); city and opening hours as Json.
- 2026-11-14: Orders keep snapshots (product name, variant label, unit price, add-on name/price, time slot) and OrderItem/OrderItemAddOn product/add-on links become null if the product is deleted; Customer.phone unique (identifies returning customers); OrderStatusHistory.changedBy nullable.
- 2026-11-14: Seed owner password is set only on creation (re-runs never reset it); link tables are replaced per product so removed links disappear.
- 2026-11-14: `/api/health` returns `database: connected|unreachable`, and 503 `degraded` when the database is down; API unit tests mock the Prisma client (no Docker needed for `npm test`).
- 2026-11-14: Public API returns the exact `@wildbloom/shared` shapes the storefront renders (`Product`, `ProductList`, `ProductDetail`, `Category`, `Occasion`, `AddOn`, `FlowerType`, `Color`, `PublicSettings`, `DeliveryAvailability`): texts come in every language (`{ fr, en }`), and the `locale` param only picks which language's slugs are returned (slugs are unique per locale). Taxonomy filters take ids (as in shop URLs). Lists are wrapped as `{ items }`.
- 2026-11-14: Endpoints: `GET /api/products` (locale, category, occasion, flowerTypes, colors as comma lists matching any, minPrice/maxPrice in minor units against the lowest price, featured, inStock, ids, sort featured|newest|price-asc|price-desc, limit 1–100 default 100, offset), `GET /api/products/:slug?locale=` (+ add-ons, categories, occasions, `slugs` in every language), `GET /api/categories|occasions|add-ons|flower-types|colors`, `GET /api/settings`, `GET /api/delivery/slots?date=`. Flower types and colours added (the shop filters need them); the `ids` filter will serve cart/wishlist checks.
- 2026-11-14: `Product.active` (migration `product_active`): inactive products are hidden from every public route; inactive add-ons are dropped from lists and products; inactive time slots are left out. Out-of-stock products stay listed (sold-out badge) unless `inStock=1`.
- 2026-11-14: Sorting matches the storefront: featured = featured first then newest; ties keep `sortOrder` (the storefront's stable sort). Link ids (categories, occasions…) come in the linked table's display order; the storefront only tests membership.
- 2026-11-14: Delivery scheduling (`shopClock`, `getDeliveryDays`, `getSlotsFor`, `isValidDelivery`, new `getDeliveryOptions`, `isoDateSchema`) moved to `@wildbloom/shared/schedule`; web `lib/delivery/schedule.ts` re-exports it and keeps the date formatting. `OpeningHours`, `ProductSort`, `ProductList` moved to shared and re-exported by web.
- 2026-11-14: Cache headers on public GETs: `public, max-age=60, stale-while-revalidate=300` (catalogue), 300 s (settings), 30 s (delivery slots, as they change with the clock; checkout re-checks).
- 2026-11-14: Integration tests run against a separate `<DATABASE_URL db>_test` database recreated every run (guard refuses any name not ending in `_test`); `npm test` stays Docker-free.
- 2026-11-14: Checkout `POST /api/orders`. Body = shared `orderInputSchema(localPhonePattern)` (locale, customer, delivery, lines of productId/size/addOnIds/quantity, max 50 lines, optional `expectedTotal`); unknown fields such as prices are dropped. The body is validated in the service because the phone rule is a shop setting (`StoreSettings.localPhonePattern`, also in `PublicSettings`). Returns `{ order }` in the shared `Order` shape (201, or 200 + `Idempotent-Replayed: true` on replay).
- 2026-11-14: Order checks, in order: idempotent replay → delivery (`CUTOFF_PASSED`, `DATE_UNAVAILABLE`, `SLOT_UNAVAILABLE`, all 409) → products (`PRODUCT_UNAVAILABLE` 409 for missing/inactive/out of stock; `VARIANT_UNAVAILABLE`, `ADD_ON_UNAVAILABLE` 422, with `details`) → prices from the database with the shared `priceOrder` → `PRICE_CHANGED` (409, `details.total`) when `expectedTotal` differs. Codes listed in shared `orderErrorCodes` for translation. A duplicated add-on id is charged once.
- 2026-11-14: Money arithmetic and pricing (`lineUnitTotal`, `lineTotal`, `cartSubtotal`, `getDeliveryFee`, `amountToFreeDelivery`, `orderTotal`, `priceOrder`) and `cartLineKey` moved to `@wildbloom/shared`; web re-exports them (fee functions default to siteConfig).
- 2026-11-14: One transaction: customer upserted by phone (name/email updated), order with snapshots (product name, image URL, variant label, unit price, line total, add-on names/prices, time slot), items, first `OrderStatusHistory` (null → PENDING). Order number `WB-YYMMDD-XXXX` (shop date + 4 chars without 0/O/1/I), retried up to 5 times on a duplicate. Snapshot names are in the order's language (the response repeats them for both locales).
- 2026-11-14: Idempotency: optional `Idempotency-Key` header (16–100 chars), stored unique on `Order` with a SHA-256 of the body (minus `expectedTotal`); same key + same body → the earlier order, same key + different body → 422 `IDEMPOTENCY_KEY_REUSED`; two simultaneous requests are resolved by the unique constraint. Prisma 7 + pg adapter reports duplicates by constraint name (`Order_<field>_key`) in `error.meta`.
- 2026-11-14: `orderLimiter` (10 / 15 min per IP) is its own counter, separate from login's `strictLimiter`. `notifyNewOrder()` logs `order.created` with number, total, date, slot, item count and locale only (no contact details or address); it never throws.
- 2026-11-14: `prisma migrate dev` refuses to run non-interactively when it shows a warning; then generate the SQL with `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` into a new migration folder, review it, and apply with `prisma migrate deploy` (done for `order_idempotency`).
- 2026-11-14: Auth: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`. JWT (HS256 pinned, only `sub` = user id) in cookie `wb_session`: httpOnly, `sameSite: lax`, `path: /`, `secure` in production, max-age = `JWT_EXPIRES_IN` (default 7d). `JWT_SECRET` must be 32+ chars; the `.env.example` placeholder is refused in production.
- 2026-11-14: Login answers wrong email, wrong password and disabled account with the same 401 `INVALID_CREDENTIALS`, and compares against a dummy hash for unknown emails so timing doesn't reveal accounts. `strictLimiter` (10 / 15 min per IP) on login and change-password. Errors: 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 400 `INVALID_CURRENT_PASSWORD`.
- 2026-11-14: `User.passwordChangedAt` (migration `user_password_changed_at`): sessions issued before it are rejected, so changing the password signs out other devices; the current one gets a new cookie. `requireAuth` reloads the user on every request (must exist and be active). `requireRole(role)`: OWNER passes every role check.
- 2026-11-14: Password rules (shared `changePasswordSchema`): 12+ characters, at most 72 bytes (bcrypt's limit, refused instead of truncated), must differ from the current one. Emails are trimmed and lower-cased. bcrypt cost 12 in `lib/password.ts`, used by the seed too.
- Dashboard in `apps/web` under `/admin`, FR and EN. Page order of the build: orders, products, overview, categories/occasions/add-ons, delivery + store settings, customers, users.
- 2026-11-15: Admin routes are not localized (same path in both languages: `/admin`, `/en/admin`); listed in `routing.pathnames`. `StaticPathname` type = routes without params (sidebar links).
- 2026-11-15: The storefront chrome moved from `[locale]/layout.tsx` into a `(shop)` route group layout so `/admin` has its own shell; one root layout, so no full reloads between them. The admin namespace is excluded from the shop's client messages and given to the dashboard by a nested `NextIntlClientProvider` (nested providers replace messages, so it passes `admin`, `common`, `languageSwitcher`). Next 16 types layout `params` as `{ locale: string }` (pages may narrow to `Locale`).
- 2026-11-15: How auth works between web and API: the browser logs in directly against the API (`POST /api/auth/login`, `credentials: 'include'`); the API sets the httpOnly `wb_session` cookie (name in shared `SESSION_COOKIE`). Cookies ignore ports, so on localhost the browser also sends it to the storefront; in production set the API's `COOKIE_DOMAIN=.your-shop.com` (API on a subdomain) so the storefront's server receives it too. Server components read it with `cookies()` and forward it as a `Cookie` header to the API (`lib/admin-api/server.ts`, `cache: 'no-store'`); the web never decodes the JWT, the API checks it on every call. Client components call the API with `credentials: 'include'` (`createAdminClient`); a 401 sends them to the login page.
- 2026-11-15: Route protection follows the Next 16 auth guide (layouts don't re-run on client navigation): every dashboard page calls `requireAdmin(locale)` (React-cached `getAdminUser()` → `GET /api/auth/me`), which redirects signed-out users to `/admin/login`; the dashboard layout calls it too to show the user. No proxy-based check. The login page redirects signed-in users to `/admin`. OWNER-only sections (delivery, settings, users) are hidden from STAFF in the sidebar and refused by the page itself ("Accès réservé"). Shared `hasRole(user, role)` (OWNER passes every check) is used by the API middleware and the dashboard.
- 2026-11-15: Admin pages: `robots: noindex, nofollow` metadata, `/admin` disallowed in robots.txt (both locales), not in the sitemap. The dashboard needs `NEXT_PUBLIC_API_URL` whatever `DATA_SOURCE` is (it only talks to the API).
- 2026-11-15: Five admin icons added to the icon set (grid, tag, users, settings, signOut; signOut mirrors in RTL); storefront icons unchanged. New token `--admin-sidebar-width`. Note: the `on-hover` mixin only wraps a media query — put `&:hover` inside it.
- 2026-11-15: Seed: optional STAFF account from `SEED_STAFF_EMAIL`/`SEED_STAFF_PASSWORD` (both or neither); like the owner, its password is set only on creation.
- 2026-11-15: Dashboard e2e (`npm run test:e2e:admin`) uses a separate Playwright config: webServer API (`tsx src/server.ts`, port 4100, readiness by port because /api/health is 503 until the database exists) and a storefront build (port 3101, `NEXT_PUBLIC_API_URL` of the e2e API); globalSetup recreates `<db>_e2e` then waits for health. One worker (shared database and login rate limit). The storefront e2e suite stays Docker-free.
- 2026-11-14: `DATA_SOURCE=mock|api` in apps/web (server-only env, default `mock`); `NEXT_PUBLIC_API_URL` (browser + server), optional `API_URL` (server-to-server). Client code gets the mode and API URL from `SiteConfigProvider`, not from env.
- 2026-11-14: `lib/data` functions keep their signatures and call the API in api mode: products through the API filters (parity proven by the integration tests), related products / price range / slugs from the full product list (paged), taxonomy and add-ons from their endpoints. Page content (home/about images) stays in files (not in the database). `getProductBySlug(slug, locale)` now takes the locale. New `manual` sort (the shop's own order) for featured/related lists in both sources.
- 2026-11-14: Caching: `fetch(…, { cache: 'force-cache', next: { tags, revalidate: 3600 } })`, tags `products` (products, add-ons), `categories` (categories, occasions, flower types, colours), `settings`. `POST /api/revalidate` (Bearer `REVALIDATE_SECRET`, body `{ tags }` validated with shared `revalidateRequestSchema`, constant-time secret check, 404 when no secret) calls `revalidateTag(tag, { expire: 0 })` (Next 16 two-argument form; webhook-style immediate expiry).
- 2026-11-14: Settings: server code uses `await getSiteConfig()` (React `cache`), client code `useSiteConfig()`. In api mode delivery rules/fee, city, address, contact/WhatsApp, hours, time zone, local phone rule and currency come from `GET /api/settings`; brand name, logo, URL, map position and social links stay in site.config (part of the build). Settings fall back to site.config if the API is unreachable. Helpers now take settings explicitly: `whatsappUrl(phone, message?)`, `deliveryPriceValues(locale, delivery)`, JSON-LD builders `(…, siteConfig)`, checkout logic `(…, config)`; `getDeliveryFee`/`amountToFreeDelivery` have no default pricing any more. Server components that read settings are async (Footer, ContactDetails, DeliveryHighlights, DeliverySlotList, ProductDetail).
- 2026-11-14: Checkout in api mode: same 3 steps; before ordering the cart is re-checked directly against the API with `cache: 'no-store'` (the storefront cache could be stale), then `submitOrder` posts choices only + `expectedTotal`, with an `Idempotency-Key` (crypto.randomUUID) kept until the API answers (reused after a network error, renewed after a refusal). Refusals map to `checkout.orderErrors.<CODE>` (FR/EN): cart problems re-check and update the cart, date/slot problems send the customer back to the delivery step. The confirmation page shows the server's order (remembered in sessionStorage). Mock mode is unchanged.
- 2026-11-14: Cart reconciliation in api mode when the cart drawer opens or the cart page loads (`useCartReconciliation`): unavailable items removed, prices updated, existing toast with the checkout notice texts.
- 2026-11-14: API down: pages that need the catalogue show the existing error view (error.tsx); settings fall back to site.config; the layout's price range (JSON-LD only), the 404 suggestions and generateStaticParams tolerate failures (pages then render on first visit); checkout shows the existing "couldn't be sent" alert and keeps the cart.
- 2026-11-15: Admin API lives under `/api/admin` (`routes/admin.routes.ts`): `requireAuth` for everything, `Cache-Control: no-store`; owner-only routes will add `requireRole('OWNER')`.
- 2026-11-15: Orders (STAFF + OWNER): `GET /api/admin/orders` (status, from/to = order date in the shop's calendar via `startOfDayInZone`, deliveryDate, today = shop today, q = order number / customer or recipient name / phone digits (3+), sort createdAt|deliveryDate|total|number + dir, page/pageSize ≤ 100; empty params = unset), `GET /api/admin/orders/:id`, `PATCH /:id/status` ({ status, note? }), `PATCH /:id/notes` ({ notes }, empty clears). Errors: 404 `ORDER_NOT_FOUND`, 409 `INVALID_STATUS_TRANSITION` (details from/to/allowed), 409 `ORDER_CHANGED`.
- 2026-11-15: Status rules in shared `nextStatuses`/`canChangeStatus`: PENDING → CONFIRMED → PREPARING → OUT_FOR_DELIVERY → DELIVERED, CANCELLED from any status before DELIVERED; DELIVERED and CANCELLED are final. The dashboard shows exactly those buttons; the API enforces them. A change is written with `updateMany where { id, status: current }` in a transaction with its history row (changedBy = the user, optional note), so two simultaneous changes can't both apply.
- 2026-11-15: Orders UI: list filters/sort/page live in the URL (`orderQuery.ts`, defaults left out, a filter change resets to page 1), search on Enter; detail shows items with snapshots, totals, delivery, customer, status actions (cancel asks via ConfirmDialog), timeline (the checkout's first entry shown as "placed on the website"), internal notes. WhatsApp buttons use `internationalPhone(phone, location.callingCode)` (new `site.config` field, 212) and messages in the order's language. Printing shows only a delivery slip (no prices, no navigation; `@media print` in the page, AdminLayout and Topbar).
- 2026-11-15: New `danger` Button variant (+ `--color-danger-hover`, `--color-on-danger`, `--palette-red-700`) for destructive confirmations; existing variants unchanged.
- 2026-11-17: Uploads: `POST /api/admin/uploads` (STAFF + OWNER), multer 2.5 + @types/multer (approved) with memory storage, one file in field `file`, no other fields, `UPLOAD_MAX_MB` (default 5, 1–20). The type comes from the file's first bytes (JPEG/PNG/WebP), never from its name or the browser's type: anything else → 415 `UNSUPPORTED_FILE_TYPE`; too big → 413 `FILE_TOO_LARGE` (`details.maxMb`); no file → 400 `FILE_REQUIRED`; other multer errors → 400 `INVALID_UPLOAD`. Answer `{ url }` (201).
- 2026-11-17 (revised 2026-12-01): Storage behind `StorageProvider { save, owns, remove }` with a single `local` implementation: `<uuid>.<ext>` (flag `wx`) in `UPLOADS_DIR` or `apps/api/uploads` (git-ignored), served by the API at `/uploads` (immutable, 1 year, `dotfiles: deny`, `Cross-Origin-Resource-Policy: cross-origin`), URLs built from `API_PUBLIC_URL`. No external storage services (Cloudinary removed in Phase 13 at the owner's request).
- 2026-11-17: next.config `images.remotePatterns` add the API's host at `/uploads/**` (from `NEXT_PUBLIC_API_URL`); `dangerouslyAllowLocalIP` only when that host is localhost (Next 16 refuses local IPs otherwise). Dashboard previews use `unoptimized`.
- 2026-11-17: Admin products API (STAFF + OWNER): `GET /api/admin/products` (q = id or name in either language, category, status active|archived, stock in|out, sort sortOrder|price|updatedAt|createdAt + dir, page/pageSize ≤ 100), `GET/PUT /:id` (full `productInputSchema`), `POST /` (201), `PATCH /:id` quick update (`inStock`, `featured`, `active`, at least one), `DELETE /:id` (204). Errors: 404 `PRODUCT_NOT_FOUND`, 409 `SLUG_TAKEN` (details locale/slug), 422 `UNKNOWN_REFERENCE` (details field/ids), 409 `PRODUCT_HAS_ORDERS`. Validation messages in the shared schemas are translation keys (`admin.products.fieldErrors.*`).
- 2026-11-17: Product input = FR/EN texts (name, slug, short description, description, optional SEO title ≤ 70 / description ≤ 170, empty stored as null), 1–3 variants with unique sizes (labels from shared `variantSizeLabels`, optional details per locale), 1–12 images in order with alt per locale, add-on/category/occasion/flower/colour ids, tags, inStock, featured, active, sortOrder. Saved in one transaction (translations upserted, removed sizes deleted, images and links replaced); `basePrice` = lowest variant price, currency from store settings.
- 2026-11-17: Slugs: an empty slug becomes `slugify(name)` (shared; accents removed, max 80) with `-2`, `-3`… until free in that language; a typed slug already used by another product → 409. The form fills the slug from the name only for new products until the slug is edited; existing slugs never change on their own (URLs).
- 2026-11-17: Delete vs archive: a product with order items can't be deleted (409); archiving = `active: false` (hidden from every public route, orders keep their snapshots, restorable). Never-ordered products are deleted with their translations, variants, images and links. The form shows Delete only when `hasOrders` is false.
- 2026-11-17: Every product write (create, update, quick update, delete) calls `revalidateStorefront(['products'])`: `POST WEB_REVALIDATE_URL` (default `<WEB_ORIGIN>/api/revalidate`) with Bearer `REVALIDATE_SECRET` (same value as the storefront's; nothing is sent when unset), awaited with a 5 s timeout, failures only logged.
- 2026-11-17: Dashboard products: list (thumbnail, name + archived badge, price range, stock and featured switches saved at once with rollback on error, order, updated; search, category, visibility, stock filters and sort in the URL; pagination). Form: FR/EN tabs (flagged when they hold errors), sizes with prices typed in MAD ("450" or "450,50", `moneyInput.ts`) and details, ImageUploader, checkbox groups for categories/occasions/flowers/colours/add-ons, badges (bestseller/new/seasonal), stock/featured/order, sticky save bar, "view in shop" (new tab, active products), archive/restore, delete with ConfirmDialog. Checked with the shared schema before sending; after a first attempt, errors follow the values live. Unsaved changes: `beforeunload` + `confirm()` on in-app links. Options come from the API's public endpoints (inactive add-ons can't be picked).
- 2026-11-17: Dashboard e2e now builds the storefront in api mode against the e2e API (with `REVALIDATE_SECRET`), and the API recreates `<db>_e2e` in its own webServer command before starting (webServers start before globalSetup), so products created in the dashboard are checked in the shop.
- 2026-11-17: Overview `GET /api/admin/stats` (STAFF + OWNER): orders created today (shop calendar), revenue today / this week (from Monday) / this month = sum of order totals (delivery included) without CANCELLED, PENDING count, today's deliveries per slot (every active slot, plus any other slot an order still uses), top 5 products of the last 30 days by quantity (names from the product, or the snapshot if deleted), 5 latest orders. `getStats(now)` takes the clock for tests.
- 2026-11-17: Categories and occasions (STAFF + OWNER): `GET/POST /api/admin/{categories|occasions}`, `GET/PUT/DELETE /:id`; FR/EN name, slug (auto + unique per language, shared `pickSlug`), description, image alt; image URL; sortOrder. Add-ons: `GET/POST /api/admin/add-ons`, `GET/PUT/PATCH (active)/DELETE /:id`; FR/EN name, description, image alt; price (minor units, > 0); active; sortOrder. One still linked to products → 409 `IN_USE` (`details.productCount`); the delete is a single `deleteMany where { id, products: none }` because product links cascade. 404 codes `CATEGORY_NOT_FOUND`, `OCCASION_NOT_FOUND`, `ADD_ON_NOT_FOUND`. Writes revalidate `categories` + `products` (taxonomy) or `products` (add-ons).
- 2026-11-17: Delivery (OWNER): `GET/PUT /api/admin/delivery` (fee, freeAbove or null, sameDayCutoff, maxDaysAhead 0–365, leadTimeMinutes 0–1440, closedDays ≤ 6), slots `POST /delivery/slots`, `PUT/DELETE /delivery/slots/:id`, `PUT /delivery/slots/order` (every id once, else 422 `SLOT_ORDER_MISMATCH`). Slot key lowercase-dashed, unique (409 `SLOT_KEY_TAKEN`), end after start; the last active slot can't be switched off or deleted (409 `LAST_ACTIVE_SLOT`, checkout needs one). Past orders keep their slot copy. Shop details (OWNER): `GET/PUT /api/admin/settings` (shop name, city FR/EN, street, postal code, phone, WhatsApp digits only, email, opening hours with closes after opens). Writes revalidate `settings`. Currency, time zone and the local phone rule stay seed/database-only.
- 2026-11-17: Customers (STAFF + OWNER, read only): `GET /api/admin/customers` (q = name/email/phone digits 3+, sort name|createdAt|orderCount|lastOrderAt, NULLS LAST, paging) with order count, total spent without cancelled, last order; raw SQL (Prisma can't sort by a relation's MAX) with whitelisted ORDER BY. `GET /:id` adds every order. Users (OWNER): `GET/POST /api/admin/users`, `PATCH /:id` (name, role, active), `POST /:id/reset-password`. You can't change your own role or access (409 `CANNOT_CHANGE_SELF`); the last active OWNER can't be demoted or switched off (409 `LAST_OWNER`; only reachable when two owners act at once, so the change runs SERIALIZABLE with retry); taken email 409 `EMAIL_TAKEN`. Switching off or resetting a password sets `passwordChangedAt`, so open sessions end.
- 2026-11-17: Dashboard pages: Overview (StatCards, deliveries by slot, best sellers, latest orders); categories/occasions/add-ons lists + new/edit pages (FR/EN tabs, one photo with alt per language through ImageUploader, delete with ConfirmDialog and the "used by N products" explanation, add-on switch in the list); Delivery (rules form + slots editor with reorder); Settings (shop details + opening-hours rows); Customers (search, sort, pages; detail with totals, WhatsApp, orders); Users (table with role / access / password actions behind confirmations, create form). Owner pages render `AdminForbidden` for STAFF. Money typed in MAD, stored as integers. Shared form messages under `admin.form` (field errors, API codes, uploader).
- 2026-12-01: Product slugs per language: shared `Product.slugs?: Localized` (the API sends it on lists and detail; mock products get `slugs` equal to `slug` at load, so both sources keep one shape). Links use `productSlug`/`productHref(product, locale)` (lib/product.ts): product cards, JSON-LD, sitemap (per-language href via `LocalizedHref` + `hrefFor`), canonical and hreflang (`buildMetadata` accepts one href per locale), `generateStaticParams` per locale (`getAllProductSlugs(locale)`). The API finds a product by the other language's slug too, and the product page `permanentRedirect`s (308) to this language's slug, which also fixes the language switcher, shared links and saved carts. Found by hand: a dashboard-made product with different FR/EN names gave 404 in English.
- 2026-11-28: `GENERAL_RATE_LIMIT` env (default 300) sets the limit on all /api requests per IP per 15 minutes; the dashboard e2e API uses 5000. Serialization conflicts are detected by `isSerializationConflict` (P2034 or the pg adapter's 40001).
- 2026-11-17: `STRICT_RATE_LIMIT` env (default 10) sets the login / password-change / order limit per IP per 15 minutes; the dashboard e2e API uses 100 because the suite signs in more than 10 times.
- 2026-11-17: The "coming soon" placeholder (`AdminSection`, `admin.comingSoon`) was removed: every section has its page.
- 2026-12-01 (Phase 13, hardening): Cloudinary provider, its env vars and next.config host removed; `UPLOAD_DIR` renamed `UPLOADS_DIR`. Uploaded files are deleted (`releaseImages`, after the change is saved) when a product drops or deletes a photo and when a category, occasion or add-on replaces or deletes its photo, but only if no product image, category, occasion, add-on or order snapshot (`OrderItem.imageUrl`) still uses the URL; only this server's own `<uuid>.<ext>` files are ever removed. Indexes `ProductImage(url)` and `OrderItem(imageUrl)` (migration `image_url_indexes`) keep that lookup cheap.
- 2026-12-01: Order emails: `MailProvider` (`console` default: logs the email, only to/subject in production; `smtp`: nodemailer 10, `SMTP_HOST/PORT/SECURE/USER/PASSWORD`, `MAIL_FROM`, 10–20 s timeouts). After the order transaction, `notifyNewOrder` logs `order.created` and sends, not awaited by checkout and never rejecting: one email to the shop (`StoreSettings.orderEmail`, migration `store_order_email`, or the contact email when empty; shop's main language = `defaultLocale`; items, totals, delivery date/slot, recipient, address, gift message, customer, link `WEB_ORIGIN[/en]/admin/orders/<id>`) and, if the customer gave an email, a confirmation in the order's language. Every visitor-typed value is HTML-escaped. The order email is a new field in dashboard Settings (`admin.settings.orderEmail`); the API accepts `null` or `''` as unset.
- 2026-12-01: Production startup checks (API): `JWT_SECRET` and `REVALIDATE_SECRET` must not be weak (`isWeakSecret`: an .env.example placeholder or fewer than 12 distinct characters), `REVALIDATE_SECRET` is required, `WEB_ORIGIN` and `API_PUBLIC_URL` must be https (and `API_PUBLIC_URL` set). Everywhere: `JWT_EXPIRES_IN` at most 30d, `MAIL_DRIVER=smtp` needs `SMTP_HOST` + `MAIL_FROM`, `SMTP_USER`/`SMTP_PASSWORD` together. Storefront: in production a set `REVALIDATE_SECRET` must be 16+ and not weak. Seed: refuses the example owner password in production. Ids are capped at 100 characters (`idSchema`).
- 2026-12-01: Storefront security headers on every route (next.config `headers()`): `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, geolocation, payment off), HSTS when `NEXT_PUBLIC_SITE_URL` is https; `poweredByHeader: false`. No CSP yet (would need nonces for Next's inline scripts).
- 2026-12-01: Images: `formats: ['image/avif', 'image/webp']`, `minimumCacheTTL` 31 days (uploads never change). Dependencies: Next 16.4.6 and eslint-config-next 16.4.6 (high advisories fixed), `npm audit fix` (cross-spawn critical, typescript-eslint/minimatch moderate). Remaining: 3 high in the Prisma CLI chain (`prisma` → `@prisma/config` → `effect` 3.20.0 ReDoS), development tooling only; npm's only fix is a downgrade to Prisma 6 (breaking), and an `overrides` attempt left `effect` uninstalled, so it is accepted until Prisma ships a fixed `effect`.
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
- Checkout, 3 steps (customer, delivery, review) with zod validation: address, recipient, gift message, anonymous card, delivery date picker, time slots, same-day cutoff (shop time zone); prices re-checked before ordering; cash on delivery; confirmation page. In api mode orders are placed with `POST /api/orders` (idempotency key, translated refusal messages).
- Data source switch: `DATA_SOURCE=mock` (files) or `api` (Wildbloom API with tagged Next.js caching, `POST /api/revalidate`, settings from the API, cart reconciliation, friendly API-down states).
- Delivery: one city-wide fee (30 MAD, free from 500 MAD), "Livraison partout à Tanger" section with three highlights on home and delivery pages.
- WhatsApp: floating button, "Order via WhatsApp" on products, order recap from the confirmation page.
- Pages: home, shop, product, occasions, cart, wishlist, checkout, confirmation, about, contact (form → WhatsApp, map), FAQ, delivery, 404, error pages, hidden styleguide.
- SEO: metadata, canonical, hreflang, Open Graph/Twitter, generated OG images; JSON-LD Florist, Organization, WebSite, Product, BreadcrumbList, FAQPage; sitemap and robots.
- API: `/api/health` (with database check); admin products CRUD + image uploads (local disk, files deleted when no longer used) with storefront revalidation; admin stats, categories/occasions/add-ons, delivery rules and slots, shop settings, customers, users; admin auth endpoints (login/logout/me/change-password) with OWNER/STAFF roles; public catalogue (products with filters/sort/pagination, product by slug, categories, occasions, add-ons, flower types, colours), public settings and delivery slots by date; checkout `POST /api/orders` (server-side prices, delivery checks, one transaction with snapshots, idempotency key, rate limit, translatable error codes, new-order log). The storefront uses it when `DATA_SOURCE=api`.
- Dashboard (`/admin`, `/en/admin`): login with translated errors, protected pages, sign-out, sidebar (drawer on phones), topbar (user, role, language, sign-out), OWNER-only sections hidden from STAFF and refused by URL, noindex. Orders: list with search, status/date filters, "today's deliveries", sorting, pagination; detail with items, totals, delivery, customer, status buttons + history, internal notes, WhatsApp to customer and recipient, printable delivery slip. Products: list with thumbnails, price ranges, stock/featured switches, search, filters, sorting, pagination; create/edit with FR/EN tabs, sizes and MAD prices, photo upload (drag & drop, reorder, alt per language), categories/occasions/flowers/colours/add-ons, badges, SEO fields, automatic slugs, "view in shop", archive/restore, delete when never ordered, unsaved-changes warning, translated errors; the shop updates after each save. Overview with today's numbers, revenue for the day/week/month, deliveries by slot, best sellers, latest orders. Categories, occasions and add-ons (FR/EN, photo, order; add-on price and visibility; deletion refused while products use them, with the reason). Delivery (owner): fee, free threshold, same-day cutoff, preparation time, booking window, closed days, time slots (add, edit, hide, delete, reorder). Shop settings (owner): name, city, address, phone, WhatsApp, email, opening hours. Customers: search, sort, order count and spend, detail with order history. Users (owner): add STAFF/OWNER, change role, switch off/on, set a new password; can't lock yourself out or leave the shop without an owner. Settings also hold the address new-order emails go to.
- Order emails: the shop gets every new order by email (items, total, delivery date/slot, recipient, dashboard link) in its main language; customers who gave an email get a confirmation in their language. `MAIL_DRIVER=console` (default) logs them, `smtp` sends them.
- Accessibility: WCAG AA contrast, skip link, landmarks, focus management in dialogs, 44px tap areas, reduced motion; axe reports 0 issues (last full run before the delivery change).

## 7. Roadmap

- ✅ Storefront refactor (SCSS, structure, data/logic, a11y, SEO, tests, packaging) — v1.0.0
- ✅ City-wide delivery model — v1.1.0
- ✅ Monorepo (npm workspaces; storefront in apps/web)
- ✅ Shared package (@wildbloom/shared: zod schemas + types)
- ✅ Express foundation (apps/api)
- ✅ Database (PostgreSQL in Docker + Prisma)
- ✅ Auth (email + password, bcrypt, JWT httpOnly cookie, OWNER/STAFF)
- ✅ Public API (catalogue, settings, delivery slots)
- ✅ Checkout endpoint (server-side prices, cutoff check, transactional orders, price snapshots, idempotency)
- ✅ Connect storefront (`DATA_SOURCE=mock|api`)
- ✅ Dashboard foundation (`/admin`, FR/EN)
- ✅ Dashboard pages (orders, products, overview, categories/occasions/add-ons, delivery + store settings, customers, users)
- ✅ Images (upload/storage on the API's disk, cleanup of unused files)
- ✅ Tests (API + dashboard): full suite run at the end of Phase 12
- ✅ Private GitHub repo
- ✅ Hardening (Phase 13): storage cleanup, security review + fixes, performance pass, order emails
- ⏳ Docs + deployment (Vercel, Render/Railway, Neon/Supabase, API subdomain)

## 8. How to run

Run everything from the repository root.

```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
npm run setup          # install + start Postgres + migrate + seed (Docker Desktop must be running)
npm run dev            # web (http://localhost:3000, FR at /, EN at /en) + api (http://localhost:4000/api/health)
npm run dev:web        # storefront only
npm run dev:api        # API only
# Storefront data source: apps/web/.env.local → DATA_SOURCE=mock (default, no backend) or DATA_SOURCE=api
# (then run Postgres + API, e.g. `npm run db:up` and `npm run dev`; restart the web server after changing it)
npm run db:up          # start Postgres (waits until healthy); db:down stops it (data kept in the volume)
npm run db:migrate     # prisma migrate dev + generate (creates a migration when the schema changed)
npm run db:seed        # idempotent seed from the storefront mock data + owner account
npm run db:reset       # drop, re-migrate, re-seed (asks for confirmation)
npm run db:studio      # Prisma Studio (http://localhost:5555)
npm run build && npm start
npm run lint           # all workspaces
npm run typecheck      # all workspaces
npm test               # unit tests in all workspaces (Vitest; API uses supertest; no Docker needed)
npm run test:integration  # API against a fresh <db>_test database (needs Postgres: npm run db:up)
npm run test:e2e       # builds, then Playwright journeys + axe (run `npx playwright install chromium` once)
npm run test:e2e:admin # dashboard e2e: own API (:4100) + build (:3101) + fresh <db>_e2e (needs Postgres: npm run db:up)
npm run test:visual    # needs a build and a local baseline (npm run test:visual:baseline)
```

- Env vars: `apps/web/.env.local` → `NEXT_PUBLIC_SITE_URL` (public URL, no trailing slash; required in production), `DATA_SOURCE` (`mock`|`api`), `NEXT_PUBLIC_API_URL` (needed in api mode; the API's `WEB_ORIGIN` must be this site's origin for checkout CORS), optional `API_URL`, `REVALIDATE_SECRET` (enables `POST /api/revalidate`). `apps/api/.env` → `NODE_ENV`, `API_PORT` (4000; in production the host's `PORT` is used if unset), `WEB_ORIGIN` (CORS origin), `LOG_LEVEL`, `TRUST_PROXY`, `GENERAL_RATE_LIMIT` (default 300), `STRICT_RATE_LIMIT` (default 10), `DATABASE_URL`, `JWT_SECRET` (32+ random chars), `JWT_EXPIRES_IN` (e.g. `7d`), `COOKIE_DOMAIN` (optional, production with the API on a subdomain), `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, optional `SEED_STAFF_EMAIL`/`SEED_STAFF_PASSWORD` (seed only), `API_PUBLIC_URL` (public https address of the API, used in uploaded image URLs; required in production), `UPLOADS_DIR` (default apps/api/uploads; a persistent volume on hosts that wipe the disk), `UPLOAD_MAX_MB`, `REVALIDATE_SECRET` (same as the storefront's; required in production) and `WEB_REVALIDATE_URL` (default `<WEB_ORIGIN>/api/revalidate`), `MAIL_DRIVER` (`console`|`smtp`), `MAIL_FROM`, `SMTP_HOST`, `SMTP_PORT` (587), `SMTP_SECURE` (`true` only for 465), `SMTP_USER`/`SMTP_PASSWORD`; root `.env` → `POSTGRES_USER/PASSWORD/DB/PORT` for Docker Compose (keep it in step with `DATABASE_URL`); all documented in `apps/api/.env.example` and validated at startup.
- Mock vs api mode: mock needs nothing else. Api mode needs Postgres + the API running (also at build time: `next build` fetches the catalogue; if the API is down then, product/occasion pages render on first visit instead). Dev mode never caches, so test caching/revalidation with `npm run build && npm start`.
- Revalidation: `curl -X POST http://localhost:3000/api/revalidate -H "Authorization: Bearer $REVALIDATE_SECRET" -H "Content-Type: application/json" -d '{"tags":["products","categories","settings"]}'`.
- Dashboard: open http://localhost:3000/admin (API must run: `npm run dev`). Sign in with `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` from apps/api/.env (or the STAFF account if set and seeded).
- Docker: `docker-compose.yml` at the root runs Postgres 17 only; `docker compose down -v` deletes the data volume.

## 9. Known issues / TODO

- SCSS abstracts fix (relative `@use` paths, commit `fd07cec`): only the home page was checked in dev; the root cause of the dev-only resolution error is unknown.
- API: no production build step yet. Rate limits count per IP in memory (reset on restart, not shared between instances). Deployment: in api mode the storefront's server calls the API from one IP, so all its fetches share the 300 / 15 min general limit; exempt or raise it for the storefront (e.g. a secret header) before going live.
- Public API: link tables have no position column, so a product's category/occasion/flower/colour ids come back in the linked table's order, not the authoring order (no visible effect today). Related products and the price-range bounds have no endpoint yet (needed in the storefront-connection phase).
- Orders: the dev database holds one live-check order (`WB-261114-VRTC`, customer "Live Check"); `npm run db:reset` clears it. A product whose currency differs from the shop's makes checkout fail with a 500 (money refuses to mix currencies). Notifications are only a log line.
- Uploads: a file uploaded in a form that is then never saved stays on disk (no clean-up job for orphans; files dropped or replaced by a save are deleted). Uploads live on the API's disk: on Render/Railway mount a persistent disk/volume and point `UPLOADS_DIR` at it, or they are lost on each deploy. Several API instances would need a shared disk.
- The `next build` security-advisory stop (Next 16.4.3) is gone since Next 16.4.6. `npm audit`: 3 high left in the Prisma CLI's `effect` (dev tooling, accepted, see decisions).
- Email: SMTP sending was tested with a mocked provider only; no real SMTP server was used. `MAIL_DRIVER=console` in production sends nothing (only to/subject are logged).
- Auth: no "forgot password" email flow (an owner sets a new password from Users). Production cookie setup (`COOKIE_DOMAIN`, HTTPS for `secure`) is untested until deployment. The dashboard e2e API raises `STRICT_RATE_LIMIT` to 100 (the suite signs in about 15 times).
- Database credentials live twice locally (root `.env` for Docker, `DATABASE_URL` in `apps/api/.env`); change both together.
- Api mode: home/about page images stay in mock files; SEO title/description columns are not used (the storefront builds them); Nothing calls `POST /api/revalidate` yet (the dashboard will). In api mode a failed revalidation with the API down shows the error view until the API is back (pages are not served stale after an `{ expire: 0 }` revalidation).
- Dev server occasionally logs "Unexpected end of JSON input" while pages still load (seen before the monorepo too; cause unknown).
- Visual baselines (local, not committed): styleguide shots recaptured on 2026-11-15 (new admin icons in the icon grid; diff checked); the rest recaptured on 2026-11-14 after checking that every difference from the old ones came from the approved delivery change; anyone else must capture their own with npm run test:visual:baseline. The storefront e2e and visual suites build from `apps/web/.env.local` and expect mock data: with `DATA_SOURCE=api` there they fail by the dozen, so run them as `DATA_SOURCE=mock npm run test:e2e` / `test:visual` (the dashboard e2e builds its own api-mode shop).
- Lighthouse mobile (2026-12-01, production build in api mode, local machine, ±5 between runs): performance home 70–71, shop 69–79, product 74, checkout 75–80; accessibility, best practices and SEO 100 (checkout SEO 63 only because it is `noindex` on purpose). LCP ≈ 4.5 s is mostly render delay from script evaluation under 4× CPU throttling (framework chunk), not images; further gains need component restructuring (out of scope without design/behaviour changes).
- Replace the 31 Unsplash demo photos before selling (licence restricts resale). Add a licence file for buyers. Social icons are trademarks.
- Open question: remove `robots.txt` `Disallow` for private pages and rely on `noindex`?
- Open question: remove the shop `loading.tsx` until there is a real database (no-JS visitors may see skeletons)?
- Dashboard: editing several time slots at once and leaving shows one confirm per unsaved slot. The overview's revenue counts orders by creation date (not delivery date). Currency, time zone and the local phone rule can't be edited in the dashboard.
- Hidden `/styleguide` scrolls sideways on phones.
- Form placeholders and breadcrumb separators use `ink-300` (2.31:1 contrast); not flagged by axe.
- Only Chromium is tested; no CI.
- Repo uses `core.autocrlf=true`: working files may show as modified only because of line endings.

## 10. Last session summary

2026-11-17: Phase 12 (overview + settings) done — last phase of the dashboard brief. API: stats, categories/occasions/add-ons CRUD (deletion refused while in use), delivery rules + time slots (owner), shop settings (owner), customers (read only), users (owner; self and last-owner protection, sessions ended on switch-off/reset). Dashboard: Overview with StatCards, catalogue pages, Delivery, Settings, Customers, Users; shared useAdminForm/formErrors/SaveSwitch; AdminSection placeholder removed. Checked by hand as owner: overview, categories/add-ons lists and edit pages, delivery fee saved and seen by the public settings (then restored), settings, customers list/search/detail, users. Tests added: 27 API integration (catalogue, settings incl. owner-only 403 and last active slot, stats in the shop calendar, customers, users incl. concurrent last-owner), 16 web unit (form helpers, errors, customer URLs; caught two schema bugs, fixed), 4 dashboard e2e (overview, delivery fee reaches checkout, in-use category refused, axe on every dashboard page). Phase 11 merged to main.

2026-12-01: User's manual check of Phase 12 found one bug: a product with different FR/EN slugs gave 404 in English (cards used the French slug, the language switcher kept the slug). Fixed with per-language slugs + a redirect (see decisions); tests added (API integration, web unit, dashboard e2e switching languages). All green: typecheck, lint, Prettier, 48 API unit, 116 integration, 174 web unit, 62 storefront e2e, 69 visual (mock mode), 14 dashboard e2e. Committed (1bae385) and merged to main (ace790d) on 2026-12-01.

2026-12-01: Phase 13 (hardening) done on branch `hardening/phase-13`. Cloudinary removed (local storage only, `UPLOADS_DIR`), unused uploaded files deleted on product/category/occasion/add-on changes (kept while an order snapshot shows them). Security review (findings + fixes in section 11): Next 16.4.6, npm audit fix, production startup checks (weak secrets, https, required vars), 30-day session cap, id length cap, security headers, seed refuses the example password. Performance: Lighthouse measured (see known issues), AVIF + 31-day image cache, two indexes for image lookups. Order emails (MailProvider console/smtp, shop + customer, never fail an order) and the order email in Settings. Tests added: API unit (weak secrets, production env, mail settings, email content and escaping, console mail privacy, storage ownership/removal), integration (file cleanup incl. shared and ordered photos, emails to the right addresses, background sending, failing SMTP never fails an order, settings orderEmail, id cap), web unit (order email field), storefront e2e (security headers), dashboard e2e (order email setting). Found and fixed while testing: English emails used French colon spacing; settings GET→PUT round trip refused `orderEmail: null`. Full suite green: typecheck, lint, Prettier, 62 API unit, 125 integration, 175 web unit, 65 storefront e2e + 69 visual (mock mode), 15 dashboard e2e.

2026-11-28: FULL suite re-run before commit, all green: typecheck, lint, Prettier, 48 API unit, 116 integration, 172 web unit, 62 storefront e2e, 69 visual, 14 dashboard e2e. It found two problems, both fixed: with the pg adapter a serialization conflict can arrive as a `DriverAdapterError` (`TransactionWriteConflict`, SQLSTATE 40001) instead of P2034, so the retry missed it and a concurrent last-owner change answered 500 (`isSerializationConflict` now recognises both, unit-tested); and the dashboard e2e run exceeded the general rate limit (300 requests / 15 min per IP), now configurable with `GENERAL_RATE_LIMIT` (default 300, e2e 5000).

Next step: review, then deployment (Vercel, Render/Railway, Neon/Supabase, API subdomain) and the docs.

## 11. Security review (Phase 13, 2026-12-01)

Findings, by severity, and what was done:

- **High — Next.js 16.4.3 advisories** (image optimizer SVG bypass, HttpOnly cookie exposure on Edge routes, response injection, cache poisoning): upgraded to 16.4.6. Fixed.
- **Medium — Prisma CLI `effect` ReDoS** (npm rates it high): dev tooling only, no non-breaking fix. Accepted, documented.
- **Medium — unused uploaded files never deleted**: deleted once nothing references them. Fixed.
- **Medium — weak production configuration accepted** (only the exact JWT placeholder refused; REVALIDATE_SECRET, https origins, API_PUBLIC_URL, seed password unchecked): startup refuses them. Fixed.
- **Medium — no security headers on the storefront/dashboard**: added (frame, nosniff, referrer, permissions, HSTS on https). Fixed.
- **Low — session length unbounded**: capped at 30 days. Fixed.
- **Low — login rate limit per IP only** (no per-account lockout): kept; 12-character passwords and the 10 / 15 min limit make guessing slow. Accepted.
- **Low — ids unbounded in URLs/queries**: capped at 100 characters. Fixed.
- **Low — dev-only lint packages (moderate)**: `npm audit fix`. Fixed.
- **Checked and fine**: cookie flags (httpOnly, `secure` in production, `sameSite=lax`, optional domain), HS256 pinned, sessions revoked on password change/switch-off, same answer for unknown email / wrong password / disabled account (dummy hash), bcrypt cost 12, 12+ character / 72-byte password rule; CORS = `WEB_ORIGIN` only with credentials; helmet; 100 kB JSON limit; 500s hide the message in production and never include stacks; every endpoint validated with zod (orders in the service); raw SQL only in customers, parameterized with a whitelisted ORDER BY; page sizes capped at 100; uploads checked by content (JPEG/PNG/WebP magic bytes, no SVG), size-limited, random names, static serving without dotfiles or traversal.

### API routes and their protection

All admin routes sit behind `requireAuth` (router-level in `admin.routes.ts`, plus `Cache-Control: no-store`); "OWNER" routes add `requireRole('OWNER')`. Every route with input validates it with zod.

| Route | Access |
| --- | --- |
| `GET /api/health` | public |
| `POST /api/auth/login` | public, strict rate limit |
| `POST /api/auth/logout` | public (clears the cookie) |
| `GET /api/auth/me` | signed in |
| `POST /api/auth/change-password` | signed in, strict rate limit |
| `GET /api/products`, `/api/products/:slug`, `/api/categories`, `/api/occasions`, `/api/add-ons`, `/api/flower-types`, `/api/colors` | public, cached 60 s |
| `GET /api/settings` | public, cached 300 s |
| `GET /api/delivery/slots` | public, cached 30 s |
| `POST /api/orders` | public, order rate limit |
| `GET /uploads/*` | public static files |
| `GET /api/admin/orders`, `GET /api/admin/orders/:id`, `PATCH …/:id/status`, `PATCH …/:id/notes` | STAFF + OWNER |
| `GET/POST /api/admin/products`, `GET/PUT/PATCH/DELETE /api/admin/products/:id` | STAFF + OWNER |
| `POST /api/admin/uploads` | STAFF + OWNER |
| `GET /api/admin/stats` | STAFF + OWNER |
| `GET/POST /api/admin/categories`, `GET/PUT/DELETE /api/admin/categories/:id` (same for `occasions`) | STAFF + OWNER |
| `GET/POST /api/admin/add-ons`, `GET/PUT/PATCH/DELETE /api/admin/add-ons/:id` | STAFF + OWNER |
| `GET /api/admin/customers`, `GET /api/admin/customers/:id` | STAFF + OWNER |
| `GET/PUT /api/admin/delivery`, `POST /api/admin/delivery/slots`, `PUT /api/admin/delivery/slots/order`, `PUT/DELETE /api/admin/delivery/slots/:id` | OWNER |
| `GET/PUT /api/admin/settings` | OWNER |
| `GET/POST /api/admin/users`, `PATCH /api/admin/users/:id`, `POST /api/admin/users/:id/reset-password` | OWNER |
| Storefront `POST /api/revalidate` | Bearer `REVALIDATE_SECRET` (constant-time check; 404 when unset) |
| Storefront `GET /api/products`, `GET /api/og` | public |
