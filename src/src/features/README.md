# features/

One folder per business domain (e.g. `authentication/`, `home/`,
`settings-profile/`). Each feature is self-contained and exposes its public
API through a single `index.ts` — no other file inside a feature should be
imported directly from outside it.

Typical internal layout of a feature:

```
features/<name>/
├── api/        # was services/<name>/*
├── store/      # was storage/reducers/<name>/*
├── lib/        # was utils/<name>/*
├── types.ts
├── README.md   # what the feature does, its public API, any caveats
└── index.ts    # the only file other layers are allowed to import from
```

## Dependency rule

`pages → features → shared`. A feature never imports from another feature
directly — only through that feature's `index.ts`. Features may import from
`shared/` and `app/` (e.g. the store), never the other way around.

This folder is populated incrementally by `docs/ROADMAP.md` Stage 3.
`authentication` (3.2) and `settings-profile` (3.4) are migrated/built.
`home` stays out of `features/` on purpose — it's a showcase page with no
domain logic (see `pages/home/README.md`), not a business feature.
