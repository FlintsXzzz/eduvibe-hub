# EduVibe Hub Roadmap

Drafted 2026-12-16 from [`OSS-LANDSCAPE.md`](OSS-LANDSCAPE.md) and
[`PROPRIETARY-LANDSCAPE.md`](PROPRIETARY-LANDSCAPE.md). Each item names the product the idea
was borrowed from. Status is honest: shipped means merged and tested, in progress means a
lane is running, todo means not started.

## Shipped this cycle

- [x] Quest reward crediting: `approve_quest_submission()` SECURITY DEFINER, pays XP + coins exactly once, Reward ledger row, notification (openpath, lms-front)
- [x] Server XP/level: `profiles.xp` + home screen derives level from the existing curve (lms-front)
- [x] Facility booking persistence: `facility_bookings` with a unique slot index, date chips, cancel-own (easyappointments)
- [x] Marketplace redemption lifecycle: inventory -> ready -> picked up -> refund via definer RPC (ourschool)
- [x] Student mood timeline on the home page (HealthLog)
- [x] Cafeteria quantity + receipt + sold-out state (opensourcepos)
- [x] Streak card + one mood check-in per day via the `check_in_mood` RPC (duolingo-clone)

## Next up (ranked by value / effort)

1. **Family / parent view** - read-only parent access to points, balance and mood summary (ClassDojo, Seesaw). The strongest commercial differentiator in both landscapes; needs an RLS design pass first.
2. **House / team layer** - group students into houses with shared points on top of individual ones (Hero by SchoolMint, live school house points).
4. **Redemption notifications** - notify buyer when an item is ready and seller when one is pending (PBIS Rewards two-sided app).
5. **Admin facilities calendar** - teacher/admin view of all bookings with cancel (easyappointments admin calendar).
6. **Cafeteria stock management UI** - restock/delist items instead of SQL-only (opensourcepos inventory).
7. **Quest soft gating** - daily submission limits enforced by the guard trigger, not the client (duolingo hearts model).
8. **Offline-first option** - local queue for check-ins on flaky campus Wi-Fi, or a Tauri packaging path (openpath).

## Later

- Multi-tenancy per school (lms-front subdomain model) before any B2B pilot.
- i18n (Seesaw, ClassroomIO are multilingual).
- Additions to the achievement system: badge artwork, certificates (skills-service, oppia).
- Verify remaining unverified facts in both landscape docs before quoting prices externally.

## Positioning notes

- Price ladders to compare against: LiveSchool $49/$99 per staff/yr, PBIS Rewards ~$826/building + ~$2.37/student, Seesaw floor $2,500/yr, ClassDojo free-for-schools/family-paid, Kahoot EDU $14.99-$24.99/host/mo.
- Working monetization patterns seen: free-for-teacher + family-paid (ClassDojo, Prodigy); per-staff with a free pilot (LiveSchool); schoolwide-only floor pricing (Seesaw).
- Dead-product lesson: Classcraft's RPG was retired after acquisition and the data wiped - keep an export path and do not let a single vendor own the student record.
- Contribution opportunities in other repos: see [`CONTRIBUTION-TARGETS.md`](CONTRIBUTION-TARGETS.md).
