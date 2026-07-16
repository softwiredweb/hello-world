import type { FeatureModule } from '../../core/module.js';
import { plansRouter } from './plans.routes.js';

export const plansModule: FeatureModule = {
  name: 'plans',
  basePath: 'plans',
  access: 'admin',
  description: 'Define billable support plans and sync them to Stripe prices.',
  router: plansRouter,
};
