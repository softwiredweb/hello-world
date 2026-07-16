# --- Stage 1: build backend + web app ---
FROM node:20-slim AS build
WORKDIR /app

# OpenSSL is needed by Prisma's query engine.
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Install backend deps (incl. dev deps for tsc / prisma).
COPY package.json package-lock.json ./
RUN npm ci

# Generate the Prisma client and build the backend.
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# Build the web app.
COPY web/package.json web/package-lock.json ./web/
RUN npm --prefix web ci
COPY web ./web
RUN npm --prefix web run build

# --- Stage 2: runtime ---
FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Copy the built app and its dependencies (node_modules includes the generated
# Prisma client and the prisma CLI used for `migrate deploy` at startup).
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/web/dist ./web/dist
COPY --from=build /app/prisma ./prisma
COPY package.json ./
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

EXPOSE 3000
# Applies pending DB migrations, then starts the server.
ENTRYPOINT ["./docker-entrypoint.sh"]
