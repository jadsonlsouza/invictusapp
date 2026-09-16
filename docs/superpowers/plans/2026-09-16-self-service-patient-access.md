# Self-Service Patient Access Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a person create a personal Invictus account, use habits and goals immediately, and become a clinical patient only after Igor approves.

**Architecture:** A self-signup marker in Auth user metadata creates an `access_requests` record; it does not create a clinical patient. The daily workspace stays keyed to `auth.users.id`. A nutritionist-only transaction approves a request by creating `patients` and a draft Anamnese, without creating a plan.

**Tech Stack:** Next.js 16.3, React 19, TypeScript, Vitest, Supabase Auth, Postgres RLS, `@supabase/ssr`, Zod.

**Spec:** `docs/superpowers/specs/2026-09-16-self-service-patient-access-design.md`

## Global Constraints

- Keep service keys server-only; browser registration uses the publishable Supabase client.
- User metadata may mark signup origin but never grants authorization.
- Every table receives RLS plus explicit Data API grants.
- No clinical patient, plan or nutritionist relation exists before approval.
- Pending and rejected users retain their personal diary and cannot access feedback.

---

### Task 1: Pending-access data boundary

**Files:**
- Create: `supabase/migrations/<generated>_self_service_access_requests.sql`
- Modify: `supabase/tests/database/rls.sql`
- Create: `app/(app)/nutricionista/solicitacoes/actions.ts`
- Test: `tests/unit/access-request-actions.test.ts`

**Interfaces:**
- Produces `access_requests(profile_id, full_name, email, whatsapp, goal, status, reviewed_by, reviewed_at)`.
- Produces `approve_access_request(p_request_id uuid, p_nutritionist_id uuid) returns uuid` and `reject_access_request(p_request_id uuid, p_nutritionist_id uuid)`.

- [ ] **Step 1: Write failing action tests**

```ts
it('approves a pending request without creating a plan', async () => {
  await approveAccessRequest('11111111-1111-4111-8111-111111111111')
  expect(mock.rpc).toHaveBeenCalledWith('approve_access_request', {
    p_request_id: '11111111-1111-4111-8111-111111111111', p_nutritionist_id: 'nutritionist-id',
  })
})
```

- [ ] **Step 2: Verify red**

Run: `npm test -- tests/unit/access-request-actions.test.ts`

Expected: FAIL because the action does not exist.

- [ ] **Step 3: Create the migration using the CLI**

Run: `npx --yes supabase@2.117.0 migration new self_service_access_requests`

Create enum `pending | approved | rejected`, the RLS-protected request table, and explicit authenticated select grant. Replace `handle_new_user` to insert a request only for `raw_user_meta_data.signup_origin = 'self_service'`. The approval function locks the pending request, verifies the reviewing profile is a nutritionist, inserts `patients` plus a draft `anamneses`, marks request approved and returns the patient id. It never inserts `plans`. Rejection locks the pending request and stores reviewer/date.

- [ ] **Step 4: Add RLS assertions**

Add a pending request fixture. Assert owner-only reading, patient-to-patient isolation, nutritionist pending-list reading, one-time approval, patient/draft creation and zero plans.

- [ ] **Step 5: Implement Server Actions**

```ts
export async function approveAccessRequest(requestId: string): Promise<{ patientId: string }> {
  const { user } = await requireClinicalUser('nutritionist')
  const parsed = z.uuid().safeParse(requestId)
  if (!parsed.success) throw new Error('Solicitação inválida.')
  const { data, error } = await createAdminClient().rpc('approve_access_request', {
    p_request_id: parsed.data, p_nutritionist_id: user.id,
  })
  if (error || !data) throw new Error('Não foi possível aprovar esta solicitação.')
  revalidatePath('/nutricionista/solicitacoes')
  return { patientId: String(data) }
}
```

Add the same session and UUID checks to `rejectAccessRequest`.

- [ ] **Step 6: Verify green and commit**

Run: `npm test -- tests/unit/access-request-actions.test.ts`

Commit: `git add supabase app/(app)/nutricionista/solicitacoes tests/unit/access-request-actions.test.ts && git commit -m "feat: add pending access request boundary"`

### Task 2: Registration entry point

**Files:**
- Create: `app/cadastro/page.tsx`
- Modify: `app/page.tsx`, `app/login/page.tsx`, `app/globals.css`
- Test: `tests/unit/self-signup-page.test.ts`

**Interfaces:**
- Produces `/cadastro`, which calls `supabase.auth.signUp` with `full_name`, normalized `whatsapp`, `goal` and `signup_origin: 'self_service'`.

- [ ] **Step 1: Write failing rendering tests**

```ts
test('offers self-registration from both entry screens', () => {
  expect(renderToStaticMarkup(createElement(Home))).toContain('href="/cadastro"')
  expect(renderToStaticMarkup(createElement(LoginPage))).toContain('Criar acesso')
})
```

