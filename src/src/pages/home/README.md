# Feature: home

`pages/home/home.page.tsx`, route `/home` (via `routes/dashboard.route.tsx`).

Has no service or reducer of its own — it's a **showcase** page that renders
most of the `shared/ui` catalog (inputs, modal, pagination, pickers,
select, switch, table, tabs, loader) with static sample data. Useful as a
quick visual catalog of what already exists in `shared/ui` before creating
a new one (see the `create-component` skill).

Does not need to migrate to `features/` — since it has no domain logic of
its own, it stays in `pages/` as is.
