import 'dotenv/config';

/**
 * Central, validated configuration. Reading env vars anywhere else in the app
 * is discouraged — import from here so required values fail fast at boot.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

export const config = {
  env: optional('NODE_ENV', 'development'),
  port: Number(optional('PORT', '3000')),
  databaseUrl: optional('DATABASE_URL', ''),
  defaultCurrency: optional('DEFAULT_CURRENCY', 'usd'),
  defaultTaxRate: Number(optional('DEFAULT_TAX_RATE', '0')),
  stripe: {
    // Not marked required so the app can boot for non-Stripe tasks (tests, migrations).
    // Payment routes surface a clear error if the key is absent.
    secretKey: optional('STRIPE_SECRET_KEY', ''),
    webhookSecret: optional('STRIPE_WEBHOOK_SECRET', ''),
  },
} as const;

export function isStripeConfigured(): boolean {
  return config.stripe.secretKey.length > 0;
}

export { required, optional };
