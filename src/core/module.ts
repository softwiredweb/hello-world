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
export interface FeatureModule {
  /** Unique, human-readable name, e.g. "clients". */
  name: string;
  /** URL segment the router mounts under, e.g. "clients" -> /api/clients. */
  basePath: string;
  /** Express router with the module's routes. */
  router: Router;
  /** Optional one-time setup run at server boot (register jobs, warm caches, ...). */
  init?: () => Promise<void> | void;
  /** Short description surfaced by the module registry / health endpoint. */
  description?: string;
}
