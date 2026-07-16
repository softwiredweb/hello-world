import type { FeatureModule } from '../../core/module.js';
import { billingRouter } from './billing.routes.js';

export const billingModule: FeatureModule = {
  name: 'billing',
  basePath: 'billing',
  description: 'Generate invoices from active subscriptions and run monthly billing cycles.',
  router: billingRouter,
};
