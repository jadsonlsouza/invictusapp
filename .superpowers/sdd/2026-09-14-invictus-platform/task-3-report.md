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

## Fix round 1 — stale review after replacement

- Addressed the Important finding: the previous submission RPC reset review status but retained its task ID, so a nutritionist with an older page could complete the replacement using that stale ID.
- Added `feedbacks.review_revision`. Each accepted submission creates a fresh UUID and uses it as the review task's ID. A confirmed replacement atomically rotates both identities and resets status to `recebido` and `completed_at` to null. A deferred composite foreign key binds every populated review task to its exact feedback revision.
- Preserved `completeWeeklyReview(taskId)`: an old task ID no longer matches the row, so the existing atomic update rejects it. If completion happens before replacement, replacement resets it; if replacement wins the row lock, PostgreSQL rechecks the old ID and completion cannot modify the new task.
- The queue now compares the revision attached to loaded answers against the loaded task ID. Mixed reads cannot display stale completion or expose an actionable checkbox. The user receives an instruction to reload; a failed stale-page click also uses a safe client message in production.
- Domain red/green: extracted the prior queue behavior and observed two expectation failures (old completed status paired with new answers; new task paired with old answers), then passed with revision matching. Also covered matching completion, absent pending rows, and explicit pending tasks. **82 unit tests passed across 9 suites** after the fix.
- Added five SQL assertions: rotating task identity, matching feedback revision, rejecting the old opened task, preserving unreviewed replacement state after that rejection, and completing the current task. The suite now has **31 pgTAP assertions**, and forces deferred constraint checks before finishing.
- Added an authenticated E2E stale-tab scenario: retain the first feedback's review tab, replace the feedback, click the old checkbox after restoring the nutritionist session, and verify the replacement remains `recebido` with no completion timestamp.
- Validation: `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build -- --webpack` and `git diff --check` passed. `CI=true npm run test:e2e`: **5 passed, 4 skipped** against the production build.
- Limitation: SQL and authenticated E2E remain unexecuted locally because Supabase/Docker/PostgreSQL tooling and credentials are absent. Domain red/green was executed; SQL red/green is prepared for CI, not claimed as executed.
- The existing Task 3 migration was corrected before deployment; any environment that already applied the previous schema would need a follow-up migration. This workspace has not deployed Task 3.
- The Minor signed-URL expiry finding was intentionally unchanged, as instructed. No subagents, formal review, or deployment were performed.
