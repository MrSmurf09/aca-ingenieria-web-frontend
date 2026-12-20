# ADR 0001: Las pantallas de catálogo editan etiquetas, nunca claves

> [🇬🇧 English](./0001-catalog-screens-never-edit-keys.md) · 🇪🇸 **Español**

<!-- synced-with: docs/adr/0001-catalog-screens-never-edit-keys.md @ e9c50bc8037d2c5dc29b8d43f6a7942ce1ddec02 -->

Estado: aceptada · Fecha: 2026-10-29

## Contexto

El backend crea módulos y permisos solo en la base de datos (ADR 0001 de `base-nestjs-ts`). Las pantallas de administración en `/admin/catalog` los muestran a personas que no son desarrolladoras.

## Decisión

La pestaña de permisos es de solo lectura. Un módulo solo puede cambiar su etiqueta, icono y grupo. La UI nunca muestra ni edita una clave, ruta, orden o padre, y no tiene acciones de crear ni desactivar. Los formularios muestran solo campos que el cliente entiende.

## Consecuencias

Nadie puede romper una verificación de permisos desde una pantalla. Un módulo nuevo sigue necesitando a un desarrollador y una migración. Las pantallas no deben mostrar claves técnicas como si fueran nombres.

## Alternativas consideradas

CRUD completo de módulos en la UI: descartado por la decisión del backend.

## Dónde mirar

- `pages/admin` catalog screens
- `base-nestjs-ts` ADR 0001
