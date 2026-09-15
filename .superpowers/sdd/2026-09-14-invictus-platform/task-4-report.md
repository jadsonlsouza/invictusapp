# Task 4 recovery report

Status: implementation recovered and locally verified; authenticated Supabase and database verification remain pending CI.

## Delivered behavior

- Preserved the prior agent's implementation and reviewed the full pending change set against Task 4.
- Added nutritionist patient search by accent-insensitive name/email, plan status and clinical flags; completed-intake clinical flags omit inactive conditional answers.
- Added the patient record at `/nutricionista/pacientes/[id]`, retaining the existing route parameter name used by plan management. Access requires the assigned nutritionist and the session-scoped Supabase client/RLS.
- Added nine numeric metric series, skipping missing/non-finite values and retaining zeroes, chronological Fortaleza dates, accessible observations and weight change from the completed intake baseline.
- Added a green feedback calendar with month navigation and answer drill-in, plus signed private photo comparison defaulting to the initial intake and latest feedback. Photo links expire in five minutes and the interface explains how to reload them.
- Added daily plan alerts for exactly seven calendar days before expiry, one copy per patient/nutritionist recipient. The existing unique `(recipient_id, plan_id, kind, window_date)` constraint and conflict-ignore upsert provide retry/concurrency deduplication. Plan scanning uses bounded pages.
- Added the secret-authenticated `/api/cron/plan-alerts` endpoint and Vercel schedule `0 12 * * *` (09:00 Fortaleza). Both dashboards display their recipient-scoped alerts.
- Added an installable manifest, generated 192/512 PNG icons, `#081A33` theme, responsive layouts and a service worker. Only `/offline.html` is cached; authenticated pages, APIs and clinical photos are not persisted in Cache Storage.
- CI checks the new SQL suite exists, starts a local Supabase stack, runs all database suites and exercises browser scenarios against the production build.

## Security review

- No migrations were changed. Existing notifications RLS restricts reads/mark-read updates to the recipient; browser grants only allow `read_at` updates and cannot create alerts or edit content.
- New clinical reads and photo signing use the authenticated server client. Record lookup also explicitly filters `nutritionist_id` by the current user.
- The cron endpoint rejects unset/missing/wrong secrets before calling privileged code and compares equal-length bearer credentials with `timingSafeEqual`.
- The service-role client remains guarded by the existing `server-only` module and is only loaded by the alert creation operation. No service-role value uses a public environment variable or is supplied to a browser component.
- Added six transactional pgTAP assertions covering deduplication, recipient reads, unrelated-nutritionist isolation and browser insert/content-update denial. These assertions were reviewed but were not executed locally.

## Executed verification — 2026-09-15

- `npm run test`: **90 tests passed across 13 suites**.
- `npm run lint`: passed.
- `npm run build -- --webpack`: passed, including TypeScript compilation and all new routes.
- `CI=true npm run test:e2e`: **7 passed, 5 skipped** against the production build. Executed coverage includes protected-route redirects, unauthorized cron requests, manifest/icons, mobile offline navigation and exact neutral-shell cache contents.
- `git diff --check`: passed.
- The inherited implementation already contained its tests; this recovery did not observe an initial red test run and does not claim one.

## Limitations and operational setup

- Supabase CLI, Docker and Supabase environment variables are absent locally. `npx supabase test db --help` could not retrieve the CLI because DNS resolution failed; the explicit offline database command also failed because the package is not cached. No live database, Auth, Storage, signed-photo rendering or authenticated record/dashboard test success is claimed.
- Five authenticated E2E scenarios (including the new filters/calendar/photos/alerts scenario) require the CI-provisioned stack. CI wiring is present; this recovery did not execute remote CI or deploy.
- The initial sandboxed browser run failed to bind port 3000 (`EPERM`). Authorized execution outside the sandbox passed.
- The existing Next.js middleware deprecation warning remains. Webpack was used consistently with the repository's CI configuration.
- Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY` and a strong server-only `CRON_SECRET` before deployment. Vercel sends the configured cron secret as bearer authorization. No secrets were added to the repository.
- The alert job intentionally targets the exact seven-day date; missed scheduled executions have no automatic backfill. A trusted server operation can invoke `createPlanAlerts(asOf)` for a missed date, with the same deduplication behavior.
- Signed photos expire after five minutes and require page reload. Media metadata queries retain the existing API row-limit behavior; very large photo histories may require additional pagination in a future scale pass.

No subagents, deployment, external messages or changes to historical SQL migrations were made by this recovery task.
