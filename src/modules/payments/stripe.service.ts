import Stripe from 'stripe';
import { config, isStripeConfigured } from '../../config.js';
import { HttpError } from '../../core/http.js';

let client: Stripe | null = null;

/**
 * Lazily construct the Stripe client so the app can boot (for migrations,
 * tests, non-payment features) without a key configured.
 */
export function stripe(): Stripe {
  if (!isStripeConfigured()) {
    throw new HttpError(
      503,
      'Stripe is not configured. Set STRIPE_SECRET_KEY to enable payment features.',
    );
  }
  if (!client) {
    // Pin to the SDK's default API version by omitting an explicit override.
    client = new Stripe(config.stripe.secretKey);
  }
  return client;
}

/** Create (or return) a Stripe Customer for a client. */
export async function ensureCustomer(params: {
  email: string;
  name: string;
  existingCustomerId?: string | null;
}): Promise<string> {
  if (params.existingCustomerId) return params.existingCustomerId;
  const customer = await stripe().customers.create({
    email: params.email,
    name: params.name,
  });
  return customer.id;
}

/** Create a recurring Price (and its Product) for a plan. */
export async function createPrice(params: {
  planName: string;
  amountCents: number;
  currency: string;
  interval: 'month' | 'year';
}): Promise<string> {
  const price = await stripe().prices.create({
    currency: params.currency,
    unit_amount: params.amountCents,
    recurring: { interval: params.interval },
    product_data: { name: params.planName },
  });
  return price.id;
}

/** Subscribe a customer to a price. Returns the Stripe Subscription. */
export async function createSubscription(params: {
  customerId: string;
  priceId: string;
}): Promise<Stripe.Subscription> {
  return stripe().subscriptions.create({
    customer: params.customerId,
    items: [{ price: params.priceId }],
  });
}

/**
 * Create a Stripe hosted Customer Portal session and return its URL. The
 * client is redirected here to manage payment methods, view invoices, and
 * cancel — all handled securely by Stripe (no card data touches this app).
 */
export async function createBillingPortalSession(params: {
  customerId: string;
  returnUrl: string;
}): Promise<string> {
  const session = await stripe().billingPortal.sessions.create({
    customer: params.customerId,
    return_url: params.returnUrl,
  });
  return session.url;
}

/** Verify and parse a webhook payload using the signing secret. */
export function constructWebhookEvent(payload: Buffer, signature: string): Stripe.Event {
  if (!config.stripe.webhookSecret) {
    throw new HttpError(503, 'STRIPE_WEBHOOK_SECRET is not configured.');
  }
  return stripe().webhooks.constructEvent(payload, signature, config.stripe.webhookSecret);
}
