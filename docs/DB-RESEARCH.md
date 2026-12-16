# Database Research: Should EduVibe Hub stay on Supabase Postgres for the next 12 months?

Status: **decision document** · Prepared 2026-12-16 · Scope: database/backend platform only.
Non-goals: this document changes nothing. No migration, no RLS redesign, no live-database work.

**Recommendation (one line): stay on managed Supabase Postgres for the next 12 months.**

---

## (a) Current usage inventory (ground truth from this repo)

Sources read: `README.md`, all 21 files in `supabase/migrations/` (including
`20260215000000_remote_baseline.sql`), `supabase/tests/economy_security.test.sql`,
`docs/SECURITY-REVIEW.md`, `supabase/config.toml`, `src/integrations/supabase/client.ts`,
`src/integrations/supabase/types.ts`, and a grep of `src/` for every Supabase surface.

> Note: `README.md` says "14 migrations" and `docs/SECURITY-REVIEW.md` says "11 migrations";
> the directory actually contains **21** migration files. Both docs predate the
> December 2026 economy/hardening migrations.

### Stored data

| Table / view | Columns (essence) | Written by | Read by |
| --- | --- | --- | --- |
| `profiles` | `id` (= `auth.users.id`), `name`, `avatar_initials`, `teacher_id`, `created_at`, `balance`, `xp` | `handle_new_user` trigger; `buy_item`, `approve_quest_submission`, `refund_redemption` (definer only) | Wallet, home, teacher dashboard, economy overview, marketplace |
| `user_roles` | `user_id`, `role app_role` (`student`/`teacher`/`admin`) | `handle_new_user` trigger (always `student` since E-2); staff roles assigned out-of-band | `useAuth`, every `has_role()` policy |
| `quest_submissions` | `quest_title`, `student_id`, `status`, `xp_reward`, `coins_reward`, timestamps, `approved_by` | Students (INSERT, own); teachers/admins (UPDATE) | Quests page, teacher dashboard |
| `mood_logs` | `user_id`, `mood`, `created_at` | `check_in_mood` RPC only (direct INSERT revoked) | Mood history, streak, wellness heatmap, teacher dashboard, `class_wellness_summary` view |
| `market_items` | `seller_id`, `title`, `description`, `price`, `category`, `stock`, `image_url`, flags | Sellers/admins (RLS); `buy_item`/`refund_redemption` change stock | Marketplace, cafeteria, inventory manager, portfolio |
| `transactions` | `buyer_id`, `seller_id`, `item_id`, `amount`, `type` (`Purchase`/`Reward`/`Transfer`/`Refund`), `status` | Definer RPCs only (direct INSERT revoked) | Economy overview |
| `notifications` | `user_id`, `title`, `message`, `type`, `is_read` | Own user or admin (RLS); definer RPCs | Notification hook + realtime |
| `facility_bookings` | `facility_id`, `booking_date`, `time_slot`, `user_id` | Own user (RLS); staff can delete | Facilities page |
| `redemptions` | `transaction_id` (unique), `item_id`, `buyer_id`, `seller_id`, `status`, `quantity`, `pickup_note` | `buy_item` creates; seller/admin advances; `refund_redemption` refunds | Marketplace |
| `auth_users_audit` | `user_id`, `operation`, `changed_by`, `old_data`, `new_data`, `changed_at` | Auth audit trigger (whitelist-only payload since 20261216) | No client read (all privileges revoked) |
| `"kelas X"`, `"kelas XI"`, `"kelas XII"` | Minimal reconstruction; real shapes unknown | Legacy only; no app code touches them | Nobody in `src/` |
| `class_wellness_summary` (view) | day, entries, avg/min/max mood score | n/a | Teacher dashboard |

### What RLS protects

Every table is RLS-enabled. Policies are built on `auth.uid()` and
`public.has_role(app_role)` (SECURITY DEFINER). Beyond RLS, privileges are the outer gate:

- `profiles`: INSERT and UPDATE revoked from `anon`/`authenticated` (balance/xp are definer-only).
- `transactions`: INSERT revoked; no UPDATE/DELETE policy.
- `mood_logs`: INSERT revoked; the RPC is the only writer.
- `auth_users_audit`: ALL revoked from `anon`/`authenticated`.
- Definitive economy paths run inside locked, `SECURITY DEFINER` functions with pinned `search_path`.

### SECURITY DEFINER functions (the economy invariants live here)

