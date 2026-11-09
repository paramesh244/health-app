# Diagnostic Lab Booking — User App

Customer-facing web app for booking health checkups and lab tests with **home sample collection** or a **lab visit**. Frontend only, backed by mock data (admin dashboard comes in the next version).

Built with Angular 20 (standalone components, signals, lazy routes) and a hand-built CSS design system. No UI libraries.

## Getting started

```bash
npm install
npm start          # http://localhost:4200
npm run build      # production build → dist/health-app
```

## Branding (`BRAND_NAME`)

Brand details come from environment variables, so the product name can change without touching code.

1. Copy `.env.example` to `.env` (already done locally) and edit:
   ```
   BRAND_NAME=Vitalis Labs
   BRAND_TAGLINE=Precision diagnostics, delivered to your door
   SUPPORT_PHONE=+91 80 4567 8900
   SUPPORT_EMAIL=care@vitalislabs.in
   WHATSAPP_NUMBER=918045678900
   ```
2. `npm start` / `npm run build` regenerate `src/environments/environment.ts` automatically (`scripts/set-env.mjs`). Shell variables override `.env`, e.g. `BRAND_NAME="Acme Labs" npm run build`.

The brand reaches the logo monogram, page titles, footer, FAQs, reports and WhatsApp links via the `BRAND` injection token (`src/app/core/config/brand.ts`).

## Demo tips

- **Login:** any 10-digit mobile starting 6–9; OTP is any 6 digits (or tap “Use 123456”).
- **Coupons:** `WELCOME10` (min ₹499), `FAMILY20` (min ₹1,999), `HEALTH500` (min ₹3,999).
- **Serviceable pincodes:** prefixes 560 (Bengaluru), 400 (Mumbai), 110 (Delhi), 122 (Gurugram), 500 (Hyderabad), 411 (Pune).
- A seeded account has 3 bookings (upcoming, processing, completed) and 2 reports. New bookings get an eMedic assigned ~8 s after placing.
- Reset demo state: clear site data / `localStorage` keys prefixed `vl:`.

## Structure

```
src/
  styles/            design tokens, base, shared component classes
  app/
    core/            models, services (mock API + signal stores), guards, utils
    data/mock/       tests, packages, categories, centres, coupons, content, account seed
    shared/          icon set, cards, modal, slot picker, forms, pipes
    layout/          header, search palette (⌘K), location picker, footer, mobile nav
    features/        home, catalog, search, cart, auth, checkout, booking-confirmed,
                     account (bookings, tracking, reports, family, addresses, profile),
                     centres, faqs, static pages, 404
```

Services in `core/services` return Observables with simulated latency, so they can be swapped for real HTTP calls without changing components.
