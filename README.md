# WordPress Billing Manager

A client billing manager for recurring WordPress support subscriptions. Track
clients, define support plans, run monthly billing through **Stripe**, and
report on revenue — with a two-sided portal: an **admin console** for the
agency and a **client-facing account portal**. Built as a set of drop-in
**feature modules** so new tracking and reporting capabilities can be added
without touching the core.

> Built by Softwired.

## The two interfaces

| | URL | Who | What |
| --- | --- | --- | --- |
| **Admin console** | `/` | Agency (ADMIN) | Manage clients, plans, subscriptions, invoices, reporting; invite clients; run monthly billing. |
| **Client portal** | `/portal` | Client (CLIENT) | View their account, subscriptions, and invoices; manage cards & cancellation via Stripe's hosted portal. |
| **Sign in** | `/login` | Everyone | Email + password; redirects to the right home by role. |

Authentication is email + password (scrypt-hashed) with server-side sessions
in an httpOnly cookie. Every client-portal route is scoped to the logged-in
client's own `clientId`, so a client can only ever see their own data. Clients
are onboarded via an **invite link** (no email service required — the admin
copies the set-password link and sends it however they like).

## Stack

- **Node + TypeScript** — one language across API and business logic
- **Express** — HTTP API; also serves the built web app in production
- **Prisma + PostgreSQL** — typed data access and migrations
- **Stripe** — recurring subscriptions, charging, and webhooks
- **Zod** — request validation
- **Vitest** — tests
- **React + Vite + TypeScript** single-page web app in `web/` (admin console + client portal)

## Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env        # then fill in DATABASE_URL and Stripe keys

# 3. Create the database schema
npm run prisma:migrate      # or: npx prisma db push

# 4. Seed an admin login (+ sample data)
npm run db:seed             # prints the seeded admin/client credentials

# 5. Install the web app
npm run web:install

# 6a. Development — two servers, hot reload
npm run dev                 # API on http://localhost:3000
npm run web:dev             # web app on http://localhost:5173 (proxies /api → :3000)

