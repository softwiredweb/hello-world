import type { FeatureModule } from '../../core/module.js';
import { portalRouter } from './portal.routes.js';

export const portalModule: FeatureModule = {
  name: 'portal',
  basePath: 'portal',
  access: 'client', // scoped to the logged-in client's own account.
  description: 'Client-facing account, subscription, and invoice views + Stripe billing portal.',
  router: portalRouter,
};
