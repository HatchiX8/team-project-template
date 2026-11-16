# syntax=docker/dockerfile:1

FROM node:24.22.3-bookworm-slim AS builder
WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g npm@11.19.1

COPY package.json package-lock.json .npmrc ./
COPY apps/web/package.json apps/web/package.json
COPY apps/server/package.json apps/server/package.json
RUN npm ci

COPY apps/server apps/server
WORKDIR /app/apps/server
# prisma.config.ts 在非 development 會檢查 DATABASE_URL；generate 不連線，僅通過設定載入。
RUN NODE_ENV=production DATABASE_URL="mysql://build:build@127.0.0.1:3306/build" npx prisma generate
WORKDIR /app
RUN npm run build --workspace @replace-me-team-project/server

FROM node:24.22.3-bookworm-slim AS runner
WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g npm@11.19.1

ENV NODE_ENV=production
ENV PORT=3001
ENV TZ=Asia/Taipei

COPY package.json package-lock.json .npmrc ./
COPY apps/web/package.json apps/web/package.json
COPY apps/server/package.json apps/server/package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/server/prisma ./apps/server/prisma
COPY --from=builder /app/apps/server/prisma.config.ts ./apps/server/prisma.config.ts
COPY --from=builder /app/apps/server/src/config ./apps/server/src/config
COPY --from=builder /app/apps/server/package.json ./apps/server/package.json

WORKDIR /app/apps/server
EXPOSE 3001
CMD ["node", "dist/index.js"]
