# ADR 0002: El frontend envía Accept-Language según el idioma activo

> [🇬🇧 English](./0002-accept-language-from-i18next.md) · 🇪🇸 **Español**

<!-- synced-with: docs/adr/0002-accept-language-from-i18next.md @ e9c50bc8037d2c5dc29b8d43f6a7942ce1ddec02 -->

Estado: aceptada · Fecha: 2026-10-29

## Contexto

El backend traduce los mensajes de error desde `Accept-Language` (ADR 0002 de `base-nestjs-ts`). La cabecera propia del navegador sigue al SO, así que una UI en español sobre un SO en inglés recibía errores en inglés.

## Decisión

Un interceptor de peticiones fija `Accept-Language` en cada llamada según el idioma activo de i18next (`toSupportedLanguage(i18n.language)`), salvo que quien llama ya lo haya fijado.

## Consecuencias

Los errores del backend coinciden con el idioma que muestra la UI, también en rutas públicas. Un idioma nuevo de la UI debe estar soportado por el backend, o cae a inglés.

## Alternativas consideradas

Confiar en la cabecera del navegador: descartado, ignora el selector de idioma de la app.

## Dónde mirar

- `shared/lib/infrastructure/external-api.infrastructure.ts`
- `shared/translations/languages.const.ts`
