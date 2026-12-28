# EduVibe Hub

[Bahasa Indonesia](README.id.md)

[![Live demo](https://img.shields.io/badge/demo-eduvibe--hub.vercel.app-000?logo=vercel)](https://eduvibe-hub.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A student gamification web app: students earn XP and EduCoins by completing
quests and lessons, spend coins in a marketplace and on campus facilities, log
their mood and keep daily streaks, and teachers approve quest rewards and watch
class mood trends from a dashboard.

Built with React 18 + TypeScript + Vite, styled with Tailwind CSS and shadcn/ui
components, backed by Supabase (Postgres + Auth + Row Level Security).

## Stack

- **Frontend**: React 18, TypeScript, Vite, React Router
- **UI**: Tailwind CSS, shadcn/ui (Radix primitives), lucide icons, framer-motion, sonner toasts
- **State / data**: React Context (student demo state), TanStack React Query, Supabase JS client
- **Backend**: Supabase (Postgres, Auth, RLS policies defined in `supabase/migrations/`)
- **Forms / validation**: react-hook-form + zod
- **Charts**: recharts
- **Testing**: Vitest + Testing Library (jsdom)
- **PWA**: vite-plugin-pwa (`usePWAInstall` hook)

## Features by route

Routes are declared in `src/App.tsx`:

| Route | Page | Access |
| --- | --- | --- |
| `/auth` | Sign in / sign up (`Auth`) | Public |
| `/` | Home dashboard (`Index`) | Protected (signed-in) |
| `/learning` | Lessons (`Learning`) | Protected |
| `/quests` | Available quests + my submissions (`Quests`) | Protected |
| `/market` | Marketplace and cafeteria (`Market`) | Protected |
| `/facilities` | Campus facilities (`Facilities`) | Protected |
| `/admin` | Teacher dashboard: command center, quest approval, class mood trend (`TeacherDashboard`) | Teacher/admin only |
| `*` | Not found (`NotFound`) | Public |

Protected pages render inside `MainLayout` (bottom nav on mobile, desktop
sidebar). `ProtectedRoute` requires a signed-in user; `TeacherRoute` additionally
requires a teacher/admin role (see `src/components/routing/RouteGuards.tsx`).
Routes are lazy-loaded behind a `Suspense` fallback.

## Local development

Requirements: Node.js and npm.

```sh
npm install
cp .env.example .env.local   # then fill in real values
npm run dev
```

Environment variables (names only — see `.env.example`):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

These are `VITE_`-prefixed, so Vite inlines them into the public client bundle by
design. The Supabase anon/publishable key is meant to be public; real access
control is Row Level Security on the database, not key secrecy
(`src/integrations/supabase/client.ts`). If the URL or key is missing the app
throws at load time (a `vite build` still succeeds with missing env vars).

### Supabase setup

The database schema lives in `supabase/migrations/` (21 migrations, including a
reconstructed baseline `20260215000000_remote_baseline.sql` that supplies objects
which originally existed only on the hosted project). Apply them
with the Supabase CLI (`supabase db reset` for a local stack, or `supabase db push`
against a linked project) and configure the connection in `supabase/config.toml`.
Tables include `profiles`, `user_roles`, `market_items`, `transactions`,
`quest_submissions`, `mood_logs`, `notifications`, `facility_bookings`,
`redemptions` and class tables, all guarded by RLS policies.

## Scripts

From `package.json`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build (`vite build`) |
| `npm run build:dev` | Development-mode build |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |

## Architecture

`src/App.tsx` composes providers in this order:

`QueryClientProvider` → `TooltipProvider` → `AuthProvider` (Supabase auth
session) → `StudentProvider` → `CoinAnimationProvider` → `BrowserRouter`.

- **Auth**: `src/hooks/useAuth.tsx` wraps the Supabase session; `RouteGuards`
  consumes it to gate routes.
- **Data**: Supabase client in `src/integrations/supabase/client.ts`; server
  state is fetched with React Query. Types in `src/integrations/supabase/types.ts`
  are generated from the database.
- **Student state**: `src/context/StudentContext.tsx` holds the student's XP,
  level, EduCoins, mood and transaction history in React state, seeded with
  demo values (`defaultState`). The home page hydrates XP and level from
  `profiles.xp`, which is credited server-side by `approve_quest_submission`;
  the wallet reads `profiles.balance`. The context's own coin actions remain
  client-side demo behavior.

## Security

See [`docs/SECURITY-REVIEW.md`](docs/SECURITY-REVIEW.md) for the full review of
generated Supabase types vs. migrations, including the `buy_item` SECURITY
DEFINER analysis. A read-only verification checklist is provided in
[`scripts/check-remote-objects.sql`](scripts/check-remote-objects.sql) for
running against the live project's SQL editor. The remote-state checks are
**currently unverified** in this environment (no Supabase credentials); the
review document explains how to close them.

## Testing

`npm test` runs Vitest: 62 tests in 10 files covering route guards
(`src/components/routing/RouteGuards.test.tsx`), the student context / XP curve
(`src/context/StudentContext.test.tsx`), auth (`src/hooks/useAuth.test.tsx`),
marketplace and cafeteria (`MarketplaceSection.test.tsx`,
`CafeteriaSection.test.tsx`), facility booking, the mood check-in / mood
history / streak cards, and the teacher dashboard.
CI runs on CircleCI (`.circleci/config.yml`): a `test-node` job (`npm test`)
followed by a `build-node` job (`npm run build`).

## Project docs

- [`docs/OSS-LANDSCAPE.md`](docs/OSS-LANDSCAPE.md) - verified open-source projects to benchmark and borrow from
- [`docs/PROPRIETARY-LANDSCAPE.md`](docs/PROPRIETARY-LANDSCAPE.md) - commercial counterparts, pricing and lessons
- [`docs/ROADMAP.md`](docs/ROADMAP.md) - what is shipped, next and later
- [`docs/CONTRIBUTION-TARGETS.md`](docs/CONTRIBUTION-TARGETS.md) - matching issues and PRs in other OSS repos
- [`docs/SECURITY-REVIEW.md`](docs/SECURITY-REVIEW.md) - Supabase types vs migrations review

## Contributing

Contributions are welcome — see [`CONTRIBUTING.md`](.github/CONTRIBUTING.md)
for setup, the "`good first issue`" label in the issue tracker for
newcomer-sized tasks, and `CODE_OF_CONDUCT.md` for community rules.
Please run `npm test`, `npm run lint`, and `npm run build` before opening
a pull request.

Live demo: <https://eduvibe-hub.vercel.app>
