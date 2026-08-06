import { Router } from 'express';
import { prisma } from '../../db.js';
import { asyncHandler } from '../../core/http.js';

export const reportingRouter = Router();

/**
 * High-level business metrics. This module is intentionally read-only and
 * self-contained — a template for future reports (churn, aging, per-plan
 * breakdowns): add a route here or spin up a new module.
 */
reportingRouter.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    const [activeSubs, clients, paidAgg, openAgg] = await Promise.all([
      prisma.subscription.findMany({
        where: { status: 'ACTIVE' },
        include: { plan: true },
      }),
      prisma.client.count({ where: { status: 'ACTIVE' } }),
      prisma.invoice.aggregate({ where: { status: 'PAID' }, _sum: { totalCents: true } }),
      prisma.invoice.aggregate({ where: { status: 'OPEN' }, _sum: { totalCents: true } }),
    ]);

    // Monthly Recurring Revenue: normalize yearly plans to a monthly figure.
    const mrrCents = activeSubs.reduce((sum, sub) => {
      const monthly =
        sub.plan.interval === 'YEAR' ? Math.round(sub.plan.amountCents / 12) : sub.plan.amountCents;
      return sum + monthly;
    }, 0);

    res.json({
      activeClients: clients,
      activeSubscriptions: activeSubs.length,
      mrrCents,
      arrCents: mrrCents * 12,
      collectedCents: paidAgg._sum.totalCents ?? 0,
      outstandingCents: openAgg._sum.totalCents ?? 0,
    });
  }),
);

/** Revenue grouped by plan, useful for spotting the most valuable offerings. */
reportingRouter.get(
  '/by-plan',
  asyncHandler(async (_req, res) => {
    const plans = await prisma.plan.findMany({
      include: { subscriptions: { where: { status: 'ACTIVE' } } },
    });
    const rows = plans.map((plan) => ({
      planId: plan.id,
      planName: plan.name,
      activeSubscriptions: plan.subscriptions.length,
      monthlyRevenueCents:
        (plan.interval === 'YEAR' ? Math.round(plan.amountCents / 12) : plan.amountCents) *
        plan.subscriptions.length,
    }));
    res.json(rows);
  }),
);
