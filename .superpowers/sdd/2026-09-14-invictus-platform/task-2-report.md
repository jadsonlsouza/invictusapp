# Task 2 recovery report

Status: implementation complete; local verification passed, with live Supabase verification pending CI.

## Changes

- Recovered and preserved the previous implementer's uncommitted Task 2 implementation.
- Added patients, append-only plan history, resumable anamneses, media metadata, notifications and engagement events in migration `202609140002_patients_plans_anamneses.sql`.
- Added owner/assigned-nutritionist RLS and a private `clinical-media` bucket with a 10 MB limit and PDF/JPEG/PNG/WebP allowlist. Browser writes cannot bypass intake validation or mark a profile complete; privileged RPCs are service-role-only.
- Added nutritionist patient onboarding, trusted Auth provisioning with initial password `teaminvictus`, rollback of the newly created account on onboarding failure, and plan renewals that append history.
- Added calendar month-end clamping, leap-year coverage, Fortaleza date handling and inclusive seven-day expiry status.
- Added the documented ten-step mobile intake, conditional clinical fields, tags, draft save/resume, full final validation and front/side/back photo slots.
- Added signed uploads scoped to the authenticated patient's `patientId/anamnese/` namespace, signature/MIME/size confirmation, private previews and final media ownership checks.
- Fixed a discovered wizard bug: validating the entire incomplete questionnaire suppressed Zod conditional checks when future required fields were missing. Each step now parses its own fields; final submission still validates the complete questionnaire. A regression reproduced the missing disease-field error before the fix and passes afterward.
- Restored route redirects for nutritionists and patients revisiting an already completed intake, including after action revalidation.
- Added 19 pgTAP assertions, authenticated onboarding/draft/upload/isolation E2E scenarios and nine server-action unit tests. Updated CI to supply the local Supabase environment and discover both SQL suites.

## Verification performed

- `npm test`: **46 passed across 5 suites**.
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build -- --webpack`: passed after final code changes; all routes compiled.
- `npm run test:e2e`: **4 passed, 2 skipped** after final code changes. Public landing/login and protected-route authentication checks executed in Chromium. The authenticated cases explicitly require Supabase environment variables.
- `git diff --check`: passed.
- Regression red/green: the added partial-intake disease assertion failed against the inherited global validation, then passed using the corrected step parser. Additional coverage verifies current-step required inputs without requiring future answers.
- Server-action tests exercise authorization before provisioning, onboarding rollback, patient-derived upload paths, non-PDF rejection, other-patient file rejection, signature validation, incomplete submission rejection and trusted completion identity. These are isolated tests with mocked Supabase boundaries, not live database verification.

## Runtime and remaining limitations

- Supabase CLI and Docker are not installed/on PATH in this local environment. The 19 Task 2 SQL assertions and 11 existing profile SQL assertions were **not executed locally**. No live Auth, PostgREST or Storage result is claimed. CI starts Supabase, runs both pgTAP suites and enables the two authenticated E2E cases; CI itself was not observed here.
- The first sandboxed browser run could not bind port 3000 (`EPERM`). The permitted rerun outside that restriction succeeded; no application change was needed for the restriction.
- Existing Next.js warnings remain for deprecated `middleware.ts` and the development HMR origin. Neither prevented build or the public browser tests.
- Clinical media replacement updates the metadata slot, but older or unconfirmed uploaded objects have no automated retention cleanup in this task. They remain in the private bucket and are inaccessible across patient boundaries.
- Signed upload API semantics were checked against the installed Supabase SDK source. The official changelog was fetched and recent relevant changes reviewed; direct reference-page endpoints returned 404.
- No deployment or external account provisioning was performed. No subagents or formal review were created during recovery.

## Commits

- `c2e5bd5` — `feat: add patient onboarding plans and secure ten-step intake` (23 files, 1,017 insertions, 3 deletions).
- This report is committed separately as `docs: record Task 2 recovery and verification`.

## Fix round 1 — hidden activity fields

- Addressed the Important finding in step 7. The actual activity toggle in this implementation is `exercises` (the review called it `isCurrentlyActive`). Previously, invalid frequency/duration values remained in state and were parsed even after their controls were hidden.
- Clearing the toggle now clears current activity, frequency and duration in the wizard. Shared preprocessing also discards those inactive details before step validation, draft parsing and final submission, so stale saved drafts and direct requests follow the same rule. Active activity fields still receive their original required/range checks.
- Added three parameterized regression cases covering negative numbers, excessive/fractional numbers and invalid types. Each verifies active rejection, then successful parsing with discarded hidden values when the toggle is false. All three failed before the fix (**3 failed / 18 passed**) and passed after it (**21 passed** in the anamnese suite).
- Extended the authenticated E2E workflow to enter invalid activity numbers, clear the toggle and continue into step 8. This case remains pending the live Supabase CI environment; no new authenticated browser execution is claimed.
- Verification: `npm test` **49 passed across 5 suites**; `npm run lint`, `npx tsc --noEmit`, `npm run build -- --webpack` and `git diff --check` passed. The existing middleware deprecation warning remains.
- Commit: `fix: ignore inactive exercise details during intake validation` (includes this report update).