# 6b. Production — one server
npm run web:build           # builds web/ → web/dist
npm run build && npm start  # Express serves the SPA + API on :3000
```

In development, open **http://localhost:5173**. In production, everything is
served from **http://localhost:3000**. Sign in with:

- **Admin:** `admin@softwired.com` / `changeme123` → admin console
- **Client:** `sample@client.com` / `client1234` → client portal

Override the seeded admin with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
**Change these before deploying.**

The app boots without Stripe keys or a live database for the parts that don't
need them (`/health`, the dashboard shell, tests) — payment routes return a
clear `503` until `STRIPE_SECRET_KEY` is set.

## Deploying (public URL, reachable from anywhere)

The app is built to run as a **single server**: Express serves the compiled
React SPA and the API on one port, and applies database migrations on startup.
Pick one of the two paths below.

### Option A — Render (managed, no server to maintain)

A [`render.yaml`](./render.yaml) blueprint is included.

1. Push this repo to GitHub (done).
2. In Render: **New → Blueprint**, connect this repo. Render reads `render.yaml`
   and provisions a Docker web service **plus a managed Postgres** database,
   wiring `DATABASE_URL` automatically.
3. When prompted, fill the secrets: `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
   (and `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` when you're ready).
4. Deploy. You get a public `https://<name>.onrender.com` URL. Migrations run
   on boot; the admin login is seeded on first deploy.
5. After the first deploy, set `SEED_ON_START` to `false` in the dashboard.

### Option B — Your own server / VPS (Docker Compose)

For a Linux box you control (DigitalOcean, Hetzner, etc.). Runs the app **and**
Postgres together:

```bash
git clone https://github.com/softwiredweb/hello-world.git
cd hello-world && git checkout claude/wordpress-billing-manager-o2pgaj

cp .env.production.example .env      # set a strong POSTGRES_PASSWORD + admin creds
docker compose up -d --build         # app on :3000, Postgres alongside
```

The app now listens on port 3000. For a domain + automatic HTTPS, put a reverse
proxy in front — [Caddy](https://caddyserver.com) is the least effort:

```
yourdomain.com {
    reverse_proxy localhost:3000
}
```

After the first boot, set `SEED_ON_START=false` in `.env` and
`docker compose up -d` again.

### Stripe in production

Point a Stripe webhook at `https://<your-domain>/api/webhooks/stripe`
(Dashboard → Developers → Webhooks), and set `STRIPE_WEBHOOK_SECRET` to that
endpoint's signing secret. The app verifies signatures and reconciles
invoice/subscription status automatically.

> **Migrations:** the container runs `prisma migrate deploy` on start, applying
> the committed migrations in `prisma/migrations/`. Generate new ones during
> development with `npm run prisma:migrate`.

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
  core/auth/            password hashing, sessions, access-control middleware
  modules/
    index.ts            the module registry — add features here
    auth/               login, logout, session identity, invite acceptance
    clients/            client CRUD + Stripe customer sync + portal invites
    plans/              billable plans + Stripe price sync
    subscriptions/      client↔plan links + live Stripe subscriptions
    billing/            invoice generation + monthly billing run
      billing.logic.ts  pure, unit-tested billing math
    payments/           Stripe webhook receiver (status reconciliation)
    portal/             client-scoped account/subscription/invoice views
    reporting/          MRR/ARR, outstanding revenue, per-plan breakdown
prisma/schema.prisma    data model
tests/                  Vitest tests (backend)

web/                    React + Vite single-page app
  src/
    App.tsx             routes (login, admin console, client portal)
    auth/AuthContext     session state (me / login / logout)
    components/          TopBar, ProtectedRoute, shared UI
    lib/                 api client, types, formatting, useAsync hook
    pages/
      Login, AcceptInvite
      admin/            Dashboard, Clients, Plans, Subscriptions, Invoices
      portal/           client account management
```

Money is stored and computed as **integer cents** everywhere to avoid
floating-point rounding errors.

## API overview

Access column: 🌐 public · 🔒 admin · 👤 client (scoped to their own account).

| Method & path | Access | Description |
| --- | --- | --- |
| `GET /health` | 🌐 | Status + registered modules |
| `POST /api/auth/login` · `/logout` | 🌐 | Sign in / out |
| `GET /api/auth/me` | 🌐 | Current user (used by the front-end to gate pages) |
| `POST /api/auth/accept-invite` | 🌐 | Set a password from an invite token |
| `GET/POST /api/clients` | 🔒 | List / create clients |
| `PATCH /api/clients/:id` | 🔒 | Update a client |
| `POST /api/clients/:id/sync-stripe` | 🔒 | Create/link the Stripe customer |
| `POST /api/clients/:id/invite` | 🔒 | Issue a portal login invite link |
| `GET/POST /api/plans` | 🔒 | List / create plans |
| `POST /api/plans/:id/sync-stripe` | 🔒 | Create the Stripe price |
| `GET/POST /api/subscriptions` | 🔒 | List / create (`syncStripe: true` to go live) |
| `POST /api/subscriptions/:id/cancel` | 🔒 | Cancel a subscription |
| `GET /api/billing/invoices` | 🔒 | List invoices (`?clientId=`) |
| `POST /api/billing/invoices/generate` | 🔒 | Draft an invoice for one client |
| `POST /api/billing/run-monthly` | 🔒 | Run billing for all active clients |
| `GET /api/reports/summary` · `/by-plan` | 🔒 | MRR/ARR, outstanding, per-plan revenue |
| `POST /api/webhooks/stripe` | 🌐 | Stripe webhook (verified by signature) |
| `GET /api/portal/account` | 👤 | The client's own account |
| `GET /api/portal/subscriptions` · `/invoices` | 👤 | The client's own subscriptions / invoices |
| `POST /api/portal/billing-portal` | 👤 | Start a Stripe Customer Portal session |

Access is declared per module (`access: 'public' | 'admin' | 'client'`) and
enforced centrally in `src/server.ts` — a new module is protected by the
level it declares, with no per-route wiring.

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
     access: 'admin', // 'public' | 'admin' | 'client'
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
