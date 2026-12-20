# ADR 0003: Production source maps are hidden and never shipped

> 🇬🇧 **English** · [🇪🇸 Español](./0003-hidden-source-maps.es.md)

Status: accepted · Date: 2026-10-29

## Context

Readable stack traces in Sentry need source maps, but serving them exposes the original source to anyone.

## Decision

The build uses `sourcemap: 'hidden'` (the bundle carries no `sourceMappingURL`). When `SENTRY_AUTH_TOKEN` is set the maps are uploaded to Sentry; whether or not they were, every `.map` is deleted from `dist` as the last build step.

## Consequences

Production traces stay readable without exposing source. The token is a build-time secret, never `VITE_`-prefixed. A build without the token still succeeds and ships no maps.

## Alternatives considered

Public source maps: rejected, they expose the source. No source maps: rejected, traces would be minified.

## Where to look

- `vite.config.ts` (`build.sourcemap`)
- `build/source-maps.ts`
