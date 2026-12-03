FROM node:24-alpine AS base
WORKDIR /app/apps/api
FROM base AS deps
COPY apps/api/package.json ./package.json
COPY apps/api/package-lock.json ./package-lock.json
RUN npm ci
FROM deps AS build
COPY apps/api ./
RUN DATABASE_URL='mongodb://senda:senda_dev_only@localhost:27017/senda?authSource=senda&replicaSet=rs0' npm run prisma:generate \
    && npm run build
FROM base AS prod-deps
COPY apps/api/package.json ./package.json
COPY apps/api/package-lock.json ./package-lock.json
RUN npm ci --omit=dev --omit=peer
FROM base AS runner
ENV NODE_ENV=production
COPY --from=prod-deps /app/apps/api/node_modules ./node_modules
COPY --from=build /app/apps/api/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/package.json ./package.json
EXPOSE 3333
CMD ["node", "dist/main.js"]
