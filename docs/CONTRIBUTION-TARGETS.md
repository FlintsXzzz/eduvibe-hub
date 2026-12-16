# Contribution Targets - OSS landscape

Researched 2026-12-16. Method: swept the open issues/PRs of the 12 shortlisted repos from
[`OSS-LANDSCAPE.md`](OSS-LANDSCAPE.md) through the authenticated GitHub API (`list_issues`,
first page per repo), then matched titles against EduVibe's feature vocabulary with
word-boundary matching (so "question" does not count as "quest"). Every row below was
returned by the API; numbers, titles and links are exact.

## Existing issues/PRs that match EduVibe features

| Repo | # | Type | Title | EduVibe match | Why it is a fit |
|---|---|---|---|---|---|
| [guillermoscript/lms-front](https://github.com/guillermoscript/lms-front) | 1053 | issue | Groups P4: streaks, challenge of the week, notifications | streaks | We just built streak logic - compare designs and offer the math/edge-case handling (weekend gaps, timezone day boundaries) |
| [guillermoscript/lms-front](https://github.com/guillermoscript/lms-front) | 1049 | issue | EPIC: Challenge groups, leaderboards and weekly rhythm | leaderboards | Their EPIC is the same weekly-rhythm loop as our quests + streak; good place to comment with our XP curve experience |
| [DGAzr/ourschool](https://github.com/DGAzr/ourschool) | 29 | issue | (Feature Request-Low Priority) PWA App | PWA | EduVibe is already a `vite-plugin-pwa` app with an install banner - the exact pattern they are missing |
| [MBombeck/HealthLog](https://github.com/MBombeck/HealthLog) | 2029 | issue | [Feature] Add more choice of which sections the mood entry shows | mood/wellness | Our MoodCheckIn already has a configurable-shaped entry; we can share the field-selection UX |
| [alextselegidis/easyappointments](https://github.com/alextselegidis/easyappointments) | 2010 | issue | Request-and-approve booking mode (provider approval with deadline and auto-cancel) | facilities | Our facility bookings + teacher/staff approval model is the same workflow |
| [alextselegidis/easyappointments](https://github.com/alextselegidis/easyappointments) | 1969 | issue | Link-only services: hidden from list but bookable via direct link | facilities | Mirrors hiding staff-only rooms in the facilities grid |
| [timwonderer/classroom-token-hub](https://github.com/timwonderer/classroom-token-hub) | 1922 | issue | Store Manage Items cards show raw Markdown in the description preview | store | Our marketplace renders item descriptions - same class of rendering bug, easy PR |
| [classroomio/classroomio](https://github.com/classroomio/classroomio) | 1798 | issue | Store featured courses and learning paths in organization-owned tables | store (multi-tenant) | Same multi-tenant RLS pattern as our class/teacher scoping |
| [oppia/oppia](https://github.com/oppia/oppia) | 28390 | issue | [Acceptance CI Failure]: practice-question-submitter/check-contribution-stats-download-certificate | badges (weak) | Only a CI failure touching the certificate/badge flow - low relevance, listed for completeness |

## New issues worth filing (gaps the landscape showed)

- **Markgatcha/openpath** - no mood check-in or class mood heatmap; no cafeteria; no facilities booking. The mood heatmap is the smallest standalone addition and matches what we built in `TeacherDashboard`/`WellnessHeatmap`.
- **guillermoscript/lms-front** - coin store exists but no redemption/pickup/refund lifecycle. Our `redemptions` migration is a ready-made design to reference.
- **frappe/lms** - no student currency, reward shop or mood heatmap; a "points + shop" app would be a well-scoped contribution.
- **ourschool** - PWA (already issue #29) and no facilities booking.

## Not recommended

- **HabitRPG/habitica** - README states public pull-request submissions are paused (2026-08-04) and there is a no-AI-generated-code policy.

## Limits

- One page of open items per repo (API default page), so this is a sample, not an exhaustive list.
- Title-based matching only; a relevant issue phrased without our vocabulary would be missed.
- Open state as of 2026-12-16; re-run before acting on any row.
