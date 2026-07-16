import { config } from './config.js';
import { createApp, initModules } from './server.js';
import { disconnectDb } from './db.js';
import { logger } from './core/logger.js';

async function main(): Promise<void> {
  await initModules();
  const app = createApp();
  const server = app.listen(config.port, () => {
    logger.info('WordPress Billing Manager started', {
      port: config.port,
      env: config.env,
      dashboard: `http://localhost:${config.port}/`,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info('Shutting down', { signal });
    server.close();
    await disconnectDb();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error('Fatal startup error', { error: (err as Error).message });
  process.exit(1);
});
