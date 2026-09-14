# Invictus Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy the Invictus PWA for one nutritionist and their patients, including protected intake, plans, feedbacks, clinical insights and the public entry page.

**Architecture:** A Next.js App Router PWA is deployed to Vercel. Supabase provides Auth, Postgres, private Storage and RLS; Vercel runs the daily, idempotent plan-alert cron. The work is organized in four independently reviewable delivery phases: foundation, patient/plan intake, feedback workflow, and insights/PWA.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Zod, React Hook Form, Recharts, Vitest, Playwright, Supabase JS 2, `@supabase/ssr`, Supabase CLI.

**Spec:** `docs/superpowers/specs/2026-09-14-invictus-nutrition-platform-design.md`

## Global Constraints

- Use App Router, Route Handlers and Supabase SSR; never expose a service-role key in browser code.
- Use Portuguese (Brazil) and America/Fortaleza; all plan dates are calendar dates.
- Apply `#081A33`, `#0D2A4A`, `#1E4B73`, `#2F8CFF`, `#B9DCFF`, `#F5F8FC`; green is reserved for success/feedback calendar.
- All clinical data and files are private via RLS; expired patients may read history but cannot submit feedback.
- Landing content must be limited to a temporary Invictus wordmark and Login CTA until brand material is supplied.

---

### Task 1: Foundation, public entry and protected authentication

**Files:**
- Create: `package.json`, `app/layout.tsx`, `app/page.tsx`, `app/login/page.tsx`, `app/auth/callback/route.ts`, `app/globals.css`
- Create: `lib/cn.ts`, `lib/auth/destination.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`, `middleware.ts`
- Create: `supabase/migrations/202609140001_profiles.sql`, `tests/unit/auth-destination.test.ts`, `tests/e2e/landing-login.spec.ts`

**Interfaces:** Produces `destinationFor(profile: Profile | null): string`, `requireProfile(): Promise<Profile>`, and `profiles(id, role, full_name, anamnese_completed_at)`.

- [ ] **Step 1: Initialize Git and scaffold the app.**

```bash
git init
npx create-next-app@latest . --ts --tailwind --eslint --app --use-npm --import-alias '@/*'
npm install @supabase/supabase-js @supabase/ssr clsx zod react-hook-form @hookform/resolvers
npm install -D vitest @vitejs/plugin-react playwright
```

- [ ] **Step 2: Write failing role-routing tests.**

```ts
import { expect, test } from 'vitest'
import { destinationFor } from '@/lib/auth/destination'
test('routes incomplete patient to intake', () => {
  expect(destinationFor({ role: 'patient', anamneseCompletedAt: null })).toBe('/anamnese')
})
test('routes nutritionist to dashboard', () => {
  expect(destinationFor({ role: 'nutritionist', anamneseCompletedAt: null })).toBe('/nutricionista')
})
```

- [ ] **Step 3: Run `npm run test -- tests/unit/auth-destination.test.ts`; confirm failure.**
- [ ] **Step 4: Implement `destinationFor`, cookie-aware Supabase clients, middleware session refresh, e-mail/password sign-in and Google OAuth callback. Create `profiles` with Auth trigger, RLS enabled, and self/nutritionist policies.**

```ts
export function destinationFor(profile: Profile | null) {
  if (!profile) return '/login'
  if (profile.role === 'nutritionist') return '/nutricionista'
  return profile.anamneseCompletedAt ? '/paciente' : '/anamnese'
}
```

- [ ] **Step 5: Build the navy public landing with only a temporary wordmark and `Entrar` link to `/login`; add protected role layouts. Add Playwright checks for Login visibility and unauthenticated redirect.**
- [ ] **Step 6: Run `npm run test`, `npm run lint`, `npm run build`, and `npm run test:e2e`; commit.**

```bash
git add .
git commit -m "feat: add invictus foundation and auth"
```

### Task 2: Patient, plan, secure media and ten-step anamnese

**Files:**
- Create: `supabase/migrations/202609140002_patients_plans_anamneses.sql`, `lib/domain/plans.ts`, `lib/anamnese/schema.ts`
- Create: `app/(app)/nutricionista/pacientes/novo/page.tsx`, `app/(app)/nutricionista/pacientes/actions.ts`, `app/(app)/anamnese/page.tsx`, `app/(app)/anamnese/actions.ts`
- Create: `components/patients/create-patient-form.tsx`, `components/anamnese/wizard.tsx`, `components/media/private-upload.tsx`
- Test: `tests/unit/plans.test.ts`, `tests/unit/anamnese.test.ts`, `tests/e2e/intake.spec.ts`, `supabase/tests/rls.sql`

**Interfaces:** Produces `calculatePlanEnd(start, months): string`, `createPatient(input): Promise<{patientId:string}>`, `submitAnamnese(data): Promise<void>`.

- [ ] **Step 1: Write failing tests for expiry, seven-day warning, conditional disease fields, max three photos and PDF-only exam uploads.**

