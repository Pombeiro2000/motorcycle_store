# ---------- dev ----------
FROM node:20-alpine AS dev
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package*.json ./
RUN npm ci
EXPOSE 5173
CMD ["npm", "run", "dev"]

# ---------- build ----------
FROM dev AS build
COPY --chown=node:node . .
RUN npm run build

# ---------- prod (ficheiros estáticos servidos por nginx, /api encaminhado para o backend) ----------
FROM nginx:1.27-alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
