import { taxOn } from '../../core/money.js';

/** A single line on an invoice, before persistence. */
export interface DraftLineItem {
  description: string;
  quantity: number;
  unitAmountCents: number;
  amountCents: number;
}

export interface InvoiceTotals {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
}

/** Input describing one active subscription to bill in a run. */
export interface BillableSubscription {
  planName: string;
  amountCents: number;
  quantity?: number;
}

/**
 * Build invoice line items from a set of subscriptions being billed together.
 * Pure — no DB, no Stripe — so it is trivial to unit-test.
 */
export function buildLineItems(subscriptions: BillableSubscription[]): DraftLineItem[] {
  return subscriptions.map((sub) => {
    const quantity = sub.quantity ?? 1;
    return {
      description: sub.planName,
      quantity,
      unitAmountCents: sub.amountCents,
      amountCents: sub.amountCents * quantity,
    };
  });
}

/**
 * Sum line items and apply a tax rate to produce invoice totals.
 *
 * @param taxRate decimal rate, e.g. 0.08 for 8%.
 */
export function calcTotals(lineItems: DraftLineItem[], taxRate = 0): InvoiceTotals {
  const subtotalCents = lineItems.reduce((sum, li) => sum + li.amountCents, 0);
  const taxCents = taxOn(subtotalCents, taxRate);
  return {
    subtotalCents,
    taxCents,
    totalCents: subtotalCents + taxCents,
  };
}

/**
 * Generate a sequential, human-readable invoice number.
 * Format: INV-YYYYMM-NNNN (zero-padded sequence within the month).
 */
export function generateInvoiceNumber(date: Date, sequence: number): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const seq = String(sequence).padStart(4, '0');
  return `INV-${year}${month}-${seq}`;
}
