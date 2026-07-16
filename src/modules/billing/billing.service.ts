import { prisma } from '../../db.js';
import { config } from '../../config.js';
import { HttpError } from '../../core/http.js';
import { buildLineItems, calcTotals, generateInvoiceNumber } from './billing.logic.js';

/**
 * Generate a draft invoice for a client from their active subscriptions.
 * This is the local record of what is owed; Stripe (when used) charges via its
 * own subscription invoices, and webhooks reconcile status back here.
 */
export async function generateInvoiceForClient(clientId: string): Promise<string> {
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: { subscriptions: { where: { status: 'ACTIVE' }, include: { plan: true } } },
  });
  if (!client) throw new HttpError(404, 'Client not found');
  if (client.subscriptions.length === 0) {
    throw new HttpError(400, 'Client has no active subscriptions to bill.');
  }

  const lineItems = buildLineItems(
    client.subscriptions.map((sub) => ({
      planName: sub.plan.name,
      amountCents: sub.plan.amountCents,
    })),
  );
  const totals = calcTotals(lineItems, config.defaultTaxRate);

  const now = new Date();
  // Sequence = count of invoices already created this month + 1.
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const countThisMonth = await prisma.invoice.count({ where: { issueDate: { gte: monthStart } } });
  const number = generateInvoiceNumber(now, countThisMonth + 1);

  const invoice = await prisma.invoice.create({
    data: {
      number,
      clientId: client.id,
      currency: client.subscriptions[0]?.plan.currency ?? config.defaultCurrency,
      subtotalCents: totals.subtotalCents,
      taxCents: totals.taxCents,
      totalCents: totals.totalCents,
      lineItems: { create: lineItems },
    },
  });
  return invoice.id;
}

/**
 * Run a billing cycle across every client with active subscriptions.
 * Returns the ids of invoices created. Intended to be called from a scheduled
 * job (e.g. monthly).
 */
export async function runMonthlyBilling(): Promise<{ invoiceIds: string[]; errors: string[] }> {
  const clients = await prisma.client.findMany({
    where: { status: 'ACTIVE', subscriptions: { some: { status: 'ACTIVE' } } },
    select: { id: true },
  });

  const invoiceIds: string[] = [];
  const errors: string[] = [];
  for (const { id } of clients) {
    try {
      invoiceIds.push(await generateInvoiceForClient(id));
    } catch (err) {
      errors.push(`${id}: ${(err as Error).message}`);
    }
  }
  return { invoiceIds, errors };
}
