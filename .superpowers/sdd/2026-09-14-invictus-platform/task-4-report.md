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

## Fix round 1 — four P2 findings

- **Current alert countdown:** dashboard rendering now uses the immutable alert end date and the current Fortaleza date, fetching the patient's name through the session client. The persisted creation message no longer supplies the displayed countdown. Day-before and expiry-day messages use singular wording and “Vence hoje.” Creation deduplication and cron authentication are unchanged.
- **Surgery flags:** completed intake surgery declarations now appear in the clinical flags and patient filter. A surgery-only intake cannot show “Sem sinalizações informadas”; disabled conditional surgery text remains suppressed.
- **Calendar media:** the calendar's selected feedback now contains its signed body photos and food diary and displays those alongside the selected answers. Body comparison continues to use front/side/back. Feedback-media reads now paginate in batches of 500, addressing the former metadata truncation limitation; each signed media set is reused between calendar and comparison. RLS/session authorization and five-minute signed URL expiry remain unchanged.
- **Period insights:** added a shared 30-day/90-day/all-history selection for numeric charts, current values, means, first-to-last changes, qualitative timelines, weekly weight changes, event indicators and submission cadence. Missing/non-finite numbers are omitted, real zeroes retained and means disclose the actual observation count. A single value has no fabricated trend. Baseline weight change and percentage remain explicitly relative to the intake; weekly weight change/percentage only compare adjacent weeks with recorded weights, using the last valid observation per week.
- **Qualitative and behavioral observations:** added dated intestinal-function, most/least-hungry-meal and adherence-reason histories. Adjustment requests and new medication show only explicitly declared flags/details, with the count of known boolean responses; an absent flag is not treated as “no.” Text answers have timelines rather than numeric averages.
- **Cadence:** show submitted weeks/selected weeks, percentage, longest consecutive sequence, missing calendar weeks and counts before/through Tuesday versus after Tuesday. The UI states that weeks are Monday–Sunday, partial boundary weeks are included, all-history begins at the first recorded submission, and punctuality uses the currently stored submission timestamp (which can change on replacement). A current Monday/Tuesday week without a submission is marked as still within its Tuesday window. These are observations of the selected history, not an inferred clinical compliance score.

### Regression evidence and verification

- Observed red runs: countdown helper absent, surgery-only flags missing, period summaries absent; separately calendar detail/media rendering absent; then qualitative timelines/weekly weight summaries absent. All passed after their respective changes.
- Added a server-rendered alert-card regression for D−5, D−1 and D0 using a stale persisted seven-day message, plus a rendered calendar-detail test containing the diary URL and answers.
- Added sparse/irregular history tests for inclusive Fortaleza date filtering, mean/zero/missing handling, weekly gaps, known/absent event flags, qualitative timelines, submission lateness, missing weeks and longest sequence.
- Expanded the authenticated E2E fixture to multiple periods, surgery-only intake and a diary image. It checks period switching, period means, clinical flags, qualitative/event summaries and calendar diary rendering. Existing default comparison assertions are scoped to the separate comparison region.
- `npm test`: **100 tests passed across 15 suites**.
- `npm run lint`: passed.
- `npm run build -- --webpack`: passed, including TypeScript.
- `CI=true npm run test:e2e`: **7 passed, 5 skipped** against the production build.
- `git diff --check`: passed.

Authenticated E2E and pgTAP remain unexecuted locally because the Supabase stack/credentials are absent; the expanded E2E is prepared for CI and is not claimed as locally passed. No migrations or security policies were changed. Unrelated specification gaps listed separately by the reviewer remain outside these four P2 corrections.
