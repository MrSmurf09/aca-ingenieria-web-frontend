# ADR 0002: The frontend sends Accept-Language from the active language

> 🇬🇧 **English** · [🇪🇸 Español](./0002-accept-language-from-i18next.es.md)

Status: accepted · Date: 2026-10-29

## Context

The backend translates error messages from `Accept-Language` (`base-nestjs-ts` ADR 0002). The browser's own header follows the OS, so a Spanish UI on an English OS got English errors.

## Decision

A request interceptor sets `Accept-Language` on every call from the active i18next language (`toSupportedLanguage(i18n.language)`), unless the caller already set one.

## Consequences

Backend errors match the language the UI shows, including on public routes. A new UI language must be one the backend supports, or it falls back to English.

## Alternatives considered

Rely on the browser header: rejected, it ignores the in-app switcher.

## Where to look

- `shared/lib/infrastructure/external-api.infrastructure.ts`
- `shared/translations/languages.const.ts`
