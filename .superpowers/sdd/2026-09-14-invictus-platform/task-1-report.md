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

## Fix round 1

### Files

- `supabase/migrations/202609140001_profiles.sql`: the Auth trigger now derives the privileged `nutritionist` role only from `raw_app_meta_data`, which is writable only by trusted Supabase admin/service-role operations. User-controlled `raw_user_meta_data` remains limited to the display name.
- `tests/unit/profile-role-provisioning.test.ts`: checks the trigger's trusted metadata source, absence of authenticated insert policy, and immutable role guard in the update policy.
- `supabase/tests/rls.sql`: pgTAP checks the exact RLS policy set and commands, and verifies the deployed trigger's role source.

### Tests

```text
npm run test -- tests/unit/profile-role-provisioning.test.ts   3 passed
npm run test                                                   7 passed
npm run lint                                                   exit 0
git diff --check                                               exit 0
```

`supabase test db` could not run because neither Supabase CLI nor Docker is installed in this environment. The checked-in pgTAP suite is ready to run against a local Supabase database.
