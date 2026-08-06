import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { asyncHandler, notFound } from '../../core/http.js';
import { isStripeConfigured } from '../../config.js';
import { ensureCustomer } from '../payments/stripe.service.js';

export const clientsRouter = Router();

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  companyName: z.string().optional(),
  notes: z.string().optional(),
});

const updateSchema = createSchema.partial().extend({
  status: z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED']).optional(),
});

clientsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const clients = await prisma.client.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(clients);
  }),
);

clientsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const client = await prisma.client.findUnique({
      where: { id: req.params.id },
      include: { subscriptions: { include: { plan: true } }, invoices: true },
    });
    if (!client) throw notFound('Client not found');
    res.json(client);
  }),
);

clientsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const client = await prisma.client.create({ data });
    res.status(201).json(client);
  }),
);

clientsRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = updateSchema.parse(req.body);
    const client = await prisma.client.update({ where: { id: req.params.id }, data });
    res.json(client);
  }),
);

/** Create/link a Stripe Customer for this client. */
clientsRouter.post(
  '/:id/sync-stripe',
  asyncHandler(async (req, res) => {
    const client = await prisma.client.findUnique({ where: { id: req.params.id } });
    if (!client) throw notFound('Client not found');
    if (!isStripeConfigured()) {
      res.status(503).json({ error: 'Stripe is not configured.' });
      return;
    }
    const stripeCustomerId = await ensureCustomer({
      email: client.email,
      name: client.name,
      existingCustomerId: client.stripeCustomerId,
    });
    const updated = await prisma.client.update({
      where: { id: client.id },
      data: { stripeCustomerId },
    });
    res.json(updated);
  }),
);

/**
 * Create (or re-issue) a portal login invite for a client. Returns a
 * set-password link the admin can send to the client. No email service is
 * required — copy the link and send it however you like.
 */
clientsRouter.post(
  '/:id/invite',
  asyncHandler(async (req, res) => {
    const client = await prisma.client.findUnique({
      where: { id: req.params.id },
      include: { user: true },
    });
    if (!client) throw notFound('Client not found');

    const token = randomBytes(24).toString('hex');
    const inviteExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    if (client.user) {
      await prisma.user.update({
        where: { id: client.user.id },
        data: { inviteToken: token, inviteExpiresAt },
      });
    } else {
      await prisma.user.create({
        data: {
          email: client.email.toLowerCase(),
          role: 'CLIENT',
          clientId: client.id,
          inviteToken: token,
          inviteExpiresAt,
        },
      });
    }

    res.status(201).json({
      inviteUrl: `/accept-invite?token=${token}`,
      expiresAt: inviteExpiresAt,
    });
  }),
);
