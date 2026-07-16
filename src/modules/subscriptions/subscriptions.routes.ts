import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { isStripeConfigured } from '../../config.js';
import { asyncHandler, badRequest, notFound } from '../../core/http.js';
import { createSubscription, ensureCustomer } from '../payments/stripe.service.js';

export const subscriptionsRouter = Router();

const createSchema = z.object({
  clientId: z.string().min(1),
  planId: z.string().min(1),
  /** If true and Stripe is configured, also create a live Stripe subscription. */
  syncStripe: z.boolean().optional(),
});

subscriptionsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const subs = await prisma.subscription.findMany({
      include: { client: true, plan: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(subs);
  }),
);

subscriptionsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const { clientId, planId, syncStripe } = createSchema.parse(req.body);

    const [client, plan] = await Promise.all([
      prisma.client.findUnique({ where: { id: clientId } }),
      prisma.plan.findUnique({ where: { id: planId } }),
    ]);
    if (!client) throw notFound('Client not found');
    if (!plan) throw notFound('Plan not found');

    let stripeSubscriptionId: string | null = null;
    let currentPeriodStart: Date | null = null;
    let currentPeriodEnd: Date | null = null;

    if (syncStripe) {
      if (!isStripeConfigured()) throw badRequest('Stripe is not configured.');
      if (!plan.stripePriceId) {
        throw badRequest('Plan is not synced to Stripe. POST /api/plans/:id/sync-stripe first.');
      }
      const customerId = await ensureCustomer({
        email: client.email,
        name: client.name,
        existingCustomerId: client.stripeCustomerId,
      });
      if (!client.stripeCustomerId) {
        await prisma.client.update({
          where: { id: client.id },
          data: { stripeCustomerId: customerId },
        });
      }
      const stripeSub = await createSubscription({ customerId, priceId: plan.stripePriceId });
      stripeSubscriptionId = stripeSub.id;
      currentPeriodStart = new Date(stripeSub.current_period_start * 1000);
      currentPeriodEnd = new Date(stripeSub.current_period_end * 1000);
    }

    const subscription = await prisma.subscription.create({
      data: {
        clientId,
        planId,
        stripeSubscriptionId,
        currentPeriodStart,
        currentPeriodEnd,
      },
      include: { client: true, plan: true },
    });
    res.status(201).json(subscription);
  }),
);

subscriptionsRouter.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const sub = await prisma.subscription.findUnique({ where: { id: req.params.id } });
    if (!sub) throw notFound('Subscription not found');
    const updated = await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: 'CANCELED', cancelAtPeriodEnd: true },
    });
    res.json(updated);
  }),
);
