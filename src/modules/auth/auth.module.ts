import type { FeatureModule } from '../../core/module.js';
import { authRouter } from './auth.routes.js';

export const authModule: FeatureModule = {
  name: 'auth',
  basePath: 'auth',
  access: 'public', // login/accept-invite must be reachable before authentication.
  description: 'Login, logout, session identity, and invite acceptance.',
  router: authRouter,
};
