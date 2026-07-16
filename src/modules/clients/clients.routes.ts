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
