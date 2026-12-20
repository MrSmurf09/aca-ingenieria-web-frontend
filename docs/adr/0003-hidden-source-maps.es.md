# ADR 0003: Los source maps de producción son ocultos y nunca se publican

> [🇬🇧 English](./0003-hidden-source-maps.md) · 🇪🇸 **Español**

<!-- synced-with: docs/adr/0003-hidden-source-maps.md @ e9c50bc8037d2c5dc29b8d43f6a7942ce1ddec02 -->

Estado: aceptada · Fecha: 2026-10-29

## Contexto

Los stack traces legibles en Sentry necesitan source maps, pero servirlos expone el código fuente original a cualquiera.

## Decisión

El build usa `sourcemap: 'hidden'` (el bundle no lleva `sourceMappingURL`). Cuando `SENTRY_AUTH_TOKEN` está definido los mapas se suben a Sentry; se hayan subido o no, todo `.map` se borra de `dist` como último paso del build.

## Consecuencias

Los traces de producción siguen siendo legibles sin exponer el código. El token es un secreto de build, nunca con prefijo `VITE_`. Un build sin el token funciona y no publica mapas.

## Alternativas consideradas

Source maps públicos: descartado, exponen el código. Sin source maps: descartado, los traces quedarían minificados.

## Dónde mirar

- `vite.config.ts` (`build.sourcemap`)
- `build/source-maps.ts`
