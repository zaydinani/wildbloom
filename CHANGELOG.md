# Changelog

Notable changes to Wildbloom. Versions follow [Semantic Versioning](https://semver.org).

## [1.1.0] - 2026-11-13

### Changed

- Delivery covers the whole city at one price instead of per-neighbourhood zones. Set it with `delivery.city`, `delivery.fee` and `delivery.freeAbove` in `site.config.ts`.
- The home page and delivery page show "Delivery anywhere in {city}" with three highlights read from the config: same-day cutoff, fee and time slots.
- The cart shows the delivery fee straight away and how much is left for free delivery. Free delivery reads "Gratuite" / "Free" everywhere.
- Checkout no longer asks for a neighbourhood; the address field covers it.
- Florist structured data lists the city as the area served.

### Removed

- Delivery zones: the zone list component, zone pickers, zone fields in orders and validation, and their translations.

## [1.0.0] - 2026-11-07

First release.

### Shop

- Catalogue with filters, sorting and pagination stored in the URL.
- Product pages with sizes, add-ons and a live total.
- Occasion pages, plus about, contact, FAQ and delivery pages.
- Cart and wishlist saved in the browser, with a slide-out cart drawer.
- Three-step cash-on-delivery checkout with gift message, delivery zones, dates and time slots, computed in the shop's time zone.
- WhatsApp chat button, product orders and order recap.
- French and English with localized URLs.

### SEO

- Metadata, canonical and hreflang on indexable pages, plus Open Graph and Twitter cards with generated share images.
- JSON-LD: `Florist`, `Organization`, `WebSite`, `Product`, `BreadcrumbList`, `FAQPage`.
- Sitemap and robots.txt.

### Accessibility

- WCAG 2.2 AA contrast, 44px tap areas where the design allows, skip link and landmarks.
- Keyboard support with focus kept inside drawers and modals, and reduced-motion support.

### Code

- SCSS Modules on top of CSS custom properties, with shared helpers in `src/styles/abstracts`.
- Server components by default, with client code limited to interactive parts.
- All data access through `src/lib/data`, with mock data validated by zod.
- Prices stored as integer minor units plus a currency code.
- `OrderRepository` and `PaymentProvider` interfaces, ready for a backend and online payments.
- Unit, end-to-end, accessibility and visual regression tests.
