# ADR 0001: The catalog screens edit labels, never keys

> 🇬🇧 **English** · [🇪🇸 Español](./0001-catalog-screens-never-edit-keys.es.md)

Status: accepted · Date: 2026-10-29

## Context

The backend creates modules and permissions only in the database (`base-nestjs-ts` ADR 0001). The admin screens under `/admin/catalog` show them to people who are not developers.

## Decision

The Permissions tab is read-only. A module can only change its label, icon and group. The UI never shows or edits a key, route, sort order or parent, and has no create or deactivate action. Forms show only fields the client understands.

## Consequences

Nobody can break a permission check from a screen. A new module still needs a developer and a migration. Screens must not render technical keys as if they were names.

## Alternatives considered

Full CRUD for modules in the UI: rejected by the backend decision above.

## Where to look

- `pages/admin` catalog screens
- `base-nestjs-ts` ADR 0001
