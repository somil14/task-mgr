# ---------- build ----------
  FROM node:20-alpine AS build
  WORKDIR /app
  COPY . .
  RUN corepack enable && corepack prepare pnpm@10.17.0 --activate
  RUN pnpm install --frozen-lockfile
  RUN pnpm nx build api

  # ---------- runtime ----------
  FROM node:20-alpine
  WORKDIR /app
  ENV NODE_ENV=production
  # copy only the built api dist
  COPY --from=build /app/dist/apps/api ./dist
  # if Nx produced in a different path (standalone layout), use:
  # COPY --from=build /app/dist/api ./dist
  COPY api/.env ./.env
  COPY package.json pnpm-lock.yaml ./
  RUN corepack enable && corepack prepare pnpm@10.17.0 --activate \
   && pnpm install --prod --frozen-lockfile
  EXPOSE 3000
  CMD ["node", "dist/main.js"]