| Function | Purpose | Invariant |
| --- | --- | --- |
| `buy_item(item, buyer, qty)` | Purchase | caller must equal `auth.uid()`; item + profiles locked in a stable order; stock/balance checked; redemption created atomically |
| `approve_quest_submission(submission)` | Pay quest reward once | teacher/admin only, never self-approval, `approved_at` is the pay-once marker, rewards re-range-checked |
| `refund_redemption(redemption)` | Refund once | seller/admin only, linked transaction must be a matching `Purchase`, guard trigger accepts `refunded` only from the RPC |
| `check_in_mood(mood)` | Race-free daily mood | one row per user per day via profile lock |
| `has_role(role)` | RLS helper | reads `user_roles` for `auth.uid()` |
| `handle_new_user()` | Signup trigger | creates profile + always `student` role |
| `auth_users_audit_trigger_fn()` | Auth audit trigger | whitelisted column names only, no credential values |
| `quest_submissions_guard()`, `redemptions_guard()`, `facility_bookings_guard()` | Table guards | terminal states, legal transitions, booking bounds/cap |

### Services actually depended on

| Surface | Evidence | Count |
| --- | --- | --- |
| Supabase Auth (email/password) | `signUp`, `signInWithPassword`, `signOut`, `onAuthStateChange`, `getSession`, localStorage session | 1 provider, 5 calls |
| PostgREST (`supabase.from`) | 16 files under `src/` | 31 occurrences |
| RPC (`supabase.rpc`) | `buy_item` ×2, `refund_redemption`, `approve_quest_submission`, `check_in_mood` | 5 call sites |
| Realtime (`postgres_changes`) | notifications INSERT, profiles UPDATE | 2 channels |
| Generated types | `types.ts` typed as `Database` in `client.ts` | 1 |
| Storage / Edge Functions / OAuth | grep: none | 0 |

Client: `@supabase/supabase-js ^2.95.3` with the public publishable key; PWA shell is
cached by `vite-plugin-pwa` but data is not offline-synced.

---

## (b) Scored matrix

Method: each option scored 1-5 per criterion; weighted total = Σ(score × weight) / 5, so the
maximum is 100. Scores are judgments grounded in section (a) and the sources in (f); they are
not measurements. Weights are as specified: stack fit 25, security model 25, cost 15, ops
burden 15, lock-in/exit 10, student-PWA specifics 10.

| Option | Stack 25 | Security 25 | Cost 15 | Ops 15 | Lock-in 10 | PWA 10 | **Weighted /100** |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Supabase managed (stay)** | 5 | 5 | 4 | 4 | 3 | 4 | **88** |
| Supabase self-hosted | 4 | 4 | 3 | 1 | 5 | 4 | **70** |
| Neon (DB only, bring auth/API) | 3 | 3 | 4 | 4 | 5 | 3 | **70** |
| Other managed Postgres: RDS / Vercel Postgres (DB only) | 2 | 3 | 3 | 3 | 5 | 3 | **59** |
| PlanetScale | 2 | 2 | 3 | 4 | 4 | 2 | **53** |
| PocketBase | 1 | 2 | 5 | 2 | 3 | 3 | **48** |
| Convex | 1 | 2 | 4 | 4 | 1 | 3 | **47** |
| Firebase Firestore | 1 | 2 | 3 | 4 | 1 | 4 | **46** |
| Turso (libSQL) | 1 | 1 | 4 | 3 | 3 | 3 | **43** |
| Appwrite | 1 | 2 | 3 | 3 | 2 | 2 | **41** |

The "stay on Postgres, change host" option from the brief is represented by three rows
(Supabase self-hosted, Neon, other managed Postgres); no host change keeps the whole stack.

### Why the scores fall where they do

- **Supabase managed (88).** Only option that keeps all four load-bearing pieces at once:
  Postgres + RLS, JWT auth, PostgREST client compatibility and generated types. Cost is the
  only non-top score: the free plan is enough today, but backups/log retention/pausing may
  force Pro. Lock-in is 3 because the data is standard Postgres even if the auth/API glue is not.
- **Supabase self-hosted (70).** Keeps the stack and exit freedom, but someone must run the
  Docker stack, upgrades, backups and TLS. With a small team that ops burden is the deal-breaker.
- **Neon (70).** Best pure-Postgres exit: branching for migrations and previews, scale-to-zero,
  standard SQL so RLS policies port. But auth, PostgREST, realtime and generated types must be
  replaced, which is exactly the 25-weight stack-fit column.
- **Other managed Postgres (59).** Same port story as Neon with weaker dev ergonomics
  (RDS) or a Neon-managed product behind Vercel; more ops or less control.
- **PlanetScale (53).** Good ops and branching, but the project's client, types and auth all
  assume supabase-js; you would rebuild the API layer.
- **PocketBase (48).** Free single binary and pleasant for small apps, but SQLite, Go hooks
  instead of plpgsql/SECURITY DEFINER, no RLS, and self-hosting/backups become yours.