- [ ] **Step 2: Verify red**

Run: `npm test -- tests/unit/self-signup-page.test.ts`

Expected: FAIL because the route and links do not exist.

- [ ] **Step 3: Implement the form**

Build a responsive client form for name, email, WhatsApp, goal and password. Validate client-side and submit:

```ts
await supabase.auth.signUp({
  email, password,
  options: { data: { full_name, whatsapp, goal, signup_origin: 'self_service' }, emailRedirectTo: `${window.location.origin}/auth/callback` },
})
```

Show a neutral e-mail confirmation message; do not reveal whether an e-mail exists. Add `Criar acesso` links to landing and login.

- [ ] **Step 4: Verify green and commit**

Run: `npm test -- tests/unit/self-signup-page.test.ts tests/unit/landing-page.test.ts`

Commit: `git add app/cadastro app/page.tsx app/login/page.tsx app/globals.css tests/unit/self-signup-page.test.ts && git commit -m "feat: add self-service account registration"`

### Task 3: Pending personal workspace

**Files:**
- Create: `components/patient/pending-approval-card.tsx`
- Modify: `app/(app)/paciente/perfil/page.tsx`, `components/patient/profile-manager.tsx`, `app/(app)/paciente/feedback/page.tsx`, `app/(app)/paciente/feedback/actions.ts`
- Test: `tests/unit/pending-patient-access.test.ts`

**Interfaces:**
- Produces `PendingApprovalCard({ status: 'pending' | 'rejected' })`.

- [ ] **Step 1: Write failing pending-state test**

```ts
test('shows pending approval while personal habits remain available', () => {
  const html = renderToStaticMarkup(createElement(PendingApprovalCard, { status: 'pending' }))
  expect(html).toContain('Acesso em análise')
  expect(html).toContain('metas e hábitos')
})
```

- [ ] **Step 2: Verify red**

Run: `npm test -- tests/unit/pending-patient-access.test.ts`

Expected: FAIL because the component is absent.

- [ ] **Step 3: Implement personal-only safeguards**

Keep diary, goals, history, analysis and journey unchanged because they use the authenticated user id. Update Profile to render request status when no `patients` row exists. It must not write patient/Anamnese data before approval. Feedback renders an approval-and-plan explanation rather than querying a missing patient; its action returns the same safe clinical-access message.

- [ ] **Step 4: Verify green and commit**

Run: `npm test -- tests/unit/pending-patient-access.test.ts tests/unit/feedback-actions.test.ts`

Commit: `git add app/(app)/paciente components/patient tests/unit/pending-patient-access.test.ts && git commit -m "feat: keep personal workspace while approval is pending"`

### Task 4: Nutritionist queue and publish verification

**Files:**
- Create: `app/(app)/nutricionista/solicitacoes/page.tsx`, `components/nutritionist/access-request-queue.tsx`
- Modify: `components/nutritionist/home-dashboard.tsx`
- Test: `tests/unit/access-request-queue.test.ts`

- [ ] **Step 1: Write failing queue test**

```ts
test('renders a pending request with review actions', () => {
  const html = renderToStaticMarkup(createElement(AccessRequestQueue, { requests: [{ id: 'request-id', fullName: 'Ana Silva', email: 'ana@example.com', whatsapp: '85999999999', goal: 'Mais constância', createdAt: '2026-09-16T12:00:00.000Z' }] }))
  expect(html).toContain('Aprovar acesso')
  expect(html).toContain('Recusar')
})
```

- [ ] **Step 2: Verify red**

Run: `npm test -- tests/unit/access-request-queue.test.ts`

Expected: FAIL because the queue is absent.

- [ ] **Step 3: Implement queue, then verify green**

Require a nutritionist, query only pending requests, and present approve/reject controls with disabled pending state. Successful approval redirects to the newly created patient record. Add `Solicitações de acesso` to sidebar navigation.

Run: `npm test -- tests/unit/access-request-queue.test.ts tests/unit/access-request-actions.test.ts`

- [ ] **Step 4: Run database and production verification**

Run: `npx --yes supabase@2.117.0 db push --project-ref kitcuzkpvsgckwwcoqgu -p "$INVICTUS_DB_PASSWORD" --dry-run --skip-vault && npm test && npm run build`

Apply the migration only after this is green, rerun the dry run until it reports up to date, then commit and push:

```bash
git add -A
git commit -m "feat: add self-service patient access approvals"
git push origin main
```

## Self-review

- Tasks 1-4 cover signup, personal-only access, clinical isolation, approval, rejection, queue, RLS and deployment verification.
- The request UUID and nutritionist id contract is consistent from SQL through actions and UI.
- The plan contains no unassigned functionality or placeholder requirements.
