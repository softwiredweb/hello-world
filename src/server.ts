import express, { type Express, type RequestHandler } from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { modules } from './modules/index.js';
import { errorHandler } from './core/http.js';
import { config, isStripeConfigured } from './config.js';
import { logger } from './core/logger.js';
import { attachUser, requireAdmin, requireClient } from './core/auth/middleware.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Build the Express app: mounts every feature module's router under /api with
 * the body parser and access control it declares, and serves the static
 * portal pages. Kept separate from `index.ts` so tests can import the app
 * without starting a listener.
 */
export function createApp(): Express {
  const app = express();

  // Behind a reverse proxy (Render, nginx, a load balancer) trust the first
  // proxy hop so req.protocol reflects X-Forwarded-Proto (https) and Secure
  // session cookies are set correctly.
  if (config.env === 'production') {
    app.set('trust proxy', 1);
  }

  // Resolve session -> req.user on every request before routes run.
  app.use(attachUser);

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      stripe: isStripeConfigured() ? 'configured' : 'not-configured',
      modules: modules.map((m) => ({
        name: m.name,
        basePath: m.basePath,
        access: m.access ?? 'admin',
        desc: m.description,
      })),
    });
  });

  for (const mod of modules) {
    const chain: RequestHandler[] = [];

    // Body parsing.
    const body = mod.bodyParser ?? 'json';
    if (body === 'json') chain.push(express.json());
    else if (body === 'raw') chain.push(express.raw({ type: 'application/json' }));

    // Access control.
    const access = mod.access ?? 'admin';
    if (access === 'admin') chain.push(requireAdmin);
    else if (access === 'client') chain.push(requireClient);

    app.use(`/api/${mod.basePath}`, ...chain, mod.router);
  }

  // Serve the built React SPA (web/dist) and fall back to index.html for
  // client-side routes so deep links like /portal work on refresh. In dev the
  // SPA is served by Vite (npm --prefix web run dev) which proxies /api here.
  const webDist = join(__dirname, '..', 'web', 'dist');
  app.use(express.static(webDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') return next();
    res.sendFile(join(webDist, 'index.html'), (err) => {
      if (err) {
        res
          .status(503)
          .send('Web app not built. Run: npm --prefix web install && npm --prefix web run build');
      }
    });
  });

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