- **Convex (47).** Excellent realtime and TypeScript DX, but proprietary document/function
  model: every RLS policy and SQL invariant would be rewritten as TS functions, and exit is worst.
- **Firestore (46).** Best offline SDK for a PWA, but security rules cannot express the
  balance/ledger invariants; they would move into trusted server code.
- **Turso (43).** Great fit for embedded-replica offline, but SQLite has no RLS, no plpgsql,
  no `auth.uid()`; the entire security model would be rebuilt.
- **Appwrite (41).** Documents + permissions rather than SQL policy; all migrations, types and
  client calls would be rewritten.

---

## (c) Recommendation and reasoning

**Stay on managed Supabase Postgres for the next 12 months.** Weighted margin over the best
alternative is 18 points (88 vs 70), and the two heaviest criteria (stack fit and security
model) are where the gap is largest.

1. **The security model is the product.** The app's access control is not "a database with a
   login" - it is RLS policies plus column grants plus locked SECURITY DEFINER RPCs plus a
   pay-once economy ledger. Supabase is the only candidate that ships all of those together
   with `auth.uid()` and JWT roles wired into Postgres. Firestore/Appwrite/Convex/PocketBase/Turso
   would move those invariants into application code; Neon/PlanetScale/RDS would keep the SQL
   but lose the auth/API glue.
2. **Scale is trivial.** ~1,000 students + ~50 staff is far below the free plan's 50,000 MAU
   (Supabase pricing page, 2026-12-16). Mood logs and transactions at this size are megabytes,
   not gigabytes (estimate - see unverified), so the 500 MB free database is very likely
   sufficient for the year.
3. **Cost today is $0, and the worst case is $25/month.** Pro is $25/month with 8 GB disk and
   $10 compute credit (Supabase pricing page, 2026-12-16). Nothing else on the list beats that
   by enough to justify a rebuild.
4. **Exit remains cheap later.** The data is plain Postgres; a `pg_dump` plus a JWT-issuing auth
   provider is the whole plan (section d). Staying does not trap the project.
5. **Ops burden is lowest.** Managed backups, branching, local dev via the CLI and dashboard
   SQL editor are already part of the workflow in this repo.

### What would change the answer

- A school or district requirement for on-prem/self-hosted or data residency -> Supabase
  self-hosted or RDS (but budget the ops work).
- Supabase pricing or plan changes that remove the free tier or raise Pro materially.
- A need the current stack cannot serve: true offline-first data with conflict resolution,
  very low-latency realtime at scale, or non-relational/agent workloads.
- The RLS/economy design becoming unmaintainable (e.g. many more definer RPCs with no review
  process) -> move the invariants to a typed server API backed by any Postgres.
- Verified evidence that the free database size is insufficient *and* that Pro is out of budget.

---

## (d) Conditional migration sketch (only if the answer changes)

The most plausible future move is **Neon (or equivalent managed Postgres) + a JWT auth provider
+ PostgREST-compatible API**, keeping the SQL schema. Effort figures below are estimates for one
experienced engineer, not measurements.

| Phase | Work | Effort (est.) | Risk to RLS / economy invariants |
| --- | --- | --- | --- |
| 0. Freeze & characterize | `pg_dump` schema+data; inventory roles, grants, policies, function owners; run the economy tests on a branch | 1-2 days | Low; read-only. Must first get `economy_security.test.sql` actually passing (it has never been executed). |
| 1. Target platform | Provision Postgres; stand up auth provider that issues `sub`; create `anon`/`authenticated` roles; shim `auth.uid()` from `request.jwt.claims`; expose an API (PostgREST or typed server) | 3-5 days | **High.** `auth.uid()` semantics, role names, and PostgREST's grant model are Supabase-specific. A wrong shim silently breaks every policy. |
| 2. Schema replay | Replay all 21 migrations on a clean database; the remote baseline is a *reconstruction*, so expect drift (kelas tables, audit table, mood_score) | 1-3 days | Medium. Missing remote-only objects already bite a fresh replay today. |
| 3. Data copy & cutover | `pg_dump`/restore, sequence/identity check, dual-write window, DNS/env swap | 1 day | Medium. Verify `auth.users` -> new auth mapping before profiles FKs resolve. |
| 4. Client port | Replace supabase-js: 31 `.from()`, 5 `.rpc()`, 5 auth calls, 2 realtime channels, regenerate types | 3-7 days | **High.** Every call site must keep passing `user.id` where the RPC now derives identity differently. |
| 5. Realtime replacement | Notifications INSERT and wallet UPDATE subscriptions | 1-2 days | Low. |
| 6. Verification & rollback | Re-run economy tests, RLS probes per role, load a PWA, keep the old project read-only for 2 weeks | 2 days | High if skipped; this is where the invariants are proven. |

