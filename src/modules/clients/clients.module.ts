import type { FeatureModule } from '../../core/module.js';
import { clientsRouter } from './clients.routes.js';

export const clientsModule: FeatureModule = {
  name: 'clients',
  basePath: 'clients',
  access: 'admin',
  description: 'Manage agency clients and link them to Stripe customers.',
  router: clientsRouter,
};
