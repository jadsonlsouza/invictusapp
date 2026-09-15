# Task 1 report — foundation, public entry and protected authentication

## Modified files

- Scaffold and configuration: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`.
- Application: public landing, login form, OAuth callback, protected role layouts, global styling, middleware, class utility, role destination and Supabase browser/server clients.
- Database: `supabase/migrations/202609140001_profiles.sql` creates `profiles`, Auth-trigger provisioning, RLS, self-read/update and nutritionist-read policies.
- Tests: unit coverage of four role destinations and Playwright coverage of landing, login visibility and protected-route redirect.

## Test evidence

The final validation completed successfully on 2026-09-14:

```text
npm run test                 4 passed
npm run lint                 exit 0
npm run build -- --webpack   exit 0
npm run test:e2e             3 passed
git diff --check             exit 0
```

The destination suite was first run before `lib/auth/destination.ts` existed and failed with the expected missing-module error; after implementation it passed all four cases.

## Commits

- `c0a68b2 feat: add invictus foundation and auth`.

## Concerns

- The current Next.js 16 release warns that `middleware.ts` is deprecated in favor of `proxy.ts`; this task explicitly requires `middleware.ts`, so it remains in place.
- The default Turbopack build cannot run in this sandbox because its CSS processing attempts to bind an internal port. The equivalent Webpack build passed.
- `npm install` reports two moderate dependency audit findings and an engine warning from `eslint-visitor-keys` under Node 23.10.0. These originate in the dependency graph; no application code warning or test failure remains.