```ts
expect(calculatePlanEnd('2026-01-31', 1)).toBe('2026-02-28')
expect(() => anamneseSchema.parse({ hasDisease: true, diseases: [] })).toThrow()
expect(() => anamneseSchema.parse({ recentExam: true, examMime: 'image/jpeg' })).toThrow()
```

- [ ] **Step 2: Run the two unit suites; confirm failures.**
- [ ] **Step 3: Add `patients`, append-only `plans`, `anamneses`, `anamnese_media`, `notifications` and `engagement_events`; create private `clinical-media` bucket, MIME/size restrictions and owner/nutritionist RLS.**
- [ ] **Step 4: Implement nutritionist onboarding (name, email, WhatsApp, start, months), Auth account creation using `teaminvictus`, and renewal as a new plan row.**
- [ ] **Step 5: Implement all ten documented mobile-first wizard steps, conditional controls, draft save, final validation, and signed uploads under `patientId/anamnese/`.**
- [ ] **Step 6: Add e2e and SQL RLS cases for onboarding, blocked incomplete patient, draft resume and file isolation; run all tests and commit.**

### Task 3: Weekly feedback and nutritionist review workflow

**Files:**
- Create: `supabase/migrations/202609140003_feedbacks.sql`, `lib/domain/feedback-cycle.ts`, `lib/feedback/schema.ts`
- Create: `app/(app)/paciente/feedback/page.tsx`, `app/(app)/paciente/feedback/actions.ts`, `app/(app)/nutricionista/feedbacks/page.tsx`
- Create: `components/feedback/wizard.tsx`, `components/feedback/review-row.tsx`
- Test: `tests/unit/feedback-cycle.test.ts`, `tests/unit/feedback-schema.test.ts`, `tests/e2e/feedback.spec.ts`

**Interfaces:** Produces `cycleKeyFor(date, timezone): string`, `submitFeedback(input): Promise<void>`, `completeWeeklyReview(taskId): Promise<void>`.

- [ ] **Step 1: Write failing tests for Monday/Tuesday same cycle, adherence reason below 100, 0.5L water increments and expired-plan submission rejection.**

```ts
expect(cycleKeyFor(new Date('2026-09-14T12:00:00-03:00'), 'America/Fortaleza')).toBe('2026-W38')
expect(() => feedbackSchema.parse({ adherence: 90, adherenceReason: '' })).toThrow()
```

- [ ] **Step 2: Run tests; confirm failures.**
- [ ] **Step 3: Create `feedbacks` (unique patient/cycle), `feedback_media` and `weekly_review_tasks` with owner/nutritionist RLS. Implement all eight feedback steps and body/diary uploads.**
- [ ] **Step 4: Enforce active plan on the server; require confirmation before replacing an existing cycle. On submit create review task `recebido` and engagement event.**
- [ ] **Step 5: Implement the weekly queue with `pendente`/`recebido`/`concluído`, accessible checkbox and encoded `https://wa.me/<digits>` link.**
- [ ] **Step 6: Add e2e cases for early submission, expiry block, checklist and WhatsApp URL; run checks and commit.**

### Task 4: Insights, alerts and installable PWA

**Files:**
- Create: `lib/insights/metrics.ts`, `lib/domain/alerts.ts`, `app/api/cron/plan-alerts/route.ts`, `app/manifest.ts`, `vercel.json`
- Create: `app/(app)/nutricionista/pacientes/page.tsx`, `app/(app)/nutricionista/pacientes/[patientId]/page.tsx`
- Create: `components/insights/metric-chart.tsx`, `components/insights/feedback-calendar.tsx`, `components/insights/photo-comparison.tsx`, `components/patients/filters.tsx`
- Test: `tests/unit/metrics.test.ts`, `tests/unit/alerts.test.ts`, `tests/e2e/record-dashboard.spec.ts`

**Interfaces:** Produces `buildMetricSeries(feedbacks): MetricSeries[]` and `createPlanAlerts(asOf): Promise<number>`.

- [ ] **Step 1: Write failing tests that omit missing metrics, calculate weight delta from anamnese, mark exactly seven days, and dedupe an existing alert.**

```ts
expect(buildMetricSeries([{ weightKg: 80 }, { weightKg: null }]).weight).toEqual([80])
expect(shouldAlert('2026-10-24', '2026-10-31')).toBe(true)
```

- [ ] **Step 2: Run tests; confirm failures.**
- [ ] **Step 3: Implement filterable patient search and record: plan status, clinical flags, all supported metric trends, green feedback calendar opening answers, and signed photo comparison defaulting to first anamnese versus latest feedback.**
- [ ] **Step 4: Implement idempotent alert creation keyed by plan/type, cron secret validation and daily `vercel.json` schedule; render alert cards in both dashboards.**
- [ ] **Step 5: Add manifest, icons, `theme_color: '#081A33'`, offline app shell and responsive checks. Add e2e coverage for filters, calendar drill-in, default photo selection and alert visibility.**
- [ ] **Step 6: Run `npm run test`, `npm run lint`, `npm run build`, Playwright and `npx supabase test db`; commit.**