Total: roughly **2-4 engineer-weeks**, dominated by phases 1, 4 and 6. The economy invariants
(balance writable only by definer functions, quest pay-once, refund exactly-once, stable lock
order) must be re-proven on the new platform, not assumed.

---

## (e) Verified vs unverified

### Verified
- Repo facts in section (a): tables, policies, grants, RPCs, call sites, services, 21 migrations
  (read directly from the files listed at the top).
- Supabase Free plan: $0, 500 MB database, 50,000 MAU, 5 GB egress, 2 active projects
  (https://supabase.com/pricing, 2026-12-16).
- Supabase Pro: $25/month, 8 GB disk per project, $10/month compute credits, 100,000 MAU
  (https://supabase.com/pricing, 2026-12-16).
- Supabase self-hosting is free software, Docker-based (https://supabase.com/docs/guides/self-hosting/docker, 2026-12-16).
- Neon Free: $0, 100 CU-hours compute per project per month, 1 GB storage per project,
  100 projects, 10 branches; Launch compute $0.106/CU-hour; storage $0.35/GB-month
  (https://neon.tech/docs/introduction/plans and https://neon.tech/pricing, 2026-12-16).
- PlanetScale Postgres starts at $5/month, HA at $15/month, Metal at $50/month
  (https://planetscale.com/pricing and https://planetscale.com/docs/postgres/pricing, 2026-12-16).
- Firestore free daily quota: 1 GiB stored, 50,000 reads, 20,000 writes, 20,000 deletes
  (https://cloud.google.com/firestore/pricing, 2026-12-16).
- Appwrite Free: $0, 2 projects, 1 TablesDB per project, unlimited API requests
  (https://appwrite.io/pricing.md, 2026-12-16).
- PocketBase is self-hosted only, MIT-licensed (https://pocketbase.io/faq, 2026-12-16).
- Turso and Convex both publish Free/usage-based tiers (https://turso.tech/pricing and
  https://convex.dev/pricing, 2026-12-16) - the existence of a free tier, not its exact numbers.

### Unverified
- Whether the live Supabase project matches the migrations, and whether the December hardening migrations have been applied (no credentials; see `docs/SECURITY-REVIEW.md`).
- Actual database size, row counts and growth today (no access to the project).
- Whether `supabase/tests/economy_security.test.sql` passes - it was never executed (its own header says UNVERIFIED).
- Exact Turso tier prices ($4.99/$29/$499 per month figures came only from third-party summaries).
- Appwrite Pro ($25/month) and Convex Professional ($25/developer/month) prices - third-party summaries; first-party pages exist but the exact figures were not confirmed inline.
- PlanetScale monthly minimum and per-SKU details beyond the $5/$15/$50 starting points.
- Neon Launch plan monthly minimum / included CU-hours (third-party summaries disagree).
- PocketBase hosting cost: the software is free, the VPS price is unquoted and provider-dependent.
- Vercel Postgres specifics: it is a Neon-managed marketplace integration rather than a standalone product (https://vercel.com/marketplace/neon); its exact billing was not verified.
- The size estimate that 500 MB is sufficient for ~1,000 students (my estimate from row shapes, not measured).
- Effort estimates in section (d) and all scores in section (b) - judgments, not measurements.
- Any 12-month price forecast - vendor pricing is not something a future document can verify.

---

## (f) Sources (all accessed 2026-12-16)

- Supabase pricing: https://supabase.com/pricing
- Supabase billing docs: https://supabase.com/docs/guides/platform/billing-on-supabase
- Supabase self-hosting (Docker): https://supabase.com/docs/guides/self-hosting/docker
- Neon pricing: https://neon.tech/pricing
- Neon plans: https://neon.tech/docs/introduction/plans
- PlanetScale pricing: https://planetscale.com/pricing
- PlanetScale Postgres pricing: https://planetscale.com/docs/postgres/pricing
- Turso pricing: https://turso.tech/pricing
- PocketBase FAQ: https://pocketbase.io/faq
- Firestore pricing: https://cloud.google.com/firestore/pricing
- Firebase pricing plans: https://firebase.google.com/pricing
- Appwrite pricing: https://appwrite.io/pricing
- Appwrite pricing (machine-readable): https://appwrite.io/pricing.md
- Convex pricing: https://convex.dev/pricing
- Vercel Marketplace - Neon: https://vercel.com/marketplace/neon
- Repo sources: `README.md`, `supabase/migrations/*.sql` (21 files), `supabase/tests/economy_security.test.sql`, `docs/SECURITY-REVIEW.md`, `supabase/config.toml`, `src/integrations/supabase/client.ts`, `src/integrations/supabase/types.ts`, `package.json`
