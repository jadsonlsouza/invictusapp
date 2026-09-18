# Patient navigation performance

The patient routes were dynamic without loading boundaries, so navigation waited
for all server reads before showing feedback. Analysis loaded twelve weeks in
sequence, with up to six database requests per week. Today also awaited four
independent groups of reads in sequence. Layouts and pages requested overlapping
auth/profile/goal information.

Changes:

- Load weekly data and its child records in one user-scoped, bounded relational
  query; preserve Tuesday–Monday grouping and existing averages.
- Start independent Today reads together and reuse its returned goals.
- Share verified auth/profile reads and common dashboard reads with React cache
  within a server render only. No cross-request or shared patient data cache.
- Add a loading boundary while keeping navigation interactive. Preload the
  read-only Analysis, History, and Journey routes; Today and Goals keep shell-only
  prefetch because their existing meal setup can write during first rendering.
- Invalidate affected preloaded dashboards after successful diary/goal saves.
- Advance the PWA shell-cache version so an installed app can discard the old UI.

## Reproducible comparison

The HTTP harness builds an isolated source snapshot with a synthetic local
Supabase API. It uses 84 days of data, 40 ms latency per API request, a warm-up
request, and the median of three measured requests. It does not use real users,
credentials, or the production database. Timings cover full HTTP document
rendering, not browser click-to-paint time or mobile-network performance.

```sh
node scripts/navigation-benchmark.mjs --ref 6661a23 --label before
node scripts/navigation-benchmark.mjs --label after --expect-loading
```

Measured September 17, 2026:

| Route | Before full response | After full response | Before DB requests | After DB requests |
| --- | ---: | ---: | ---: | ---: |
| Today | 327 ms | 237 ms | 15 | 13 |
| Goals | 195 ms | 199 ms | 10 | 7 |
| Analysis | 1,217 ms | 195 ms | 78 | 5 |
| History | 190 ms | 202 ms | 7 | 5 |

Counts include the document's shared layout. Analysis's weekly aggregation alone
fell from up to 72 database requests to one. The small Goals/History timing
differences are within local run variability; their server latency is still
dominated by auth and the common layout. Both versions made two Auth requests
(proxy verification and server user lookup); request-local sharing preserves
those checks. All four updated routes streamed a loading state. Background
prefetch and browser transitions are validated separately in the application.

Regression coverage checks metrics and empty weeks, date boundaries, constant
query count, parallel daily reads, role authorization, and invalidation of
prefetched views after mutations.
