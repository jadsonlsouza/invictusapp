# Task 3 recovery report

Status: implementation complete; local checks passed. Live Supabase verification remains pending CI.

## Changes

- Preserved and completed the previous implementer's uncommitted weekly feedback implementation.
- Added `feedbacks`, `feedback_media` and `weekly_review_tasks`, patient/cycle uniqueness, indexes, owner/assigned-nutritionist reads through patient RLS, and service-role-only mutation RPCs.
- Atomic submission locks the patient, verifies intake completion, active plan and current Fortaleza ISO week, requires explicit replacement, replaces media metadata, reopens the review as `recebido`, and records engagement without granting duplicate credit.
- Added all eight mobile feedback steps, conditional validation, 0.5 L water increments, body/diary image uploads, private previews, patient/cycle file ownership and file signature validation.
- Added expired-plan messaging with feedback history, weekly queue counts, implicit `pendente` rows for patients without a submission, an accessible persisted completion checkbox and encoded WhatsApp links.
- Retained the requested `submitFeedback(input): Promise<void>` and `completeWeeklyReview(taskId): Promise<void>` interfaces. The wizard calls a serializable `submitFeedbackAction` wrapper so a duplicate discovered after opening the form can request confirmation in production.
- Corrected the inherited wrapper: only deliberately constructed `FeedbackError` messages cross the action boundary; replacement is an explicit flag. Unexpected exceptions return a safe retry message and cannot trigger replacement merely by matching Portuguese text. Network failures retain the current answers.
- Added an authenticated E2E case that creates a concurrent submission after the form opens, checks the original record remains unchanged, receives server-driven replacement confirmation, and then explicitly replaces it. CI now runs browser tests against the production build and checks that the feedback SQL suite exists.

## Verification

- Red/green regression: the new unexpected-error test initially failed because the wrapper exposed an internal message and incorrectly set `requiresReplacement: true`. It passed after the typed error fix.
- `npm test`: **78 passed, 8 suites** (including 29 feedback assertions across cycle, schema and server-action suites).
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build -- --webpack`: passed; both feedback routes compiled.
- `CI=true npm run test:e2e`: **5 passed, 4 skipped**, using `next start` against the production build. Public and authentication-route checks ran in Chromium; authenticated Supabase scenarios were explicitly skipped.
- `git diff --check`: passed before commit.
- Added **26 pgTAP assertions** for ISO boundaries, expiry, cycle tampering, duplicate preservation, review assignment/completion/reopening, engagement deduplication, owner isolation and browser mutation/RPC denial.

## Limitations and concerns

- Supabase CLI, Docker and PostgreSQL test tools are absent locally; no Supabase environment variables are configured. The 26 new SQL assertions and authenticated browser scenarios were **not executed locally**. No live Auth, Storage, RLS or RPC verification is claimed. Existing CI provisions Supabase and discovers the SQL suites, and now exercises production browser behavior.
- The first sandboxed browser run could not bind port 3000 (`EPERM`). The authorized execution outside the sandbox succeeded.
- The inherited middleware deprecation and terminal color warnings remain; neither caused validation failure.
- Replaced/unsubmitted upload objects are retained in private Storage; this task replaces their feedback metadata, and does not add a storage retention cleanup job.
- No formal review or deployment was performed by this recovery task.
