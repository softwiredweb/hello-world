/**
 * Money helpers. All amounts are integer cents. Never use floats for money.
 */

/** Format integer cents as a display string, e.g. (9900, "usd") -> "$99.00". */
export function formatMoney(cents: number, currency = 'usd'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

/**
 * Apply a tax rate (decimal, e.g. 0.08) to a cents subtotal, rounded to the
 * nearest cent using banker's-safe half-up rounding.
 */
export function taxOn(subtotalCents: number, rate: number): number {
  if (rate <= 0) return 0;
  return Math.round(subtotalCents * rate);
}

/**
 * Prorate a monthly amount for a partial period.
 *
 * @param amountCents full monthly amount
 * @param daysUsed    days the client is billed for
 * @param daysInPeriod total days in the billing period (e.g. 30, 31)
 */
export function prorate(amountCents: number, daysUsed: number, daysInPeriod: number): number {
  if (daysInPeriod <= 0) throw new Error('daysInPeriod must be positive');
  if (daysUsed <= 0) return 0;
  if (daysUsed >= daysInPeriod) return amountCents;
  return Math.round((amountCents * daysUsed) / daysInPeriod);
}
