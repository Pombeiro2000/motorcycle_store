# ---------- base ----------
FROM node:20-alpine AS base
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package*.json prisma.config.ts ./
COPY --chown=node:node prisma ./prisma

# ---------- dev (usado pelo docker-compose, código montado como volume) ----------
FROM base AS dev
RUN npm ci
EXPOSE 4000
# O seed só preenche o catálogo se estiver vazio
CMD ["sh", "-c", "npx prisma generate && npx prisma migrate deploy && npm run db:seed && npm run dev"]

# ---------- build ----------
FROM base AS build
RUN npm ci
COPY --chown=node:node tsconfig.json ./
COPY --chown=node:node src ./src
RUN npx prisma generate && npm run build

# ---------- prod ----------
FROM node:20-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/package*.json /app/prisma.config.ts ./
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
# Cliente Prisma gerado (usado pelo seed)
COPY --from=build --chown=node:node /app/src/generated ./src/generated
USER node
EXPOSE 4000
# Aplica migrações, preenche o catálogo se estiver vazio e arranca a API
CMD ["sh", "-c", "npx prisma migrate deploy && npx tsx prisma/seed.ts && node dist/server.js"]
