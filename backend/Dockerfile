# ---------- base ----------
FROM node:20-alpine AS base
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package*.json ./

# ---------- dev (usado pelo docker-compose, código montado como volume) ----------
FROM base AS dev
RUN npm ci
EXPOSE 4000
CMD ["npm", "run", "dev"]

# ---------- build ----------
FROM base AS build
RUN npm ci
COPY --chown=node:node tsconfig.json ./
COPY --chown=node:node src ./src
RUN npm run build

# ---------- prod ----------
FROM node:20-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/package*.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 4000
CMD ["node", "dist/server.js"]
