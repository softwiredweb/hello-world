import express, { type Express } from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { modules } from './modules/index.js';
import { errorHandler } from './core/http.js';
import { isStripeConfigured } from './config.js';
import { logger } from './core/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Build the Express app: mounts every feature module's router under /api and
 * serves the static dashboard. Kept separate from `index.ts` so tests can
 * import the app without starting a listener.
 */
export function createApp(): Express {
  const app = express();

  // NOTE: the JSON parser is applied per-router (below) rather than globally,
  // because the Stripe webhook route needs the raw body for signature checks.
  const jsonBody = express.json();

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      stripe: isStripeConfigured() ? 'configured' : 'not-configured',
      modules: modules.map((m) => ({ name: m.name, basePath: m.basePath, desc: m.description })),
    });
  });

  for (const mod of modules) {
    // Webhook module manages its own raw body parsing; everything else is JSON.
    if (mod.name === 'payments') {
      app.use(`/api/${mod.basePath}`, mod.router);
    } else {
      app.use(`/api/${mod.basePath}`, jsonBody, mod.router);
    }
  }

  // Static dashboard.
  app.use('/', express.static(join(__dirname, '..', 'public')));

  app.use(errorHandler);
  return app;
}

/** Run each module's optional init hook (scheduled jobs, warmups, ...). */
export async function initModules(): Promise<void> {
  for (const mod of modules) {
    if (mod.init) {
      await mod.init();
      logger.info('Module initialized', { module: mod.name });
    }
  }
}
