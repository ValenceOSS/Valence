# syntax=docker/dockerfile:1

# Valence Labs is a static site with no need of the root Dockerfile's server or transcoder, so it
# has its own Dockerfile for Railway to be pointed at, the same way as the landing page's.

FROM node:24.21.0-bookworm-slim AS build
WORKDIR /build
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY patches ./patches
COPY tsconfig.base.json tsconfig.json tsconfig.paths.json ./
COPY packages ./packages
COPY apps ./apps
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @valence/labs build

FROM node:24.21.0-bookworm-slim AS runtime
WORKDIR /app
RUN npm install --global serve@14.2.6
COPY --from=build /build/apps/labs/dist ./dist
# Every page of the site is after a # in the address, so serve needs no fallback to index.html.
COPY apps/labs/serve.json ./serve.json

ENV PORT=8080
EXPOSE 8080

CMD ["sh", "-c", "serve dist -c ../serve.json -l ${PORT:-3000}"]
