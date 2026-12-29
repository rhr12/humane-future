# Multi-architecture: builds natively on ARM64 (Apple silicon) and x86-64.
ARG NODE_IMAGE=node:24-trixie-slim

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund

FROM deps AS build
COPY . .
RUN npm run build

FROM deps AS runtime-deps
RUN npm prune --omit=dev --no-audit --no-fund && rm -rf node_modules/@next/swc-*

# Programs shared by the private containers: PostgreSQL client and PDF renderer.
FROM ${NODE_IMAGE} AS private-base
RUN apt-get update \
 && apt-get install -y --no-install-recommends postgresql-client-17 poppler-utils \
 && rm -rf /var/lib/apt/lists/*

# Migrations, backups and scheduled jobs.
FROM private-base AS tools
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data BACKUP_DIR=/backups
COPY --from=runtime-deps /app/node_modules ./node_modules
COPY --from=build /app/src ./src
COPY package.json package-lock.json prisma.config.ts tsconfig.json ./
COPY prisma ./prisma
COPY scripts ./scripts
RUN mkdir -p /data/public /data/private /backups && chown -R node:node /data /backups
USER node
CMD ["node_modules/.bin/tsx", "scripts/jobs.ts"]

# The private admin site.
FROM private-base AS admin
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 SITE_MODE=admin DATA_DIR=/data BACKUP_DIR=/backups
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --chown=node:node public ./public
RUN mkdir -p /data/public /data/private /backups .next/cache && chown -R node:node /data /backups .next/cache
USER node
EXPOSE 3000
CMD ["node", "server.js"]

# The public site as plain files. Everything that belongs to the admin area is deleted
# before this build starts, so none of it can be in the result.
FROM deps AS static-build
COPY . .
RUN npx prisma generate && node scripts/static/prepare-tree.mjs && NEXT_PUBLIC_STATIC_SITE=1 npx next build

FROM ${NODE_IMAGE} AS exporter
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 SITE_MODE=public DATA_DIR=/data
COPY --from=static-build --chown=node:node /app/.next/standalone ./
COPY --from=static-build --chown=node:node /app/.next/static ./.next/static
COPY --from=static-build --chown=node:node /app/scripts/static/export.mjs /app/scripts/static/worker.js ./
COPY --chown=node:node public ./public
RUN mkdir -p /data/public .next/cache && chown -R node:node /data .next/cache
USER node
CMD ["node", "export.mjs", "/site/build"]

# The public site: no database client, no PDF tools, no private files.
FROM ${NODE_IMAGE} AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 SITE_MODE=public DATA_DIR=/data
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --chown=node:node public ./public
RUN mkdir -p /data/public .next/cache && chown -R node:node /data .next/cache
USER node
EXPOSE 3000
CMD ["node", "server.js"]
