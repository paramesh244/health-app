# Diagnostic Lab Booking — User App

Customer-facing web app for booking health checkups and lab tests with **home sample collection** or a **lab visit**. Frontend only, backed by mock data (admin dashboard comes in the next version).

Built with Angular 20 (standalone components, signals, lazy routes) and a hand-built CSS design system. No UI libraries.

## Getting started

```bash
npm install
npm start          # http://localhost:4200 (dev server; talks to the backend at API_URL from .env)
npm run build      # production build → dist/health-app
```

## Bundled into the Spring Boot JAR

This app lives in `frontend/` inside the Spring Boot project (the repo root holds `pom.xml`). The Maven build compiles it and ships it inside the JAR, so one process serves both the website and `/api` on the same port:

```bash
./mvnw package                              # downloads Node into target/, npm ci, npm run build, copies dist → static/
java -jar target/backend-0.0.1-SNAPSHOT.jar # http://localhost:8080 → app, http://localhost:8080/api → API
./mvnw spring-boot:run -DskipFrontend       # backend only, no npm (use with `npm start` for UI work)
```

For the bundled build Maven sets `API_URL=/api` (same origin) and `IS_MOCK=false`; other values still come from `.env`. Spring's `SpaWebConfig` returns `index.html` for Angular routes so deep links and refreshes work.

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

## Staff area (admin console + eMedic app)

Lazy-loaded, so customers never download it; it has its own frame (no shop header/footer) and its own session.

| URL | Who | What |
|---|---|---|
| `/staff/login` | all staff | Username + password sign-in. A temporary password must be changed first (`/staff/password`). |
| `/admin` | `ADMIN`, `SUPER_ADMIN` | Dashboard, bookings (search, assign eMedic, advance, cancel, mark paid, upload reports), eMedics, customers, coupons, slots. |
| `/admin/catalog`, `/admin/locations`, `/admin/admins`, `/admin/audit` | `SUPER_ADMIN` only | Tests & packages, cities & centres, admin accounts, audit log. |
| `/emedic` | `EMEDIC` | Phone-first job list → job (call, directions, "on my way", "sample collected", upload report PDF). |

The first super admin comes from `SUPER_ADMIN_USERNAME` / `SUPER_ADMIN_PASSWORD` in the backend `.env`.
With `IS_MOCK=true` these URLs show a "needs the backend" page (there is no mock staff data).
Code: `src/app/staff/` (`data/` session, interceptor, API client, guards · `ui/` shared staff UI · `auth/`, `admin/`, `emedic/` pages).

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
    staff/           admin console + eMedic app (lazy; API mode only)
```

Services in `core/services` return Observables with simulated latency, so they can be swapped for real HTTP calls without changing components.
