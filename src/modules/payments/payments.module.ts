import type { FeatureModule } from '../../core/module.js';
import { webhooksRouter } from './webhooks.routes.js';

export const paymentsModule: FeatureModule = {
  name: 'payments',
  basePath: 'webhooks',
  access: 'public', // Stripe calls this endpoint; auth is via signature verification.
  bodyParser: 'raw', // Signature verification needs the unparsed body.
  description: 'Receive Stripe webhooks and reconcile invoice/subscription status.',
  router: webhooksRouter,
};
