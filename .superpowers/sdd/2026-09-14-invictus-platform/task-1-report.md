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

## Fix round 2

### Files

- `lib/auth/profile-role.ts`: executable, pure role-provisioning decision. It accepts only `appMetadata.role === 'nutritionist'`; absent, malformed, or unknown metadata yields `patient`, and `userMetadata` is deliberately ignored.
- `tests/unit/profile-role-provisioning.test.ts`: expands local coverage to exercise a user-metadata promotion attempt, trusted app-metadata promotion, missing metadata, invalid string, and malformed role values.
- `supabase/migrations/202609140001_profiles.sql`: introduces `profile_role_from_app_metadata(jsonb)` and makes the Auth trigger call it with `new.raw_app_meta_data`.
- `supabase/tests/rls.sql`: expands future pgTAP verification of the same SQL role decision for accepted, missing, and invalid metadata.

### Tests

```text
npm run test -- tests/unit/profile-role-provisioning.test.ts   6 passed
npm run lint                                                   exit 0
npm run build -- --webpack                                     exit 0
git diff --check                                               exit 0
```

The local unit suite is the executed authorization coverage for this environment. The database-level pgTAP suite remains ready for `supabase test db` when Supabase CLI and Docker are available.

## Fix round 3

### Files

- `.github/workflows/ci.yml`: GitHub Actions on `ubuntu-latest` installs Node and Supabase CLI, runs `supabase start`, executes `supabase test db`, then runs unit tests, lint, and the Webpack build.
- `supabase/config.toml`: local-stack configuration needed by the CI Supabase CLI invocation.
- `supabase/tests/profiles_rls.sql`: replaces the generic filename with the profile-specific pgTAP suite. It inserts two real `auth.users` rows, thereby invoking `on_auth_user_created`, and asserts that user metadata cannot grant nutritionist while app metadata can.

### Tests

```text
npm run test                 10 passed
npm run lint                 exit 0
npm run build -- --webpack   exit 0
git diff --check             exit 0
workflow YAML parse          passed
```

The real trigger test was not run locally because Supabase CLI and Docker are absent. It is executed by the new GitHub Actions job through `supabase start` followed by `supabase test db`; this report does not claim that CI has run yet.

## Fix round 4

### Files and result

- Moved `supabase/tests/profiles_rls.sql` to `supabase/tests/database/profiles_rls.sql`, the database test discovery directory required by the review. The SQL content is byte-for-byte identical to the previous committed suite, preserving all 11 pgTAP assertions, both real `auth.users` fixtures, and their resulting trigger role checks.
- `.github/workflows/ci.yml`: retains `supabase test db` after `supabase start`; adds `test -s supabase/tests/database/profiles_rls.sql` so CI fails if the required suite is absent or empty.
- The old path is removed. Recursive inspection found exactly one SQL suite under `supabase/tests`, at the canonical database path; no inactive duplicate remains.

### Verification

```text
npm run test                 10 passed
workflow YAML parse          passed
CI required-suite guard      passed locally
recursive suite inventory    exactly database/profiles_rls.sql
SQL comparison with HEAD     byte-for-byte identical
git diff --check             exit 0
```

The [Supabase CLI reference](https://supabase.com/docs/reference/cli/supabase-test-db) confirms the supported `supabase test db` command and its local-stack prerequisite. The corrected discovery path follows the explicit re-review finding.

### Local limitation

`supabase --version` and `docker --version` both returned `command not found`. Therefore the database/pgTAP execution and CI outcome were not observed locally. The checks above establish correct file placement, preserved integration-test content, and workflow wiring, but do not claim the 11 database assertions passed.
