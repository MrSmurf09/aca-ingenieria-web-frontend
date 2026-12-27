# logs

Read-only view of the audit trail and of the server errors, for administrators (spec 09). The API redacts secrets; this
feature only shows what it receives. Filters live in the URL (`useListQueryParams`), so a query can be shared.

- `api/` — services and TanStack Query hooks for the two lists, the module filter and the two details.
- `components/log-detail-drawer/` — the drawer that opens one entry and links an entry to the ones of the same request.
- `types.ts` — DTOs and the constants of the filters.
