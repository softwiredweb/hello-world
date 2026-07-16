import { describe, expect, it } from 'vitest';
import {
  buildLineItems,
  calcTotals,
  generateInvoiceNumber,
} from '../src/modules/billing/billing.logic.js';
import { formatMoney, prorate, taxOn } from '../src/core/money.js';

describe('buildLineItems', () => {
  it('creates one line per subscription with computed amount', () => {
    const items = buildLineItems([
      { planName: 'WP Care Standard', amountCents: 9900 },
      { planName: 'WP Care Pro', amountCents: 19900, quantity: 2 },
    ]);
    expect(items).toEqual([
      { description: 'WP Care Standard', quantity: 1, unitAmountCents: 9900, amountCents: 9900 },
      { description: 'WP Care Pro', quantity: 2, unitAmountCents: 19900, amountCents: 39800 },
    ]);
  });

  it('defaults quantity to 1', () => {
    const [item] = buildLineItems([{ planName: 'X', amountCents: 500 }]);
    expect(item?.quantity).toBe(1);
  });
});

describe('calcTotals', () => {
  it('sums line items with no tax by default', () => {
    const totals = calcTotals([
      { description: 'a', quantity: 1, unitAmountCents: 9900, amountCents: 9900 },
      { description: 'b', quantity: 1, unitAmountCents: 100, amountCents: 100 },
    ]);
    expect(totals).toEqual({ subtotalCents: 10000, taxCents: 0, totalCents: 10000 });
  });

  it('applies a tax rate and rounds to the nearest cent', () => {
    const totals = calcTotals(
      [{ description: 'a', quantity: 1, unitAmountCents: 9900, amountCents: 9900 }],
      0.08,
    );
    expect(totals.taxCents).toBe(792); // 9900 * 0.08 = 792
    expect(totals.totalCents).toBe(10692);
  });

  it('handles an empty invoice', () => {
    expect(calcTotals([])).toEqual({ subtotalCents: 0, taxCents: 0, totalCents: 0 });
  });
});

describe('generateInvoiceNumber', () => {
  it('formats as INV-YYYYMM-NNNN with zero padding', () => {
    expect(generateInvoiceNumber(new Date('2026-07-16T00:00:00Z'), 7)).toBe('INV-202607-0007');
  });
});

describe('money helpers', () => {
  it('taxOn returns 0 for non-positive rates', () => {
    expect(taxOn(10000, 0)).toBe(0);
    expect(taxOn(10000, -1)).toBe(0);
  });

  it('prorates a partial period', () => {
    expect(prorate(3000, 15, 30)).toBe(1500);
    expect(prorate(3000, 30, 30)).toBe(3000);
    expect(prorate(3000, 0, 30)).toBe(0);
  });

  it('formats money from cents', () => {
    expect(formatMoney(9900, 'usd')).toBe('$99.00');
  });
});
