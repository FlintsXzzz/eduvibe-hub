# OSS Landscape for EduVibe Hub

Researched 2026-12-16. Scope: open-source projects to benchmark, borrow design from, and contribute to. Every row was checked against the repository itself (GitHub repo API metadata, README, LICENSE or package.json) on 2026-12-16; nothing is taken from a blog snippet alone.

EduVibe Hub profile (from `README.md`): student gamification PWA - XP/levels and EduCoins from quests and lessons; coin spend in a marketplace and cafeteria; campus facility booking; mood check-ins; teacher dashboard for quest approval and class mood trends. Stack: React 18 + TypeScript + Vite + Tailwind + shadcn/ui (Radix), Supabase (Postgres + Auth + RLS in SQL migrations), TanStack Query, react-hook-form + zod, recharts, Vitest, vite-plugin-pwa.

## Scoring

`score = 100/5 × (0.40·F + 0.20·S + 0.20·A + 0.10·L + 0.10·D)` - F feature overlap, S stack similarity, A activity (last 24 months), L license/community, D borrowable design. Each sub-score is 1-5 and lives in the appendix. OSS means an OSI-approved (or clearly stated) license; non-commercial licenses are flagged, never hidden.

## Ranked shortlist

| Rank | Repo | License | Stack | Last commit | Stars | Overlapping EduVibe features | Why it matters |
|---|---|---|---|---|---|---|---|
| 1 (94) | [guillermoscript/lms-front](https://github.com/guillermoscript/lms-front) | MIT | Next.js 16 · React 19 · TS · Supabase (Postgres/Auth/RLS) · shadcn UI · Tailwind v4 | 2026-12-10 | 52 | XP, levels, streaks, achievements, challenges, weekly leagues, coin store, teacher/admin roles, certificates | Closest stack twin: the same React + Supabase + RLS + shadcn/Tailwind core, plus a gamification layer and multi-tenant RLS to study |
| 2 (92) | [Markgatcha/openpath](https://github.com/Markgatcha/openpath) | MIT | React 19 · Vite · TS · Tailwind 4 · Fastify · SQLite (better-sqlite3) · TanStack Query · Tauri | 2026-12-13 | 1 | XP, streaks, badges, coins, reward shop, classroom economy, teacher economy page, leaderboards, quiz runs, parent insights | Closest concept twin: a full student/teacher/parent gamified hub with a teacher-run currency, shop and ledger |
| 3 (84) | [DGAzr/ourschool](https://github.com/DGAzr/ourschool) | AGPL-3.0 | React 19 · Vite 8 · TS · Tailwind v4 (frontend, `frontend/package.json`) · Python/FastAPI (backend) | 2026-11-22 | 80 | Points, Points Shop (inventory/redemption/refunds), journal with mood reflections, teacher replies, parent + student accounts | Homeschool management with the nearest "points shop + mood journal + teacher reply" feature mix |
| 4 (81) | [sanidhyy/duolingo-clone](https://github.com/sanidhyy/duolingo-clone) | MIT | Next.js 16 · React 19 · TS · Tailwind · Drizzle · Postgres (Neon) · Clerk · Stripe | 2026-12-11 | 749 | Hearts/energy gating, quests, shop, user progress, admin panel, subscriptions | Compact, readable implementation of lesson gating, quests and a shop on a React/Tailwind/Postgres stack |
| 5 (78) | [NationalSecurityAgency/skills-service](https://github.com/NationalSecurityAgency/skills-service) | Apache-2.0 | Groovy/Java service + web dashboard (SkillTree) | 2026-12-15 | 719 | Gamified training profiles, progress and points UI, admin dashboard | The most mature pure "gamification engine + dashboard" in the set; good for skill/progress data modeling |
| 6 (78) | [classroomio/classroomio](https://github.com/classroomio/classroomio) | AGPL-3.0 | SvelteKit · Hono · PostgreSQL · Better Auth · Tailwind | 2026-12-16 | 1,759 | Courses, cohorts, certifications, learner dashboard, teacher/org roles | Active LMS with Supabase lineage (topic + former stack) and a clean Tailwind UI to benchmark dashboards |
| 7 (77) | [HabitRPG/habitica](https://github.com/HabitRPG/habitica) | GPL-3.0 (code; art CC BY-NC-SA) | Node.js/JS · Vue · MongoDB | 2026-12-15 (ebba0cab) | 14,348 | XP, levels, gold, shop with gear, custom real-life rewards, parties | Canonical XP/currency/shop design with years of economy-balancing decisions |
| 8 (72) | [frappe/lms](https://github.com/frappe/lms) | AGPL-3.0 | Python (Frappe) · Vue (Frappe UI) | 2026-12-16 | 3,490 | Courses, chapters, batches, quizzes, assignments, certificates, live classes | Well-maintained LMS to benchmark course/quiz/certificate flows |
| 9 (70) | [timwonderer/classroom-token-hub](https://github.com/timwonderer/classroom-token-hub) | PolyForm Noncommercial 1.0.0 (LICENSE file; GitHub reports NOASSERTION) | Flask · SQLAlchemy · PostgreSQL | 2026-12-16 | 0 | Token economy, class store, hall passes, teacher admin | A real classroom-economy implementation by a working teacher; useful to read, not to reuse commercially |
| 10 (68) | [oppia/oppia](https://github.com/oppia/oppia) | Apache-2.0 | Python · Angular · Google App Engine | 2026-12-16 | 7,051 | Interactive lessons, learner/creator dashboards, classroom content | Long-running education platform to benchmark lesson-authoring and learner dashboards |
| 11 (66) | [MBombeck/HealthLog](https://github.com/MBombeck/HealthLog) | PolyForm Noncommercial 1.0.0 (≤ v1.15.18: AGPL-3.0) | Next.js · Postgres · PWA · Tailwind v4 | 2026-12-16 | 415 | Mood tracking, unified timeline, installable PWA, teacher-like share links | Best UX reference for mood logging, a mood timeline and PWA delivery |
| 12 (55) | [opensourcepos/opensourcepos](https://github.com/opensourcepos/opensourcepos) | MIT with additional terms (footer attribution must be retained) | PHP (CodeIgniter 4) · MySQL | 2026-12-16 | 4,555 | Point-of-sale transactions, inventory, receipts | Cafeteria counter model: sale → line items → stock → payment |
| 13 (54) | [alextselegidis/easyappointments](https://github.com/alextselegidis/easyappointments) | GPL-3.0 | PHP (CodeIgniter) · MySQL | 2026-12-14 | 4,547 | Appointment/room scheduling, availability, admin calendar | Reference availability/time-slot model for facilities booking |

All 13 have commits within 24 months, so no staleness exception was needed.

## Axis rankings

**A. Concept twin** (gamified student hub with XP/currency/shop/teacher dashboard): 1 [openpath](https://github.com/Markgatcha/openpath), 2 [ourschool](https://github.com/DGAzr/ourschool), 3 [lms-front](https://github.com/guillermoscript/lms-front), 4 [classroom-token-hub](https://github.com/timwonderer/classroom-token-hub), 5 [habitica](https://github.com/HabitRPG/habitica).

**B. Mechanic twin** (classroom economy, reward shop, points/badges/levels/leaderboards, mood/wellness): 1 [habitica](https://github.com/HabitRPG/habitica), 2 [skills-service](https://github.com/NationalSecurityAgency/skills-service), 3 [openpath](https://github.com/Markgatcha/openpath), 4 [lms-front](https://github.com/guillermoscript/lms-front), 5 [duolingo-clone](https://github.com/sanidhyy/duolingo-clone). Mood/wellness specifically: [HealthLog](https://github.com/MBombeck/HealthLog) and [ourschool](https://github.com/DGAzr/ourschool).

**C. Stack twin** (React + Supabase + Tailwind + shadcn or close): 1 [lms-front](https://github.com/guillermoscript/lms-front) (exact stack minus Vite), 2 [duolingo-clone](https://github.com/sanidhyy/duolingo-clone) (React + Tailwind + Postgres), 3 [openpath](https://github.com/Markgatcha/openpath) (React + Vite + Tailwind), 4 [classroomio](https://github.com/classroomio/classroomio) (SvelteKit + Tailwind + Postgres), 5 [HealthLog](https://github.com/MBombeck/HealthLog) (Next.js + Postgres).

**D. Domain platform** (LMS/SIS/school ERP with a gamification layer): 1 [frappe/lms](https://github.com/frappe/lms), 2 [classroomio](https://github.com/classroomio/classroomio), 3 [lms-front](https://github.com/guillermoscript/lms-front), 4 [oppia](https://github.com/oppia/oppia), 5 [Moodle](https://github.com/moodle/moodle) / [Canvas LMS](https://github.com/instructure/canvas-lms) as the heavyweight references.

## Top 5 in detail

### 1. guillermoscript/lms-front - https://github.com/guillermoscript/lms-front
What it does: a multi-tenant LMS where each school gets a subdomain; courses, exams, certificates, payments and engagement. Stack per its README: Next.js 16, React 19, TypeScript, Supabase (Postgres + Auth + RLS), shadcn UI (base-mira), Tailwind v4, Stripe Connect. Engagement features it lists: XP, levels, streaks, achievements, challenges, weekly leagues, coin store.
Borrow concretely: (a) tenant isolation in Postgres with RLS rather than app code - the closest working model to EduVibe's class/teacher scoping; (b) the coin-store schema and XP/level/streak tables; (c) its `docs/gamification.md` and `docs/DATABASE_SCHEMA.md` as documentation patterns; (d) shadcn + Tailwind v4 component conventions.
Where it falls short: no cafeteria/POS, no facility booking, no mood check-in or teacher mood heatmap; lessons are course-oriented, not quest-submission-oriented. MIT license is friendly to borrowing.

### 2. Markgatcha/openpath - https://github.com/Markgatcha/openpath
What it does: local-first gamified learning platform for students, teachers and parents: quiz runs, flashcards, streaks, coins and a reward shop, leaderboards, and a teacher workshop, on one Node process and one SQLite file (`package.json`: React 19, Vite, Tailwind 4, Fastify, better-sqlite3, TanStack Query, recharts, framer-motion, sonner, zod, Tauri).
Borrow concretely: the classroom-economy invariants - `coins = floor(points × kindMultiplier ÷ pointsPerCoin)`, a per-student ledger for every mint/spend, teacher-configurable currency name and rate, level rewards paid only the first time a level is reached, and shop items that equip immediately. Also: attempt caps and availability windows for assignments, parent read-only view, and a local-first/Tauri packaging path for offline classrooms.
Where it falls short: 1 star and a two-month-old codebase (created 2026-10-12), SQLite instead of Supabase, no mood logging/heatmap, no cafeteria, no facilities booking.

### 3. DGAzr/ourschool - https://github.com/DGAzr/ourschool
What it does: self-hosted homeschool management (attendance, subjects, assignments, grading, reports) with a "shameless gamification points system", per its README. It ships a Points Shop with inventory, reward goals, redemptions, pickup instructions and refunds, plus journal entries with mood reflections and threaded teacher replies.
Borrow concretely: the Points Shop lifecycle (inventory → redemption → pickup → refund) which EduVibe's marketplace lacks; mood reflections attached to a journal entry with threaded teacher replies; PIN-protected student switching on shared devices; parent/student permission split.
Where it falls short: AGPL-3.0, only 80 stars, and no facilities booking or cafeteria. Stack read from `frontend/package.json` on 2026-12-16: React 19, Vite 8, TypeScript, Tailwind v4; the backend is Python/FastAPI.

### 4. sanidhyy/duolingo-clone - https://github.com/sanidhyy/duolingo-clone
What it does: "Lingo", a language-learning clone with hearts/energy gating, quests, a shop, user progress and an admin area; stack per README: Next.js 16, React 19, TypeScript, Tailwind, Drizzle ORM, Postgres (Neon), Clerk auth, Stripe, Radix/CVA/sonner/lucide (shadcn-style).
Borrow concretely: hearts/energy as a soft gate on lessons; the quests and shop UI structure; `challenge-progress` / `user-progress` action patterns for awarding XP server-side; using react-admin for teacher/admin CRUD.
Where it falls short: no teacher dashboard for submissions, no mood, no cafeteria/facilities, and no XP/leaderboard mechanics in the README (only hearts, quests, shop, progress).

### 5. NationalSecurityAgency/skills-service - https://github.com/NationalSecurityAgency/skills-service
What it does: SkillTree, a micro-learning gamification platform with UI visualizations, client integration libraries, and a dashboard for creating and administering gamified training profiles (repo README, master branch).
Borrow concretely: the skill/subject/progress graph model, reusable client-display widgets, and the dashboard pattern for authoring gamified content.
Where it falls short: Groovy/Java stack far from EduVibe's; points/badges/levels/subjects/learning paths are documented on [skilltreeplatform.dev](https://skilltreeplatform.dev/) rather than in the minimal in-repo README (checked 2026-12-16); no currency economy, mood or booking.

## Borrow list

- **RLS first, app code second** - from [lms-front](https://github.com/guillermoscript/lms-front): put tenant/class scoping in Postgres policies keyed off the JWT, and document the policy matrix. Directly applicable to EduVibe's `user_roles`, `quest_submissions` and `mood_logs` policies.
- **Server-side balance mutation only** - EduVibe's `buy_item` SECURITY DEFINER function is the right shape; keep the `auth.uid()` check and `FOR UPDATE` row lock, and never grant clients column-level `UPDATE` on `profiles.balance` (already addressed in the 2026-12-15 migration).
- **Mint formula + ledger** - from [openpath](https://github.com/Markgatcha/openpath): derive coins from points with a teacher-tunable rate, record every mint/spend as a ledger row, and pay level rewards only once per level.
- **Shop lifecycle** - from [ourschool](https://github.com/DGAzr/ourschool): inventory, redemption, pickup state and refunds around the marketplace, instead of a single purchase row.
- **Mood as a first-class metric** - from [HealthLog](https://github.com/MBombeck/HealthLog): mood on a timeline with a day panel and ranges; from [ourschool](https://github.com/DGAzr/ourschool): journal entry + teacher reply as the mood substrate for a class heatmap.
- **Availability model** - from [easyappointments](https://github.com/alextselegidis/easyappointments): time-slot generation, conflict checks and an admin calendar for facility bookings.
- **POS transaction shape** - from [opensourcepos](https://github.com/opensourcepos/opensourcepos): sale → line items → stock decrement → payment record for the cafeteria, mirroring the existing `transactions` table.
- **Soft gating** - from [duolingo-clone](https://github.com/sanidhyy/duolingo-clone): hearts/energy-style limits and practice mode to pace quests.
- **Offline-first option** - from [openpath](https://github.com/Markgatcha/openpath): SQLite + Tauri packaging and a PWA install path for low-connectivity campuses.

## Contribution targets

Repos that are missing something EduVibe Hub already has, with the exact gap:

1. [classroomio/classroomio](https://github.com/classroomio/classroomio) - no XP/coin economy, no reward shop or marketplace, no mood check-in/teacher mood trend, no facility booking. It is the most active AGPL LMS here and already Tailwind-based, so a gamification module would fit its dashboard.
2. [frappe/lms](https://github.com/frappe/lms) - courses/quizzes/certificates only: no student currency, shop, mood heatmap or booking. A "points + shop" app for Frappe would be a sizeable, well-scoped contribution.
3. [guillermoscript/lms-front](https://github.com/guillermoscript/lms-front) - has the coin store but no cafeteria/POS redemption, no facility booking, and no mood check-in or class mood heatmap for teachers.
4. [Markgatcha/openpath](https://github.com/Markgatcha/openpath) - no mood check-in/heatmap, no cafeteria, no facilities booking; also no Supabase adapter for teams that want hosted Postgres.
5. [DGAzr/ourschool](https://github.com/DGAzr/ourschool) - has points/ shop / mood reflections but no facilities booking, no cafeteria, and no XP/level progression like EduVibe's quest ladder.

Not recommended as a contribution target: [HabitRPG/habitica](https://github.com/HabitRPG/habitica) - its README states public pull-request submissions are paused as of 2026-08-04, and it has a no-AI-generated-code policy.

## Worth studying (closed products, max 3)

These are not OSS and are not in the OSS table; study their UX only.

- **ClassDojo** - https://www.classdojo.com - points/behavior feedback and teacher/parent dashboards; the classroom-economy vocabulary students already know.
- **Classcraft** - https://www.classcraft.com - RPG framing for classroom behavior and team quests.
- **Duolingo** - https://www.duolingo.com - streak, league and gem/shop retention loops; the best reference for keeping a currency loop motivating.

## Verified vs unverified

Verified from the repositories on 2026-12-16 (repo API metadata and/or README/LICENSE/package.json): repo URL, license, stack, last push, stars and feature lists for all 13 ranked rows and the appendix rows below.

Unverified / open questions:

- **Habitica license split** - resolved for the commit date: `develop` HEAD is ebba0cab (2026-12-15, v5.53.1 line). Its GitHub license field is still NOASSERTION because code (GPL-3.0) and art (CC BY-NC-SA) are licensed separately.
- **SkillTree mechanics** - resolved: [skilltreeplatform.dev](https://skilltreeplatform.dev/) documents points, badges, levels (percentage- or point-based), subjects, learning paths and self-reporting (checked 2026-12-16). The in-repo README stays minimal.
- **Oppia gamification** - still unverified: the repo has no README at its root (root file listing, 2026-12-16), and XP/badges/streaks are not stated in repo metadata, so they were not counted in feature overlap.
- **ourschool frontend framework** - resolved: `frontend/package.json` lists React 19, Vite 8, TypeScript and Tailwind v4 (2026-12-16); the backend is Python/FastAPI.
- **classroom-token-hub license** - resolved: its LICENSE file is PolyForm Noncommercial 1.0.0 (2026-12-16). Non-OSI, non-commercial reuse only.
- **ClassroomIO current Supabase use** - resolved: `packages/db/package.json` uses Drizzle ORM + `postgres` + Better Auth with no Supabase dependency (2026-12-16); a `supabase-to-betterauth` migration script remains from the old stack. The repo's LICENSE file is AGPL-3.0 even though the root package.json says MIT.
- **HealthLog styling** - resolved: `package.json` lists Tailwind v4 (`tailwindcss`, `@tailwindcss/postcss`) and shadcn (2026-12-16).
- **"ANIMA" gamified LMS** - could not be verified on GitHub under that name (several unrelated ANIMA projects exist); not included.
- **Cafeteria module** - no OSS school-cafeteria module was found in the searches; opensourcepos is a generic POS proxy, not a cafeteria product.

## Appendix: verified but not ranked

Metadata from the GitHub repo API on 2026-12-16 (or the repo page where noted). Not ranked because they are heavyweight domain platforms or adjacent tools that add no gamification signal beyond the shortlist.

| Repo | License | Stack | Last commit | Stars | Note |
|---|---|---|---|---|---|
| [moodle/moodle](https://github.com/moodle/moodle) | GPL-3.0 | PHP | 2026-12-15 | 7,719 | The LMS baseline; gamification arrives via plugins, not core |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms) | AGPL-3.0 | Ruby | 2026-11-10 | 6,949 | Large LMS; no student economy in core |
| [learningequality/kolibri](https://github.com/learningequality/kolibri) | MIT | Python/JS | 2026-12-16 | 1,208 | Offline-first learning app; no gamification/currency |
| [openeducat/openeducat_erp](https://github.com/openeducat/openeducat_erp) | NOASSERTION | Python/Odoo (HTML) | 2026-11-25 | 921 | School ERP (fees, library, admin); license not OSI-clear |
| [francoisjacquet/rosariosis](https://github.com/francoisjacquet/rosariosis) | GPL-2.0 | PHP | 2026-12-03 | 660 | SIS: grades, attendance, scheduling |
| [GibbonEdu/core](https://github.com/GibbonEdu/core) | GPL-3.0 | PHP | 2026-12-09 | 650 | School management platform |
| [OS4ED/openSIS-Classic](https://github.com/OS4ED/openSIS-Classic) | No license file | PHP | 2026-12-14 | 355 | SIS; no license means no reuse rights |
| [zuramai/kelaskita](https://github.com/zuramai/kelaskita) | MIT | Laravel (Blade) | 2024-05-31 | 106 | **Excluded by the 24-month rule** (last push > 24 months ago) |

Also seen and excluded: [adilmohak/django-lms](https://github.com/adilmohak/django-lms) (archived by its owner, 2024-10-01 last push).

## Appendix: scoring matrix

Sub-scores 1-5 (F feature, S stack, A activity, L license/community, D design). Overall = weighted × 20, rounded.

| Repo | F | S | A | L | D | Overall |
|---|---|---|---|---|---|---|
| lms-front | 4.5 | 5 | 4.5 | 5 | 5 | 94 |
| openpath | 5 | 4 | 4.5 | 4 | 5 | 92 |
| ourschool | 4.5 | 3.5 | 4.5 | 4 | 4 | 84 |
| duolingo-clone | 4 | 4 | 4 | 5 | 3.5 | 81 |
| skills-service | 4 | 2.5 | 4.5 | 5 | 4 | 78 |
| classroomio | 3.5 | 3.5 | 5 | 4.5 | 3.5 | 78 |
| habitica | 4 | 2 | 4.5 | 4.5 | 5 | 77 |
| frappe/lms | 3.5 | 2 | 5 | 4.5 | 3.5 | 72 |
| classroom-token-hub | 4 | 2 | 4.5 | 2 | 4 | 70 |
| oppia | 3 | 2 | 5 | 5 | 3 | 68 |
| HealthLog | 2.5 | 3 | 5 | 3 | 4 | 66 |
| opensourcepos | 2 | 1.5 | 4.5 | 4 | 3.5 | 55 |
| easyappointments | 2 | 1.5 | 4.5 | 4 | 3 | 54 |
