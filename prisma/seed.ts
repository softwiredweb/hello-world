import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

  console.log('Seeded plans, client, and subscription.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
