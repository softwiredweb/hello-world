import { Router } from 'express';
import type Stripe from 'stripe';
import { prisma } from '../../db.js';
import { logger } from '../../core/logger.js';
import { asyncHandler } from '../../core/http.js';
import { constructWebhookEvent } from './stripe.service.js';

export const webhooksRouter = Router();

/**
 * Stripe webhook receiver. Stripe signature verification requires the raw
 * request body, so this route uses express.raw rather than the JSON parser.
 *
 * Events are recorded in WebhookEvent for idempotency — a redelivered event id
 * is acknowledged but not reprocessed.
 */
// Raw body parsing is applied by the module (bodyParser: 'raw') so Stripe
// signature verification sees the unmodified payload.
webhooksRouter.post(
  '/stripe',
  asyncHandler(async (req, res) => {
    const signature = req.header('stripe-signature') ?? '';
    let event: Stripe.Event;
    try {
      event = constructWebhookEvent(req.body as Buffer, signature);
    } catch (err) {
      logger.warn('Stripe webhook signature verification failed', {
        error: (err as Error).message,
      });
      res.status(400).json({ error: 'Invalid signature' });
      return;
    }

    // Idempotency: skip events we've already handled.
    const already = await prisma.webhookEvent.findUnique({ where: { stripeEventId: event.id } });
    if (already) {
      res.json({ received: true, duplicate: true });
      return;
    }

    await handleEvent(event);

    await prisma.webhookEvent.create({ data: { stripeEventId: event.id, type: event.type } });
    res.json({ received: true });
  }),
);

async function handleEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'invoice.paid': {
      const inv = event.data.object as Stripe.Invoice;
      await syncInvoiceStatus(inv, 'PAID');
      break;
    }
    case 'invoice.payment_failed': {
      const inv = event.data.object as Stripe.Invoice;
      await syncInvoiceStatus(inv, 'OPEN');
      if (inv.subscription) {
        await prisma.subscription.updateMany({
          where: { stripeSubscriptionId: String(inv.subscription) },
          data: { status: 'PAST_DUE' },
        });
      }
      break;
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      await prisma.subscription.updateMany({
        where: { stripeSubscriptionId: sub.id },
        data: { status: 'CANCELED' },
      });
      break;
    }
    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription;
      await prisma.subscription.updateMany({
        where: { stripeSubscriptionId: sub.id },
        data: {
          currentPeriodStart: new Date(sub.current_period_start * 1000),
          currentPeriodEnd: new Date(sub.current_period_end * 1000),
          cancelAtPeriodEnd: sub.cancel_at_period_end,
        },
      });
      break;
    }
    default:
      logger.info('Unhandled Stripe event', { type: event.type });
  }
}

async function syncInvoiceStatus(
  stripeInvoice: Stripe.Invoice,
  status: 'PAID' | 'OPEN',
): Promise<void> {
  if (!stripeInvoice.id) return;
  await prisma.invoice.updateMany({
    where: { stripeInvoiceId: stripeInvoice.id },
    data: { status },
  });
}
