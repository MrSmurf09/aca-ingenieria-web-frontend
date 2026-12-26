# syntax=docker/dockerfile:1@sha256:4edf897a3ffa55b89f906fc8cc78afdb3f1834cc9c7083565e611a8a7d5fe99e
#
# Production image: Bun build -> Caddy static runtime on 8080.
# Dockerfile.dev is the local-development image (hot reload, devDependencies
# kept at runtime) — this one is the minimal, non-root, service-image
# counterpart per politicas/docker.

FROM --platform=$BUILDPLATFORM oven/bun:1.4.4-alpine@sha256:4cf82f5686b196504fe119db3fcd9185b191f82ece82c40680e597228ec6070a AS build

WORKDIR /app

ENV BUN_INSTALL_CACHE_DIR=/var/cache/bun

COPY src/package.json src/bun.lock ./

RUN --mount=type=cache,target=/var/cache/bun bun install --frozen-lockfile

COPY src/ .

# Vite inlines VITE_* at build time and .dockerignore drops every .env file, so the deploy passes them as build args
# (docker build --build-arg VITE_API_URL=https://app.example.com). VITE_API_URL is required by the app at start.
ARG VITE_API_URL
ARG VITE_API=/api/v1
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_API=$VITE_API

RUN bun run build

FROM caddy:2.11.9-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build --chown=65534:65534 /app/dist /srv

USER 65534:65534

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["wget", "--quiet", "--spider", "http://127.0.0.1:8080/"]
