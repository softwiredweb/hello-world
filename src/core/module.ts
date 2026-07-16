import type { Router } from 'express';

/**
 * A Feature Module is the unit of extensibility for this app.
 *
 * To add a new capability (a new tracker, a new report, an integration),
 * create a folder under `src/modules/<name>/`, export a `FeatureModule`, and
 * register it in `src/modules/index.ts`. The server mounts its router at
 * `/api/<basePath>` and runs its optional `init` hook at boot.
 *
 * This keeps features self-contained: nothing in core needs to change when a
 * new module is added, and modules can be removed by deleting one line.
 */
/**
 * Access level applied to every route in the module:
 * - `public`: no authentication (login, Stripe webhooks)
 * - `admin`:  requires an authenticated ADMIN user
 * - `client`: requires an authenticated CLIENT user (scoped to their account)
 */
export type ModuleAccess = 'public' | 'admin' | 'client';

export interface FeatureModule {
  /** Unique, human-readable name, e.g. "clients". */
  name: string;
  /** URL segment the router mounts under, e.g. "clients" -> /api/clients. */
  basePath: string;
  /** Express router with the module's routes. */
  router: Router;
  /** Who may call this module. Defaults to `admin` when omitted. */
  access?: ModuleAccess;
  /**
   * Body parsing for the module. Defaults to `json`. The Stripe webhook uses
   * `raw` because signature verification needs the unparsed body.
   */
  bodyParser?: 'json' | 'raw' | 'none';
  /** Optional one-time setup run at server boot (register jobs, warm caches, ...). */
  init?: () => Promise<void> | void;
  /** Short description surfaced by the module registry / health endpoint. */
  description?: string;
}
