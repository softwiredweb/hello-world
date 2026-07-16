import type { FeatureModule } from '../../core/module.js';
import { webhooksRouter } from './webhooks.routes.js';

export const paymentsModule: FeatureModule = {
  name: 'payments',
  basePath: 'webhooks',
  description: 'Receive Stripe webhooks and reconcile invoice/subscription status.',
  router: webhooksRouter,
};
