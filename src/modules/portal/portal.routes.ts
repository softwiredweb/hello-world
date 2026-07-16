import { Router } from 'express';
import { prisma } from '../../db.js';
import { asyncHandler, badRequest, notFound } from '../../core/http.js';
import { isStripeConfigured } from '../../config.js';
import { createBillingPortalSession } from '../payments/stripe.service.js';

export const portalRouter = Router();

/**
 * Client-facing account management. Every route here is scoped to the logged-in
 * client's own `clientId` (enforced by `requireClient`), so a client can never
 * read another client's data.
 */

/** The logged-in client's account details. */
portalRouter.get(
  '/account',
  asyncHandler(async (req, res) => {
    const clientId = req.user!.clientId!;
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: {
        id: true,
        name: true,
        email: true,
        companyName: true,
        status: true,
        stripeCustomerId: true,
      },
    });
    if (!client) throw notFound('Account not found');
    res.json({ ...client, billingConnected: Boolean(client.stripeCustomerId) });
  }),
);

/** The logged-in client's subscriptions. */
portalRouter.get(
  '/subscriptions',
  asyncHandler(async (req, res) => {
    const subs = await prisma.subscription.findMany({
      where: { clientId: req.user!.clientId! },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(subs);
  }),
);

/** The logged-in client's invoices. */
portalRouter.get(
  '/invoices',
  asyncHandler(async (req, res) => {
    const invoices = await prisma.invoice.findMany({
      where: { clientId: req.user!.clientId! },
      include: { lineItems: true },
      orderBy: { issueDate: 'desc' },
    });
    res.json(invoices);
  }),
);

/**
 * Start a Stripe Customer Portal session and return its URL. The client is
 * redirected there to manage cards, view invoices, and cancel.
 */
portalRouter.post(
  '/billing-portal',
  asyncHandler(async (req, res) => {
    if (!isStripeConfigured()) throw badRequest('Billing portal is not available yet.');
    const client = await prisma.client.findUnique({ where: { id: req.user!.clientId! } });
    if (!client?.stripeCustomerId) {
      throw badRequest('Your billing account is not set up yet. Please contact support.');
    }
    const origin = `${req.protocol}://${req.get('host')}`;
    const url = await createBillingPortalSession({
      customerId: client.stripeCustomerId,
      returnUrl: `${origin}/portal`,
    });
    res.json({ url });
  }),
);
