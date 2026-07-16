import type { FeatureModule } from '../core/module.js';
import { authModule } from './auth/auth.module.js';
import { clientsModule } from './clients/clients.module.js';
import { plansModule } from './plans/plans.module.js';
import { subscriptionsModule } from './subscriptions/subscriptions.module.js';
import { billingModule } from './billing/billing.module.js';
import { paymentsModule } from './payments/payments.module.js';
import { portalModule } from './portal/portal.module.js';
import { reportingModule } from './reporting/reporting.module.js';

/**
 * The registry of active feature modules. To add a new capability, build a
 * module under `src/modules/<name>/` and add it to this array — nothing else
 * in the app needs to change. To disable one, remove its line.
 */
export const modules: FeatureModule[] = [
  authModule, // public: login/logout/invite
  clientsModule, // admin
  plansModule, // admin
  subscriptionsModule, // admin
  billingModule, // admin
  reportingModule, // admin
  paymentsModule, // public: Stripe webhooks
  portalModule, // client: self-service account management
];
