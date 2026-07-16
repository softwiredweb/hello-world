# WordPress Billing Manager

A client billing manager for recurring WordPress support subscriptions. Track
clients, define support plans, run monthly billing through **Stripe**, and
report on revenue — built as a set of drop-in **feature modules** so new
tracking and reporting capabilities can be added without touching the core.

> Built by Softwired.

## Stack

- **Node + TypeScript** — one language across API and business logic
- **Express** — HTTP API + serves the dashboard
- **Prisma + PostgreSQL** — typed data access and migrations
- **Stripe** — recurring subscriptions, charging, and webhooks
- **Zod** — request validation
- **Vitest** — tests
- Zero-build **vanilla dashboard** at `/`

## Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env        # then fill in DATABASE_URL and Stripe keys

# 3. Create the database schema
npm run prisma:migrate      # or: npx prisma db push

# 4. (optional) Seed sample data
npm run db:seed

# 5. Run
npm run dev                 # http://localhost:3000  (dashboard + API)
```

The app boots without Stripe keys or a live database for the parts that don't
need them (`/health`, the dashboard shell, tests) — payment routes return a
clear `503` until `STRIPE_SECRET_KEY` is set.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Run with hot reload |
| `npm run build` / `npm start` | Compile to `dist/` and run |
| `npm run typecheck` | Type-check without emitting |
| `npm test` | Run the Vitest suite |
| `npm run prisma:migrate` | Create/apply a DB migration |
| `npm run db:seed` | Insert sample plans/client |

## Architecture

The app is a small core plus a list of **feature modules**. Core wiring
(`src/server.ts`) mounts each module's router under `/api/<basePath>` and runs
its optional `init()` hook at boot.

```
src/
  index.ts              entry point (starts the HTTP listener)
  server.ts             builds the Express app, mounts all modules
  config.ts             validated environment config
  db.ts                 shared Prisma client
  core/
    module.ts           FeatureModule interface (the extension point)
    http.ts             async handler + error middleware + HttpError
    money.ts            cents math: tax, proration, formatting
    logger.ts           structured logger
  modules/
    index.ts            the module registry — add features here
    clients/            client CRUD + Stripe customer sync
    plans/              billable plans + Stripe price sync
    subscriptions/      client↔plan links + live Stripe subscriptions
    billing/            invoice generation + monthly billing run
      billing.logic.ts  pure, unit-tested billing math
    payments/           Stripe webhook receiver (status reconciliation)
    reporting/          MRR/ARR, outstanding revenue, per-plan breakdown
public/index.html       dashboard
prisma/schema.prisma    data model
tests/                  Vitest tests
```

Money is stored and computed as **integer cents** everywhere to avoid
floating-point rounding errors.

## API overview

| Method & path | Description |
| --- | --- |
| `GET /health` | Status + registered modules |
| `GET/POST /api/clients` | List / create clients |
| `PATCH /api/clients/:id` | Update a client |
| `POST /api/clients/:id/sync-stripe` | Create/link the Stripe customer |
| `GET/POST /api/plans` | List / create plans |
| `POST /api/plans/:id/sync-stripe` | Create the Stripe price |
| `GET/POST /api/subscriptions` | List / create subscriptions (`syncStripe: true` to go live) |
| `POST /api/subscriptions/:id/cancel` | Cancel a subscription |
| `GET /api/billing/invoices` | List invoices (`?clientId=`) |
| `POST /api/billing/invoices/generate` | Draft an invoice for one client |
| `POST /api/billing/run-monthly` | Run billing for all active clients |
| `POST /api/webhooks/stripe` | Stripe webhook endpoint |
| `GET /api/reports/summary` | MRR, ARR, collected, outstanding |
| `GET /api/reports/by-plan` | Revenue grouped by plan |

## Billing flow with Stripe

1. Create a **plan**, then `POST /api/plans/:id/sync-stripe` to mint a Stripe price.
2. Create a **client**, then `POST /api/clients/:id/sync-stripe` to create the Stripe customer.
3. Create a **subscription** with `{ "syncStripe": true }` — Stripe now charges
   the client's card each period automatically.
4. Point a Stripe webhook at `POST /api/webhooks/stripe` (locally:
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe`). Incoming
   events reconcile invoice and subscription status back into the database.
   Events are de-duplicated by id, so redeliveries are safe.

For local tracking without live charging, skip `syncStripe` and use
`POST /api/billing/run-monthly` to generate invoice records you send manually.

## Adding a new feature (the extension point)

Everything hangs off the `FeatureModule` interface. To add, say, a
time-tracking feature:

1. Create `src/modules/timetracking/` with a router and a module file:

   ```ts
   // timetracking.module.ts
   import type { FeatureModule } from '../../core/module.js';
   import { timeRouter } from './timetracking.routes.js';

   export const timeTrackingModule: FeatureModule = {
     name: 'timetracking',
     basePath: 'time',
     description: 'Log billable hours against clients.',
     router: timeRouter,
   };
   ```

2. Add one line to `src/modules/index.ts`:

   ```ts
   import { timeTrackingModule } from './timetracking/timetracking.module.js';
   export const modules = [ /* …existing… */, timeTrackingModule ];
   ```

That's it — the router is now live at `/api/time`, the health endpoint lists
it, and nothing in core changed. Modules can also expose an `init()` hook for
scheduled jobs (e.g. wiring `runMonthlyBilling()` to a cron).

## Testing

`npm test` runs pure-logic tests (billing math, money helpers) that need no
database or Stripe account. Keep new business logic in pure functions (see
`billing.logic.ts`) so it stays fast and trivial to test.
