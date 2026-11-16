# syntax=docker/dockerfile:1

FROM node:24.22.3-bookworm-slim AS builder
WORKDIR /app

RUN npm install -g npm@11.19.1

COPY package.json package-lock.json .npmrc ./
COPY apps/web/package.json apps/web/package.json
COPY apps/server/package.json apps/server/package.json
RUN npm ci

COPY apps/web apps/web
ENV NODE_ENV=production
RUN npm run build --workspace @replace-me-team-project/web

FROM node:24.22.3-bookworm-slim AS runner
WORKDIR /app

RUN npm install -g npm@11.19.1

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV TZ=Asia/Taipei

COPY package.json package-lock.json .npmrc ./
COPY apps/web/package.json apps/web/package.json
COPY apps/server/package.json apps/server/package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/web ./apps/web

WORKDIR /app/apps/web
EXPOSE 3000
CMD ["npm", "run", "start"]
