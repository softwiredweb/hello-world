import type { FeatureModule } from '../../core/module.js';
import { subscriptionsRouter } from './subscriptions.routes.js';

export const subscriptionsModule: FeatureModule = {
  name: 'subscriptions',
  basePath: 'subscriptions',
  access: 'admin',
  description: 'Attach clients to plans and optionally create live Stripe subscriptions.',
  router: subscriptionsRouter,
};
