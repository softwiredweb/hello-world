import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { config, isStripeConfigured } from '../../config.js';
import { asyncHandler, notFound } from '../../core/http.js';
import { createPrice } from '../payments/stripe.service.js';

export const plansRouter = Router();

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  amountCents: z.number().int().positive(),
  currency: z.string().length(3).optional(),
  interval: z.enum(['MONTH', 'YEAR']).optional(),
});

plansRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const plans = await prisma.plan.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(plans);
  }),
);

plansRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const plan = await prisma.plan.create({
      data: { ...data, currency: data.currency ?? config.defaultCurrency },
    });
    res.status(201).json(plan);
  }),
);

/** Create a matching recurring Price in Stripe for this plan. */
plansRouter.post(
  '/:id/sync-stripe',
  asyncHandler(async (req, res) => {
    const plan = await prisma.plan.findUnique({ where: { id: req.params.id } });
    if (!plan) throw notFound('Plan not found');
    if (!isStripeConfigured()) {
      res.status(503).json({ error: 'Stripe is not configured.' });
      return;
    }
    if (plan.stripePriceId) {
      res.json(plan);
      return;
    }
    const stripePriceId = await createPrice({
      planName: plan.name,
      amountCents: plan.amountCents,
      currency: plan.currency,
      interval: plan.interval === 'YEAR' ? 'year' : 'month',
    });
    const updated = await prisma.plan.update({
      where: { id: plan.id },
      data: { stripePriceId },
    });
    res.json(updated);
  }),
);
