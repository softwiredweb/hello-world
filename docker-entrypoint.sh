#!/bin/sh
set -e

# Apply any pending database migrations before the app starts.
echo "Running database migrations…"
npx prisma migrate deploy

# Optionally seed on first boot when SEED_ON_START=true (creates the admin login).
# Safe to leave on: the seed is idempotent (upserts / find-or-create).
if [ "$SEED_ON_START" = "true" ]; then
  echo "Seeding initial data…"
  npx tsx prisma/seed.ts || echo "Seed skipped."
fi

echo "Starting server…"
exec node dist/index.js
