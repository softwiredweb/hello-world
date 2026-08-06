import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/core/auth/password.js';

const prisma = new PrismaClient();

const ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL ?? 'admin@softwired.com').toLowerCase();
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'changeme123';

/** Seeds a couple of plans and a sample client so the dashboard isn't empty. */
async function main(): Promise<void> {
  // Plan.name is not unique, so find-or-create rather than upsert.
  let standard = await prisma.plan.findFirst({
    where: { name: 'WordPress Care — Standard' },
  });
  if (!standard) {
    standard = await prisma.plan.create({
      data: {
        name: 'WordPress Care — Standard',
        amountCents: 9900,
        description: 'Monthly WP maintenance, updates, backups.',
      },
    });
  }

  const proExists = await prisma.plan.findFirst({ where: { name: 'WordPress Care — Pro' } });
  if (!proExists) {
    await prisma.plan.create({
      data: {
        name: 'WordPress Care — Pro',
        amountCents: 24900,
        description: 'Everything in Standard plus priority support and monthly reporting.',
      },
    });
  }

  const client = await prisma.client.upsert({
    where: { email: 'sample@client.com' },
    update: {},
    create: { name: 'Sample Client', email: 'sample@client.com', companyName: 'Acme Co.' },
  });

  const hasSub = await prisma.subscription.findFirst({ where: { clientId: client.id } });
  if (!hasSub) {
    await prisma.subscription.create({ data: { clientId: client.id, planId: standard.id } });
  }

  // Admin login.
  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: { email: ADMIN_EMAIL, role: 'ADMIN', passwordHash: hashPassword(ADMIN_PASSWORD) },
  });

  // A ready-to-use client login for the sample client (password: client1234).
  await prisma.user.upsert({
    where: { email: client.email },
    update: {},
    create: {
      email: client.email,
      role: 'CLIENT',
      clientId: client.id,
      passwordHash: hashPassword('client1234'),
    },
  });

  console.log('Seeded plans, client, subscription, and logins.');
  console.log(`  Admin:  ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log(`  Client: ${client.email} / client1234`);
  console.log('  ** Change these passwords before deploying. **');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
