import type { FeatureModule } from '../../core/module.js';
import { reportingRouter } from './reporting.routes.js';

export const reportingModule: FeatureModule = {
  name: 'reporting',
  basePath: 'reports',
  access: 'admin',
  description: 'Business metrics: MRR/ARR, outstanding revenue, and per-plan breakdowns.',
  router: reportingRouter,
};
