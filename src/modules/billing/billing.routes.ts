import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { asyncHandler, notFound } from '../../core/http.js';
import { generateInvoiceForClient, runMonthlyBilling } from './billing.service.js';

export const billingRouter = Router();

/** List invoices, optionally filtered by client. */
billingRouter.get(
  '/invoices',
  asyncHandler(async (req, res) => {
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : undefined;
    const invoices = await prisma.invoice.findMany({
      where: clientId ? { clientId } : undefined,
      include: { lineItems: true, client: true },
      orderBy: { issueDate: 'desc' },
    });
    res.json(invoices);
  }),
);

billingRouter.get(
  '/invoices/:id',
  asyncHandler(async (req, res) => {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: { lineItems: true, client: true, payments: true },
    });
    if (!invoice) throw notFound('Invoice not found');
    res.json(invoice);
  }),
);

/** Generate a draft invoice for one client from their active subscriptions. */
billingRouter.post(
  '/invoices/generate',
  asyncHandler(async (req, res) => {
    const { clientId } = z.object({ clientId: z.string().min(1) }).parse(req.body);
    const invoiceId = await generateInvoiceForClient(clientId);
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { lineItems: true },
    });
    res.status(201).json(invoice);
  }),
);

/** Run the monthly billing cycle for all active clients. */
billingRouter.post(
  '/run-monthly',
  asyncHandler(async (_req, res) => {
    const result = await runMonthlyBilling();
    res.json(result);
  }),
);
