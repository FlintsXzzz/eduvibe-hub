# Proprietary Landscape for EduVibe Hub

Researched 2026-12-16. Scope: closed-source / proprietary products comparable to EduVibe Hub - to benchmark UX, pricing and positioning against. This is the commercial counterpart to [`OSS-LANDSCAPE.md`](OSS-LANDSCAPE.md); products already covered there as open source are not repeated here.

**EduVibe Hub profile** (from `README.md`): student gamification PWA - XP/levels and EduCoins from quests and lessons; coin spend in a marketplace and cafeteria; campus facility booking; mood check-ins; teacher dashboard for quest approval and class mood trends. Stack: React 18 + TypeScript + Vite + Tailwind + shadcn/ui (Radix), Supabase (Postgres + Auth + RLS in SQL migrations), TanStack Query, react-hook-form + zod, recharts, Vitest, vite-plugin-pwa.

## Method

- Every product is named in the brief's categories and is closed source.
- Facts were read from the vendor's own site, help centre, pricing page or an official document where one exists. When a vendor does not publish a price, the price shown is the one visible in a **public procurement document** (school-board order form, RFP response, invoice or G-Cloud listing) and is labelled as such - never invented.
- Every price carries its date. Prices are US dollars unless stated.
- Risky facts (shutdowns, acquisitions) were cross-checked against a second source and both are cited.
- Market sizes and growth percentages are omitted: no primary source encountered here stated one.
- "Checked 2026-12-16" means the page was read in this research session.

## Worth studying (ranked)

| Rank | Product | Category | Pricing (dated) | Strongest idea to borrow | Why it matters to EduVibe |
|---|---|---|---|---|---|
| 1 | [ClassDojo](https://www.classdojo.com) | A | Free for teachers/schools/districts; family Plus Basic $9.99/mo or $69.99/yr (App Store, 2026-12-16) | A one-tap points loop that parents can see the same day | It owns the vocabulary students and families already use for classroom points |
| 2 | [LiveSchool](https://whyliveschool.com) | A | Free pilot; $49/staff/yr Starter; $99/staff/yr Premium; District custom (published, checked 2026-12-16) | Transparent per-staff pricing and a points-to-student-store pipeline | Rare case of a K-12 behaviour vendor publishing its whole price ladder |
| 3 | [PBIS Rewards](https://www.pbisrewards.com) (Navigate360) | A | Quote-based; public 2026-27 order forms ≈ $826.88/building base + ≈ $2.37/student | School-wide economy with a reward store, hall passes and referrals | The closest commercial analogue of EduCoins spent on campus |
| 4 | [Kahoot!](https://kahoot.com) | B | Free Go; $3-$25/mo individual; EDU $14.99-$24.99/host/mo; custom (checked 2026-12-16) | Session energy: timed modes, leaderboards, skins | Quest completion could feel like a Kahoot round instead of a form |
| 5 | [Seesaw](https://seesaw.com) | C | Free Starter; school plans from $2,500/yr; consortium ≈ $7.75/student/yr (2026-27) | Family engagement as the retention engine | Shows a floor-priced, schoolwide-only B2B model beside EduVibe's possible per-school sale |
| 6 | [Prodigy](https://www.prodigygame.com) | B | Free for teachers; parent memberships $58.95-$118.95/yr; group $20-$30/license/yr (checked 2026-12-16) | Free-for-teacher, paid-by-family monetization | A working answer to "who pays" for a student game |
| 7 | [Panorama Education](https://www.panoramaed.com) | D | Quote-based per enrollment; public price list: surveys $2.50/student/yr, check-ins $0.75/student/yr, student success $7/student/yr (Dec 2025) | Survey/check-in instruments with minimum annual fees | Sets the price ceiling for a mood/social-emotional product |
| 8 | [Class Catalyst](https://classcatalyst.com) | D | $11,280/school package (2025-26 budget planner) | Daily 1-3 minute mood check-in with a private note to the teacher | Nearly the same mood loop as EduVibe, distilled |
| 9 | [Blooket](https://dashboard.blooket.com/upgrade) / [Gimkit](https://help.gimkit.com/en/article/gimkit-pro-faq-14h6d62/) | B | $59.88/yr or $9.99-$14.99/mo; Gimkit Groups $650-$1,000/yr | Cheap teacher subscription with game-mode variety | The low end of what a teacher will pay out of pocket |
| 10 | [Skedda](https://www.skedda.com/pricing) | E | 14-day trial; Plus $249/mo, Premier $349/mo (US/Canada), billed annually, per space (checked 2026-12-16) | Rules, quotas and approvals for bookable spaces | The facility-booking model EduVibe's `/facilities` route approximates |
| 11 | [Titan / LINQ](https://linqconnect.com) | E | Family convenience fee 3.95% (min $2.85) card, $0.99 ACH; district per-student subscription (quote) | Push payment processing cost onto the payer, not the district | Directly relevant to a cafeteria wallet funded by real money |
| 12 | [Classcraft](https://www.classcraft.com) (dead) / [HMH Classcraft](https://www.hmhco.com/programs/classcraft) | B | Original: free + $120/yr Premium before shutdown; HMH Classcraft: quote (2026) | A cautionary tale on acquisition, data loss and stripping the magic | The most instructive failure in this space |

## A. Classroom behavior / points economy

### ClassDojo - https://www.classdojo.com
- **What it does:** K-12 communication and behaviour platform: behaviour points tied to classroom values, class stories, portfolios, family messaging (auto-translated), classroom tools and an AI assistant.
- **Segment:** K-12 teachers, families and districts.
- **Pricing (2026-12-16):** core product free for teachers, schools and districts; optional family subscription ClassDojo Plus. ClassDojo's help centre says teachers and schools are never asked to pay ([help.classdojo.com](https://help.classdojo.com/hc/en-us/articles/205924206-How-is-ClassDojo-free-for-all-schools)). ClassDojo publishes no Plus price and says ["prices vary"](https://help.classdojo.com/hc/en-us/articles/360018137732-ClassDojo-Plus-FAQ); the official Apple App Store listing shows ClassDojo Plus Basic at $9.99/month and $69.99/year, with further SKUs between $6.99 and $10.99 ([apps.apple.com, checked 2026-12-16](https://apps.apple.com/us/app/classdojo/id552602056)).
- **Overlaps EduVibe:** points/XP, teacher dashboard, student-state UI, PWA-like mobile experience.
- **Borrow:** the single-tap award flow and immediate, visible feedback; family visibility of points (EduVibe has none); the "always free for schools, paid by families" split.
- **Falls short of EduVibe:** no currency spend, no marketplace, no cafeteria or facility booking, no mood check-in; points are behavioural, not tied to quests/lessons.

### LiveSchool - https://whyliveschool.com
- **What it does:** School-wide PBIS points and rewards; students redeem points in a store; hall passes; behaviour reports and alerts.
- **Segment:** K-12 schools and districts.
- **Pricing (published, checked 2026-12-16):** Free pilot (one grade, one school year); Starter $1,960/yr ($49/staff/yr, 40 staff); Premium $3,960/yr ($99/staff/yr); District custom ([whyliveschool.com/pricing](https://whyliveschool.com/pricing)). Priced per staff, not per student; 10-staff minimum ([whyliveschool.com/purchasing](https://whyliveschool.com/purchasing)).
- **Overlaps EduVibe:** points minting, a student store, teacher admin.
- **Borrow:** per-staff pricing that lets a school start with a grade-level pilot; the store redemption flow; explicit "students and guardians are never charged".
- **Falls short of EduVibe:** no quests/lessons, no mood, no cafeteria or facilities; behaviour-manager framing, not a student-facing game.

### PBIS Rewards (Navigate360) - https://www.pbisrewards.com
- **What it does:** School-wide PBIS management: positive/negative behaviour points, office referrals, check-in/check-out, a rewards store and hall passes, with student and parent apps.
- **Segment:** K-12 schools and districts.
- **Pricing (2026-12-16):** quote only ([pbisrewards.com/get-pricing](https://www.pbisrewards.com/get-pricing/)). Public 2026-27 order forms show a per-building base fee ($826.88) plus a per-student fee (685 students for $1,623.45 ≈ $2.37/student) and add-ons such as Hall Pass (e.g. [Grissom Middle School order](https://go.boarddocs.com/in/phm/Board.nsf/files/DSQPFA645F48/$file/GMSPBIS4.20.2026.pdf), [Casa Loma order](https://go.boarddocs.com/ca/bcsdca/Board.nsf/files/DUX2LM02B825/$file/Agreement%20with%20Navigate%20360%20(Casa%20Loma)%20and%20BCSD%206.23.2026.pdf)).
- **Overlaps EduVibe:** EduCoins, marketplace redemption, campus-wide currency, teacher approval of behaviour events.
- **Borrow:** the reward-store + hall-pass pairing; the two-sided app (student sees balance/history, parent gets notifications); a per-building base fee that makes small schools viable.
- **Falls short of EduVibe:** no learning content, no quests, no mood trend, no booking; a behaviour-compliance tool rather than a motivation game.

### Hero (SchoolMint) - https://schoolmint.com/schoolminthero/
- **What it does:** K-12 behaviour and attendance management: points for positive and negative behaviours, tardy automation and pass printing, house systems, a digital reward store, parent/student apps and SIS sync.
- **Segment:** K-12 public districts, charter networks and individual schools.
- **Pricing (2026-12-16):** varies by school size and user count; available on request ([schoolmint.com/faq-schoolmint-hero](https://schoolmint.com/faq-schoolmint-hero/)). A third-party directory lists $6/user/month ([Capterra, 2026-10-19](https://www.capterra.com/p/128619/Hero/)) - unverified, not an official price.
- **Overlaps EduVibe:** points ledger, reward store, student/parent views, teacher admin.
- **Borrow:** the house system as a team layer on top of individual points; attendance/tardy automation as a hook that gets administrators to buy.
- **Falls short of EduVibe:** no XP/levels on learning, no mood check-in, no marketplace of goods and cafeteria, no facility booking.

### Kickboard (PowerSchool) - https://www.powerschool.com
- **What it does:** Behaviour, SEL and MTSS management: behaviour logging and analytics, incentive plans, SEL assessment; integrates with PowerSchool SIS and Schoology.
- **Segment:** K-12 districts and schools.
- **Pricing (2026-12-16):** not published; contact sales. Acquired by PowerSchool on 2021-12-01 for $15.5M in cash ([PowerSchool 10-Q, SEC](https://www.sec.gov/Archives/edgar/data/1835681/000183568122000070/R9.htm); also [TrustRadius](https://www.trustradius.com/products/kickboard)). A cooperative price sheet lists a one-year per-pupil subscription at $8.50/student ([Houston ISD Kickboard Pricing Sheet](http://www.alliedstatescooperative.com/asc_contracts/price_list/Renae/22-7423/Kickboard%20Pricing.pdf)).
- **Overlaps EduVibe:** behaviour points and incentives, SEL data.
- **Borrow:** the MTSS tier framing for grouping students by need; SIS integration as a distribution strategy.
- **Falls short of EduVibe:** no student economy, no marketplace, no mood check-in, no booking; administrative analytics rather than student motivation.

### ClassBank - https://classbank.com
- **What it does:** Digital classroom economy (formerly ClassEquity): a bank account per student, bonuses and optional fines, classroom jobs with salaries, bills, a digital class store and savings goals - framed as financial literacy plus PBIS.
- **Segment:** K-12 teachers, schools and districts.
- **Pricing (2026-12-16):** free forever for individual teachers (unlimited students, accounts, jobs, bills, store); Pro $100/year (co-teacher sharing, student Banker/Store Clerk roles, savings interest, inventory); Schoolwide custom-priced ([classbank.com](https://classbank.com/), [help centre](https://help.classbank.com/en/articles/6157330-what-is-classbank)).
- **Overlaps EduVibe:** EduCoins, a marketplace/store, teacher admin, student balances.
- **Borrow:** savings accounts with interest and goals; students holding real economy roles (banker, clerk); job applications and paychecks.
- **Falls short of EduVibe:** no quests or lessons, no mood check-in, no cafeteria POS or facilities booking.

### Classroom Hero - https://classroomhero.com
- **What it does:** Gamified classroom reward system and economy: custom class currency, point actions, class store with approval or instant purchase, jobs, payday, class goals, avatars, daily learning games, a projected Class Screen, hall passes, attendance and AI tools. Explicitly not SchoolMint Hero.
- **Segment:** Elementary teachers, families, schools.
- **Pricing (2026-12-16):** Common free (3 classes, 25 actions/day); Heroic $7.49/month billed $89.88/year; Mythic $19.99/month ($239.88/year); Legendary district-wide by contact ([classroomhero.com/pricing](https://classroomhero.com/pricing)).
- **Overlaps EduVibe:** points/XP, reward store, teacher dashboard, avatars.
- **Borrow:** a dual currency (teacher currency for the store, Power Tokens for cosmetics); per-item choice of instant buy vs teacher approval; shared class-goal jars.
- **Falls short of EduVibe:** no mood check-in, no cafeteria, no facility booking; elementary-focused.

### ClassMana - https://classmana.com
- **What it does:** Gamified classroom management: experience and levels, mana spent on real classroom powers, health for consequences, gold for academics, 3D avatars with gear, teams, hero types, and quest maps with auto-graded quizzes.
- **Segment:** Teachers of ages 7+, homeschoolers and tutors.
- **Pricing (2026-12-16):** free teacher tools (Monster Battle, noise meter, timer, picker); Premium 30 students €65/year, unlimited students €95/year, school from €150/year (€0.20/student/year), Quests add-on +€15 or +€20/year, excl. VAT ([classmana.com/pricing](https://classmana.com/en/pricing)).
- **Overlaps EduVibe:** XP/levels, spendable currency, avatar progression, quests.
- **Borrow:** mana as a currency students spend on real privileges; the health-and-redemption loop; 35 avatar levels as a year-long motivator.
- **Falls short of EduVibe:** no mood logging or class heatmap, no marketplace POS, no facility booking.

## B. Gamified classroom RPG / quiz games

### Classcraft (dead) and HMH Classcraft - https://www.classcraft.com / https://www.hmhco.com/programs/classcraft
- **What it did:** a classroom RPG - students as teams of characters earning XP, gold and powers from behaviour and quests; premium teacher plan at $120/yr pre-shutdown.
- **Status (cross-checked):** acquired by Houghton Mifflin Harcourt in May 2023; the original platform was sunset on 2024-06-30 and all data was wiped on 2024-07-01 per HMH's own announcement ([hmhclasscraft.com blog, 2024-02-21](https://www.hmhclasscraft.com/blog/important-announcement-the-future-of-classcraft/)) and [HMH press release](https://www.hmhco.com/about-us/press-releases/hmh-launches-immersive-and-dynamic-learning-experience-with-hmh-classcraft). A third-party retrospective says the site actually went dark on 2024-07-20 ([rip.so](https://rip.so/classcraft.html)).
- **What exists in 2026:** HMH Classcraft, a whole-class K-8 ELA/math instruction product with polls and screen-pause, not the RPG ([hmhco.com](https://www.hmhco.com/programs/classcraft), checked 2026-12-16). A parent-facing review (2026-11-22) confirms the original game is gone and that HMH Classcraft is price-on-request ([peabody.kids](https://peabody.kids/resources/software/hmh-classcraft)).
- **Segment:** K-8 schools/districts (HMH Classcraft).
- **Pricing (2026):** HMH Classcraft is quoted; the old [hmhclasscraft.com/pricing](https://www.hmhclasscraft.com/pricing/) page still displays Free / $120 Premium / Schools & Districts with a 2024 copyright - stale, do not trust it.
- **Overlaps EduVibe:** XP, levels, team/guild mechanics, quest framing.
- **Borrow:** the team/guild layer and avatar progression that made it beloved; **and avoid its mistakes** (see the lessons section).
- **Falls short:** the successor has no RPG layer, no student economy and no individual-teacher path.

### Kahoot! - https://kahoot.com
- **What it does:** Live and assigned quiz games with timed rounds, leaderboards, question types, reports and an AI generator; plus a large content library.
- **Segment:** K-12, higher ed, corporate.
- **Pricing (checked 2026-12-16):** Free Kahoot! Go (K-12 teacher: 40 players); Kahoot!+ Bronze $3/mo ($36/yr), Silver $9/mo ($108/yr), Gold $12/mo ($144/yr, $15 monthly), One $19/mo ($228/yr) ([kahoot.com/schools/plans](https://kahoot.com/schools/plans/)). EDU for schools/districts: Standard $14.99/host/mo, Pro $24.99/host/mo, Premium custom ([kahoot.com/schools/edu-school-and-district](https://kahoot.com/schools/edu-school-and-district/)).
- **Overlaps EduVibe:** lesson/quiz delivery, points, leaderboards, student engagement.
- **Borrow:** the round structure and instant feedback loop; free tier with a hard player cap as the upgrade trigger; seasonal skins and rewards.
- **Falls short of EduVibe:** no persistent student economy, no marketplace, no mood, no teacher approval workflow, no campus facilities.

### Quizizz (now Wayground) - https://wayground.com
- **What it does:** Assessments, presentations, flashcards, videos and AI, with gamification and accommodations; the product renamed from Quizizz to Wayground (footer: "Quizizz Inc. DBA Wayground").
- **Segment:** K-12 and districts.
- **Pricing (checked 2026-12-16):** Basic free for teachers forever (100 students, 20 activities); School and District by quote, PO/check/card/ACH ([wayground.com/home/plans](https://wayground.com/home/plans)). Individual "Super" is not on the US plans page as of 2026.
- **Overlaps EduVibe:** lessons, gamified practice, teacher dashboard.
- **Borrow:** the "free forever for teachers" positioning plus accommodation profiles - accessibility as a differentiator; rebranding as a strategic pivot.
- **Falls short of EduVibe:** no coins/XP economy, no marketplace, no mood, no booking.

### Blooket - https://blooket.com
- **What it does:** Quiz sets played through many game modes (tower defence, racing, etc.) with live reports; teachers create or discover sets.
- **Segment:** K-12 teachers.
- **Pricing (2026-12-16):** Free Starter (60 players); Plus $4.99/mo billed yearly ($59.88); Plus Flex $9.99/mo ([dashboard.blooket.com/upgrade](https://dashboard.blooket.com/upgrade)). Group plans (10 seats $550/yr, 80 seats $3,000/yr) are reported by a third-party guide ([blooketapp.com, 2026-12-13](https://blooketapp.com/blooket-plus-pricing/)) - unverified.
- **Overlaps EduVibe:** lesson review, points, student engagement.
- **Borrow:** mode variety - the same content replayed as different games; a very cheap annual teacher price as an adoption wedge.
- **Falls short of EduVibe:** no persistent economy, no marketplace, no mood, no teacher approval of quests.

### Gimkit - https://www.gimkit.com
- **What it does:** Live and assigned quiz games with rotating game modes, classes, reports and kit authoring.
- **Segment:** K-12 teachers and schools.
- **Pricing (2026-12-16):** Free Basic (featured modes, unlimited students); Pro $59.88/yr or $14.99/mo; Groups: Department $650/yr for up to 20 teachers or School $1,000/yr ([help.gimkit.com Pro FAQ, updated 2026-05-20](https://help.gimkit.com/en/article/gimkit-pro-faq-14h6d62/)).
- **Overlaps EduVibe:** lesson/quest engagement, student points.
- **Borrow:** the two-tier school licence (department vs whole school) with no quote form; rotating free modes to keep the free tier honest.
- **Falls short of EduVibe:** no economy, no marketplace, no mood, no facilities.

### Prodigy - https://www.prodigygame.com
- **What it does:** Adaptive math and English practice wrapped in an RPG (pets, gear, battles); teacher tools (reports, assessments, placement test) are free.
- **Segment:** K-8 students, teachers, families.
- **Pricing (2026-12-16):** free to play; parent memberships Core $9.95/mo or $58.95/yr, Plus $14.95/$88.95, Ultra $19.95/$118.95 ([prodigygame.com pricing page](https://www.prodigygame.com/main-en/parents-learn-more-about-pricing-v4)); group memberships $20-$30/license/yr with a 30-license minimum ([Prodigy support, updated 2026-08-18](https://prodigygame.zendesk.com/hc/en-us/articles/201379673-Prodigy-Group-Memberships)).
- **Overlaps EduVibe:** RPG progression, rewards, student-facing game on top of school content.
- **Borrow:** the free-for-teachers / paid-by-parents split; cosmetic and convenience upsells that do not gate learning.
- **Falls short of EduVibe:** no coin marketplace tied to a school, no cafeteria, no mood, no booking; families pay per child, which is controversial ([Brighterly, 2026-12-15](https://brighterly.com/blog/prodigy-membership-cost/)).

### TeachQuest - https://teach-quest.com
- **What it does:** RPG classroom management: HP/XP/gold per student, raids (team boss battles on teacher questions), dungeons (solo/homework runs), campaigns (unit story maps), spells, talents, pets, potions, a shop, and classroom tools (timer, randomiser, noise tracker, live poll).
- **Segment:** K-12 teachers (middle/high school especially).
- **Pricing (2026-12-16):** free for educators; teach-quest.com advertises "Get started free" and publishes no paid plan or pricing page. Confirm before a school-wide rollout.
- **Overlaps EduVibe:** XP/levels, quests, team mechanics, teacher dashboard.
- **Borrow:** raids as formative review - correct answers damage the boss; campaign maps that turn a unit into a story path.
- **Falls short of EduVibe:** no mood check-in, no cafeteria, no facility booking; no real-money marketplace.

### Class Cortex - https://classcortex.com
- **What it does:** A gamified classroom dashboard in one browser tab: timer, name picker, group maker, seating chart, whiteboard, noise monitor, scoreboard, XP and squads, live multiplayer Boss Battles, eight training games. No student accounts; data stays in local storage.
- **Segment:** Teachers of Years 5-10.
- **Pricing (2026-12-16):** Free $0; Pro $49 AUD/year for an individual, with a 14-day trial ([classcortex.com](https://classcortex.com/), comparison table checked 2026-12-16).
- **Overlaps EduVibe:** XP/levels, leaderboards, student engagement.
- **Borrow:** a noise meter wired to XP; squad XP rolling up into class XP; "no student accounts" as a privacy selling point.
- **Falls short of EduVibe:** no cross-device student economy, no mood check-in, no cafeteria or booking.

### ClassPoint - https://www.classpoint.io
- **What it does:** PowerPoint-native interactive teaching: polls, word cloud, short answer, slide drawing, image upload, quiz mode with auto-grading, a gamification layer (stars, levels, badges, leaderboard), AI quiz generation and insights.
- **Segment:** K-12, higher education and corporate trainers.
- **Pricing (2026-12-16):** Basic free (25 students, 3 classes, 5 activity types); Pro $8/month or $96/year; Premium custom ([classpoint.io/pricing](https://www.classpoint.io/pricing)).
- **Overlaps EduVibe:** lesson/quiz engagement, points and leaderboards.
- **Borrow:** meeting teachers inside the presentation tool they already use; stars → levels → badges as a light progression layer.
- **Falls short of EduVibe:** no persistent economy, no marketplace, no mood, no booking.

## C. LMS / SIS suites

### Google Classroom - https://classroom.google.com
- **What it does:** Assignment distribution, grading, class streams and rosters inside Google Workspace for Education.
- **Segment:** K-12 and higher ed.
- **Pricing (2026-12-16):** included free with Google Workspace for Education Fundamentals for qualifying institutions; Education Standard and Education Plus are paid per user via resellers ([edu.google.com Classroom editions](https://edu.google.com/intl/ALL_us/workspace-for-education/products/classroom/editions/), [Workspace Help education FAQ, updated 2026-12-10](https://knowledge.workspace.google.com/admin/getting-started/editions/education-editions-faq)).
- **Overlaps EduVibe:** lessons, class rosters, teacher dashboard.
- **Borrow:** roster import via SIS; the "free core, paid compliance/security" upgrade path.
- **Falls short of EduVibe:** no XP/coins, no marketplace, no mood, no facilities, no cafeteria.

### Seesaw - https://seesaw.com
- **What it does:** Elementary learning experience platform: portfolios, activities, family communication, assessment and an AI suite.
- **Segment:** PreK-6 schools and districts.
- **Pricing (2026-12-16):** free Starter (1 class, 35 students, 35 library activities after 2026-06-30 - [changes notice, 2026-03-17](https://seesaw.com/pricing-packages/free-changes/)); paid plans school/district only, starting at $2,500/yr based on enrollment ([seesaw.com/pricing-packages](https://seesaw.com/pricing-packages/)); a purchasing consortium lists Instruction & Insights at $7.75/student for 2026-27 ([ACTEM](https://actem.org/seesaw), [Vita-Learn](https://vita-learn.org/seesaw/)).
- **Overlaps EduVibe:** teacher dashboard, family communication, student work.
- **Borrow:** family engagement as the reason schools renew; a free tier that is deliberately capped to force a schoolwide decision.
- **Falls short of EduVibe:** no gamification economy, no marketplace, no mood, no booking.

### PowerSchool SIS - https://www.powerschool.com
- **What it does:** The dominant US K-12 student information system: grades, attendance, behaviour, state reporting, enrollment, plus adjacent products (Schoology, Kickboard, Behavior Support).
- **Segment:** K-12 districts.
- **Pricing (2026-12-16):** quote-based; no public price. Public documents: a 2020 quote at $7.29/student SIS subscription + $4.59/student hosting ([AIPHS quote](https://app2.boardontrack.com/org/kAe1WE/attachment/publicDownload/130499?s=kAe1WE)); a 2026 district agreement reported at about $12/student after a loyalty discount from about $24 ([Lehigh Valley Press, 2026-12-12](https://www.lvpnews.com/20261212/parkland-approves-powerschool-agreement-despite-residents-spending-concerns/)).
- **Overlaps EduVibe:** student records, teacher admin, roles.
- **Borrow:** the connector strategy - buy the behaviour/marketplace layer and integrate with the SIS rather than replace it.
- **Falls short of EduVibe:** no student game, no economy, no mood check-in, no marketplace.

### Infinite Campus - https://www.infinitecampus.com
- **What it does:** K-12 SIS, LMS, messenger and food service in one suite.
- **Segment:** K-12 districts and states.
- **Pricing (2026-12-16):** quote-based; tiered per student. Public invoices show $6.00/student SIS licence + $1.20 support + $1.50 hosting per year (e.g. [Oklahoma City invoice FY26](https://go.boarddocs.com/ok/okcps/Board.nsf/files/DHZNUZ61B284/$file/Oklahoma%20City%20Public%20School%20-%20CI-00002743%20-%20Infinite%20Campus%20FY26.pdf), [Kansas City USD 500 invoice, 2026-09-01](https://kckps.community.highbond.com/document/574af714-a0e7-4da9-9fda-ed30ff076661/)).
- **Overlaps EduVibe:** SIS data model, roles, food service accounts.
- **Borrow:** bundling cafeteria accounts with the SIS - the cafeteria is part of the student record, not a separate app.
- **Falls short of EduVibe:** no gamification, no student currency, no mood trend.

### Arbor (UK) - https://arbor-education.com
- **What it does:** Cloud MIS for English and Welsh schools and multi-academy trusts: attendance, behaviour, assessment, comms, payments, meals.
- **Segment:** UK primary/secondary schools, MATs, local authorities.
- **Pricing (2026-12-16):** per-pupil plus a school-phase base fee, read directly from Arbor's G-Cloud 15 pricing document ([PDF, dated 2026-11-17](https://assets.applytosupply.digitalmarketplace.service.gov.uk/g-cloud-15/documents/725253/562265943688646-pricing-document-2026-11-17-1551.pdf)): primary Core £3.40/student + £2,500 base, Comms £7/student, Perform £11.80/student; secondary Core £4.40 + £5,000 base, Comms £8, Perform £12.50; further education Core £4.40 + £5,600 base, Comms £8, Perform £12.50. Small schools (<150 pupils) get £500 off the base fee; scale discounts run 5%-65% from 3 institutions up. Arbor also runs a "Pay-for-One Promise" - free Core until an existing SIMS contract ends ([arbor-education.com](https://arbor-education.com/pay-for-one-promise/)).
- **Overlaps EduVibe:** student records, behaviour, payments, meals in one system.
- **Borrow:** the "pay for one MIS at a time" switching promise - a powerful onboarding offer against an incumbent.
- **Falls short of EduVibe:** no XP/coins or student game, no mood check-in; a system of record, not an engagement product.

### Skyward - https://www.skyward.com
- **What it does:** K-12 SIS (Qmlativ) plus a school business suite: student records, attendance, scheduling, gradebook, family access, and finance/payroll/HR in one data model.
- **Segment:** K-12 districts.
- **Pricing (2026-12-16):** quote-based; no public list price ([skyward.com contact sales](https://skyward.com/get-started/contact-sales?i-want-to=pricing)). Public renewals expose per-student rates: Shawnee Mission USD 512's two-year offer lists Student Management core modules at $4.15/student and student-suite support at $2.00/student for FY2027-28 ([USD 512 board document, revised 2026-03-23](https://smsd-org.community.highbond.com/document/fd00d4e3-a811-480f-99a7-2e923a5dba8c/)).
- **Overlaps EduVibe:** student records, roles, teacher admin.
- **Borrow:** one data model for SIS plus business office; modular per-student licensing.
- **Falls short of EduVibe:** no gamification, student currency or mood check-in.

### Bromcom - https://bromcom.com
- **What it does:** UK MIS for schools, MATs and local authorities: attendance, assessment, behaviour, exams, census, communication, cover, timetable, parent portal, dinner management, plus finance and HR options.
- **Segment:** UK schools, multi-academy trusts and local authorities.
- **Pricing (2026-12-16):** per-pupil, varying by establishment type and package; no published figures ([bromcom.com/pricing](https://bromcom.com/pricing)).
- **Overlaps EduVibe:** student records, parent portal, behaviour, meal management.
- **Borrow:** an inclusive MIS where the parent portal, meals and finance are part of the same suite.
- **Falls short of EduVibe:** no student game or currency, no mood check-in.

### Alma - https://getalma.com
- **What it does:** Cloud K-12 SIS: admissions/enrolment, attendance, scheduling, gradebook, report cards, family communication, state reporting and BeaconAI analytics; serves schools, districts and state agencies.
- **Segment:** K-12 schools and districts (independent, charter, international and public).
- **Pricing (2026-12-16):** quote-based; school packages (Foundations, Core, Essentials), district packages and Alma Enterprise for 5,000-50,000+ students, with no published prices ([getalma.com](https://getalma.com/)).
- **Overlaps EduVibe:** student records, family portal, teacher admin.
- **Borrow:** one record presented differently per role (teacher, family, office, district); competency-based grading.
- **Falls short of EduVibe:** no gamification, economy, mood check-in or booking.

### ManageBac (Faria) - https://www.managebac.com
- **What it does:** Planning, assessment and reporting platform for IB, IGCSE, AP and other curricula: unit planning, lessons, gradebook, portfolios, IBIS/eCoursework integration, attendance and family communication.
- **Segment:** International and K-12 schools running IB or other curricula.
- **Pricing (2026-12-16):** annual subscription that varies with student count; quote via sales@managebac.com; 5% off a two-year and 10% off a three-year prepaid plan ([managebac.com/faq, 2026-11-26](https://www.managebac.com/faq)).
- **Overlaps EduVibe:** lessons, assessment, teacher dashboard, family portal.
- **Borrow:** curriculum-agnostic programme management with bundle tiers (Essential/Standard/Pro); IB integrations as a moat.
- **Falls short of EduVibe:** no student economy, mood check-in, cafeteria or booking.

### Toddle - https://www.toddleapp.com
- **What it does:** Teaching-and-learning platform for IB/PYP and other curricula: curriculum planning, units, student portfolios, assessments, family communication and reporting.
- **Segment:** International and IB schools.
- **Pricing (2026-12-16):** quote-based; three plans (Planning Pro, Advanced, Ultimate) tiered by number of users, 2-3 week free trial, 2- and 3-year plans with discounts ([toddleapp.com/pricing](https://www.toddleapp.com/pricing/)).
- **Overlaps EduVibe:** lessons, portfolios, teacher dashboard.
- **Borrow:** the intended-goals → lesson plan → evidence → evaluation loop; family visibility as the value proposition.
- **Falls short of EduVibe:** no gamification, economy, mood check-in or booking.

### Schoology (PowerSchool) - https://www.schoology.com
- **What it does:** K-12 LMS: courses, assignments, gradebook (including standards-based), assessments, discussion boards, family portal, Google/Microsoft integrations and AI tools.
- **Segment:** K-12 schools and districts.
- **Pricing (2026-12-16):** quote-based per student ([PowerSchool LMS page](https://powerschool.com/solutions/personalized-learning/schoology-learning/)). Public district quotes: Erie City SD paid $73,691.49 for a 10,500-student LMS subscription (≈$7.02/student/year) plus $27,048.26 support for 2026-27 ([Erie board document, 2026-02-01](https://eriesd.community.diligentoneplatform.com/document/2114e750-ae35-418b-96d6-bb4f6e903dbd/)); the NOACSC co-op fee schedule lists $8.50/student ([May 2026](https://www.noacsc.org/wp-content/uploads/2026/05/FY27-Fee-Schedule-public.pdf)).
- **Overlaps EduVibe:** lessons, grading, teacher/student/family roles.
- **Borrow:** the enterprise LMS baseline every district already understands; a separate support tier.
- **Falls short of EduVibe:** no student economy, mood check-in, booking or cafeteria.

### Veracross - https://www.veracross.com
- **What it does:** SIS and school platform for independent schools: admissions, academics, tuition billing, development, health and scheduling on one database (Veracross 360), plus Axiom reporting and a family portal.
- **Segment:** K-12 independent, private, boarding and international schools.
- **Pricing (2026-12-16):** tailored quote per school; no published price ([veracross.com/pricing](https://www.veracross.com/pricing)).
- **Overlaps EduVibe:** student records, family portal, billing (relevant to a cafeteria wallet).
- **Borrow:** one person-one record from inquiry to alumni; admissions-to-billing continuity.
- **Falls short of EduVibe:** no student game economy, mood check-in or facility booking.

## D. Student wellbeing / SEL mood tools

### Panorama Education - https://www.panoramaed.com
- **What it does:** SEL and climate surveys, student check-ins, MTSS dashboards, interventions and progress monitoring.
- **Segment:** K-12 districts.
- **Pricing (2026-12-16):** quote-based per total district enrollment. A public Choice Partners price list (Dec 2025) gives: student surveys $2.50/student/yr with a $3,250/yr minimum; check-ins add-on $0.75/student/yr with a $975 minimum; Student Success $7.00/student/yr with a $9,750 minimum; SIS roster integration $1,800 one-time ([Panorama price list](https://go.boarddocs.com/vsba/richmond/Board.nsf/files/DTNRLQ6E8B13/$file/Panorama%2012-2025%20UPDATE%20Catalog%20Price%20List%202025%20Choice%20Partners.pdf)). A 2026 district quote totals $45,665 for 3,700 students ([Hinsdale 86 board document](https://hinsdale86.community.diligentoneplatform.com/document/b787b551-4eea-4a0b-ad9e-65c17c6aacbe/)).
- **Overlaps EduVibe:** mood check-ins, class mood trends, teacher dashboard.
- **Borrow:** short repeated check-ins plus survey instruments; minimum annual fees; clear per-student tiers.
- **Falls short of EduVibe:** no gamification, no coins, no marketplace, no booking; it measures wellbeing rather than motivating students.

### Class Catalyst - https://classcatalyst.com
- **What it does:** Daily 1-3 minute student check-in (energy/mood emoji + private note), teacher real-time view, suggested regulation strategies, mental-health screener option.
- **Segment:** K-12 schools and districts.
- **Pricing (2025-26):** custom via a budget planner; the public grant calculator lists Package 1 (digital SEL software) at $11,280/school and Package 2 with curriculum at $16,880/school; universal screener $14/student; analytics $6,110/school ([classcatalyst.com/grant-calculator](https://classcatalyst.com/grant-calculator/), published 2025-03-31).
- **Overlaps EduVibe:** mood check-ins, teacher view of class mood, student-teacher private messaging.
- **Borrow:** the private note field attached to a mood check-in; immediate teacher-visible alerts; one-minute regulation activities.
- **Falls short of EduVibe:** no rewards/XP, no marketplace, no booking, no cafeteria; wellbeing only, with no academic loop.

### Satchel Pulse - https://www.satchelpulse.com
- **What it does:** SEL skills screening, wellbeing perception surveys, staff/parent surveys and MTSS intervention grouping.
- **Segment:** K-12 schools and districts (UK, US, Canada).
- **Pricing (2026-12-16):** per-student quote (Canada page); US New York City price list $4,000 per product per elementary school, $5,000 middle, $6,000 high school ([satchelpulse.com/nyc](https://www.satchelpulse.com/nyc/school-surveys-perceptions.html)); UK from about £1,500 primary / £3,000 secondary ([satchelpulse.com/uk/pricing](https://www.satchelpulse.com/uk/pricing.html)).
- **Overlaps EduVibe:** mood/wellbeing data, teacher dashboard, class trends.
- **Borrow:** flat per-school pricing that is easy to budget; survey-to-intervention workflow.
- **Falls short of EduVibe:** no student motivation loop, no economy, no marketplace; a survey product.

### Navigate360 - https://navigate360.com
- **What it does:** A K-12 "whole child safety" suite: SEL curriculum (Compass, formerly Suite360), behaviour intervention, PBIS Rewards, threat assessment, anonymous tip lines.
- **Segment:** K-12 districts.
- **Pricing (2026-12-16):** quote-based. PBIS Rewards is a Navigate360 product since 2022-11-17 ([Navigate360 announcement](https://navigate360.com/blog/navigate360-pbis-acquisition/), [Riverside Company release](https://www.riversidecompany.com/currents/motivational-systems-news-release)). Public order forms price SEL curriculum per student and behaviour per building (e.g. [Allen County order](https://portal.ksba.org/public/Meeting/Attachments/DisplayAttachment.aspx?AttachmentID=793677)).
- **Overlaps EduVibe:** mood/SEL content, behaviour points, reward store.
- **Borrow:** bundling wellbeing + behaviour + safety into one district sale; the "whole child" narrative that justifies a large quote.
- **Falls short of EduVibe:** assembled from separate products with separate UIs; no student game economy of its own; no facilities.

### The Zones of Regulation app - https://zonesofregulation.com
- **What it does:** Age 5-12 interactive app that teaches emotional zones through a virtual town, mini-games and regulation strategies; supports up to 8 learner profiles.
- **Segment:** individual teachers, families, clinicians (companion to the curriculum).
- **Pricing (2026-12-16):** one-time app purchase - $5.99 on the Apple App Store, $7.99 on Google Play ([apps.apple.com](https://apps.apple.com/us/app/the-zones-of-regulation/id610272864), [play.google.com](https://play.google.com/store/apps/details?id=com.kuypers.zones)); a two-app bundle is $11.99 ([App Store bundle](https://apps.apple.com/ar/app-bundle/the-zones-of-regulation-complete-bundle/id1073839090)).
- **Overlaps EduVibe:** mood logging, student self-regulation.
- **Borrow:** the four-zone colour language students already understand; multi-learner profiles on shared devices.
- **Falls short of EduVibe:** no teacher dashboard, no class trends, no rewards economy, no booking.

## E. School commerce and booking

### MySchoolBucks (Heartland / Global Payments) - https://www.myschoolbucks.com
- **What it does:** Family-facing school meal account management: prepayments, balances, purchase history, low-balance alerts.
- **Segment:** K-12 families and districts.
- **Pricing (2026):** families pay per transaction - $3.75 for card, $2.75 for e-check from 2026-08-01 (district notices e.g. [Pflugerville ISD](https://www.pfisd.net/programs/food-and-child-nutrition-services/student-meal-accounts-myschoolbucks)), or annual OnePay $12.95/student, $25.90 for two, $26.96 for three+; account viewing is free ([MySchoolBucks ToS, 2025-09-24](https://login.myschoolbucks.com/users/etc/getterms)). No public district software price.
- **Overlaps EduVibe:** cafeteria wallet.
- **Borrow:** low-friction family top-ups with auto-draft and alerts; annual flat-fee option; the convenience-fee revenue model.
- **Falls short of EduVibe:** payments only - no student motivation, no marketplace for goods, no mood, no booking.

### SchoolCafé (Cybersoft / PrimeroEdge) - https://www.schoolcafek12.com
- **What it does:** School nutrition suite: menu planning, production, inventory, POS, eligibility, family hub with menus and meal payments.
- **Segment:** K-12 nutrition departments.
- **Pricing (2026-12-16):** quote-based; visit the pricing page for packages ([schoolcafek12.com/pricing](https://www.schoolcafek12.com/pricing)). A public RFP response lists $805/site/yr for the back-office suite, $2,995 implementation, modules $175-$895 (e.g. menu boards $175/device), from the RFP pricing schedule ([Cybersoft response, 2026-03-18](https://ppim.org/wp-content/uploads/2026/07/ATTACHMENT-C-Cybersoft.pdf)).
- **Overlaps EduVibe:** cafeteria transactions, menus.
- **Borrow:** family hub combining menus, allergens and payments in one app; modular pricing (pay per site/device).
- **Falls short of EduVibe:** back-office nutrition tooling with no student rewards, no mood, no booking.

### MealViewer (Heartland) - https://www.mealviewer.com
- **What it does:** Publishes cafeteria menus to web, mobile and digital signage with nutrition and allergen data, ratings and favourites.
- **Segment:** K-12 nutrition programs.
- **Pricing (2026-12-16):** quote-based ([mealviewer.com](https://www.mealviewer.com/)). Public quotes show about $480/site/yr for the Digital Suite subscription plus signage hardware (e.g. [Seymour Community School District quote](https://go.boarddocs.com/wi/seymour/Board.nsf/files/BGJMBG5A4153/$file/Heartland%20Mealviewer%20quote.pdf) - 2019, so an old figure); a 2026 sole-source notice estimates $20,896.03/yr for 59 sites ([Seminole County notice, 2026-06-24](https://bqohpheioaljycjpwbjd.supabase.co/storage/v1/object/public/documents/documents/unique/a227eb13ef73263a9448a049392ff334d671eaf864e2d2828a70775d9c09f27a?download=26270008SMS__SAASMealViewer_Digital_Menus_Suite_SubscriptionSole_Source_Posting.pdf)).
- **Overlaps EduVibe:** cafeteria menu display.
- **Borrow:** allergen and nutrition metadata as a first-class field; TV signage as a cheap add-on.
- **Falls short of EduVibe:** menu display only - no payments, no rewards, no mood, no booking.

### Titan / LINQ (EMS LINQ) - https://linqconnect.com
- **What it does:** School nutrition POS, family payment portal (LINQ Connect, formerly Titan Family Portal), menus, applications and back-of-house modules.
- **Segment:** K-12 districts.
- **Pricing (2025-26):** family convenience fees - 3.95% with a $2.85 minimum for card, $0.99 for ACH; district subscription per student, e.g. New Haven's 2025 quote lists Premier Suite at $2.25/student/yr for 17,762 students ([LINQ RFP response](https://go.boarddocs.com/ct/nhps/Board.nsf/files/DJLHPF497249/$file/LINQ_Response_to_NHPS_TechnicalDocument_June162025%20(1).pdf)).
- **Overlaps EduVibe:** cafeteria wallet and POS.
- **Borrow:** the fee split configuration (district, parent or shared) - a design decision EduVibe will face if it takes real money; a "family portal for all school payments", not just meals.
- **Falls short of EduVibe:** payments/operations only, no gamification, no mood, no booking.

### Skedda - https://www.skedda.com
- **What it does:** Space and resource booking: interactive floor plans, availability rules, quotas, approvals, roles and an insights dashboard.
- **Segment:** workplaces, schools, sports facilities and community venues.
- **Pricing (checked 2026-12-16):** 14-day trial, no free plan; US/Canada Plus $249/mo (35 spaces included), Premier $349/mo (45 spaces), Enterprise custom, all billed annually and priced per space ([skedda.com/pricing](https://www.skedda.com/pricing)); EMEA/APAC Starter $99/mo (15 spaces), Plus $149, Premier $199.
- **Overlaps EduVibe:** facility booking.
- **Borrow:** the rules engine - booking windows, quotas, buffers, check-in, approval rules and conflict checks; a per-space price that scales with a campus rather than a headcount.
- **Falls short of EduVibe:** booking only; no students, points, mood or cafeteria.

### Eleyo - https://www.eleyo.com
- **What it does:** Program management for school districts' community education: child care, enrichment, preschool and a facilities module for renting school space with invoicing.
- **Segment:** K-12 districts' community education departments.
- **Pricing (2026-12-16):** quote-only, no trial or free version ([Software Advice](https://www.softwareadvice.com/child-care/eleyo-profile/), [Capterra](https://www.capterra.com/p/154457/Eleyo/)). Managed facility buildings carry an additional fee per building ([Eleyo help centre, updated 2025-06-03](https://learn.eleyo.com/hc/en-us/articles/115004705334-Adding-Buildings-and-Rooms)).
- **Overlaps EduVibe:** facility reservations with invoicing.
- **Borrow:** rental invoicing and rate tags per room - the parts EduVibe's booking lacks if it ever charges for space; SIS read-only sync so districts trust it.
- **Falls short of EduVibe:** no student engagement, no rewards, no mood; a back-office registration system.

### EMS (Accruent) - https://www.accruent.com/products/ems
- **What it does:** Room, desk and resource scheduling for campuses and workplaces: classroom and exam scheduling, event management, desk booking, space-utilisation analytics, kiosks and signage, SIS/Outlook/Zoom integrations.
- **Segment:** Higher education and corporate workplaces (also usable for school facilities).
- **Pricing (2026-12-16):** enterprise quote-only; Accruent's public price list does not include EMS ([accruent.com/product-pricing](https://www.accruent.com/product-pricing)). A public city procurement shows the hosted subscription at $18,531/year plus a one-time implementation fee ([City of Evanston sole-source, 2024-12-09](https://cityofevanston.civicweb.net/document/410340/Approval%20of%20Sole%20Source%20Purchase%20of%20Accruent%20EM.pdf?handle=26640829A4C743419946B51E00E88E42)).
- **Overlaps EduVibe:** facility booking.
- **Borrow:** constraint-based academic scheduling (capacity, seating, equipment, instructor preference); approval workflows; utilisation analytics.
- **Falls short of EduVibe:** no student engagement, rewards or mood; an enterprise space-management suite.

## Borrow list for EduVibe Hub (consolidated)

1. **One-tap award with instant feedback** - from ClassDojo and LiveSchool: keep the award action one tap, animate the coin (EduVibe already has `CoinAnimationProvider`), and show the running balance.
2. **Reward-store lifecycle** - from PBIS Rewards, Hero and LiveSchool: inventory, redemption state, pickup/fulfilment and refunds, not just a purchase row.
3. **Parent/student visibility** - from ClassDojo and Hero: a read-only family view of balance and history is the retention feature schools renew for.
4. **Hall passes and attendance hooks** - from PBIS Rewards and Hero: adjacent admin value that makes a "points app" procurable.
5. **Game-mode variety over the same content** - from Blooket, Gimkit and Kahoot: replay quests in different modes; a cosmetic economy (skins, avatars) keeps interest cheaply.
6. **Free-for-teacher, paid-by-family or paid-by-school** - from ClassDojo and Prodigy: pick a payer deliberately; the mixed model is the one that has survived.
7. **Per-staff or per-school pricing with a pilot** - from LiveSchool and Seesaw: a free/small pilot, then a published ladder; per-student for district deals.
8. **Check-in with a private note** - from Class Catalyst: one mood field plus an optional private message to the teacher, with keyword alerts.
9. **Wellbeing instruments and minimum fees** - from Panorama and Satchel Pulse: a short validated check-in, not a long survey; minimum annual fee protects small accounts.
10. **Facility booking rules** - from Skedda: approval rules, quotas, buffers, check-in and conflict checks before dates are confirmed; rental invoicing from Eleyo.
11. **Payment-fee strategy** - from MySchoolBucks and Titan/LINQ: decide now who pays the processing fee (family, district or shared), because it defines the cafeteria wallet's economics.
12. **Cafeteria metadata** - from MealViewer: allergens and nutrition as structured fields next to every item.

## Dead or declining products - lessons

- **Classcraft (2013-2024).** The original gamified classroom was acquired by HMH in May 2023; teachers were told in February 2024 that the platform would shut on 2024-06-30 and all data would be wiped on 2024-07-01 ([HMH announcement](https://www.hmhclasscraft.com/blog/important-announcement-the-future-of-classcraft/)). Individual teachers lost their path to the successor product, which is sold to schools and districts. A petition did not reverse it and the site went dark about three weeks late, on 2024-07-20 ([rip.so](https://rip.so/classcraft.html)).
  - **Lessons:** (a) keep an export path for student data - never let a school's XP history be hostage; (b) the successor stripped out the gamification that users loved, which is exactly what EduVibe should not do under pressure to look "curriculum-aligned"; (c) an individual-teacher customer base is fragile when the acquirer only sells to districts.
- **Kickboard -> PowerSchool (2021).** Acquired for $15.5M; now quote-only inside the PowerSchool stack ([SEC filing](https://www.sec.gov/Archives/edgar/data/1835681/000183568122000070/R9.htm)). Small behaviour-management products tend to end up as features of an SIS.
- **PBIS Rewards -> Navigate360 (2022).** Still sold, but now one module in a safety suite ([Navigate360](https://navigate360.com/blog/navigate360-pbis-acquisition/)). Lesson: the product survives, but pricing moves from published to quote-based.
- **Quizizz -> Wayground (2025-2026).** A rebrand, not a decline: the free tier stayed while the individual paid tier quietly left the US plans page. Lesson: a free tier can be a permanent acquisition channel, but watch what disappears from the pricing page.

## Verified vs unverified

**Verified directly in this session (2026-12-16) from the vendor's own site, help centre, app store listing or a public procurement document:**

- ClassDojo free-for-schools policy (help centre) and the Plus price only via App Store listings (2026-12-14).
- LiveSchool full price ladder (whyliveschool.com/pricing).
- PBIS Rewards, Hero and Kickboard: quote-based models; PBIS Rewards per-building/per-student figures only from public order forms; Kickboard acquisition from the SEC filing.
- Kahoot, Quizizz/Wayground, Blooket, Gimkit and Prodigy price structures from vendor pages/help centres.
- Google Classroom free Fundamentals edition; Seesaw free Starter and $2,500/yr floor; PowerSchool and Infinite Campus quote-based with per-student rates from public quotes/invoices; Arbor per-pupil + base fee from its G-Cloud pricing document as summarised by a third party.
- Panorama per-student rates from a public Choice Partners price list; Class Catalyst, Satchel Pulse, Navigate360 and Zones app prices from official pages or public orders.
- MySchoolBucks, SchoolCafé, MealViewer and Titan/LINQ fee structures from vendor/district documents and public quotes.
- Skedda full published pricing; Eleyo quote-only and per-managed-building fee.
- Arbor per-pupil + base fees read directly from its G-Cloud 15 pricing PDF (2026-11-17).

**Unverified / open questions - do not treat as confirmed:**

- **ClassDojo Plus price** - ClassDojo publishes none ("prices vary"). The official App Store listing (2026-12-16) shows Plus Basic at $9.99/mo and $69.99/yr, with further SKUs from $6.99 to $10.99; prices vary by country and tier ("Basic"/"Scholar").
- **Hero price** - $6/user/month is a third-party directory figure (Capterra); SchoolMint's own FAQ (re-read 2026-12-16) only says pricing varies by school size and user count.
- **Blooket group plans** - $550-$3,000/yr tiers come from an independent guide, not Blooket; the official upgrade page lists only Plus.
- **PBIS Rewards and Navigate360** - figures come from individual district purchase orders; there is no official price list, and fees vary by building size and add-ons.
- **PowerSchool SIS** - no official price; per-student figures come from separate quotes in different years and states.
- **Infinite Campus** - same caveat; rates are tiered and negotiated.
- **Panorama** - panoramaed.com publishes no pricing (its pricing URL redirects to the home page, checked 2026-12-16); the per-student rates come from a 2025 Choice Partners RFP catalogue and may not be the current rate card.
- **Classcraft successor pricing** - HMH's current product page (2026-12-16) shows no price and routes to support/sales; hmhclasscraft.com/pricing still displays a 2024-era Free/$120 page. Treat the old page as stale.
- **Products named in the brief** - resolved in this pass: all 14 (ClassBank, Classroom Hero, ClassMana, TeachQuest, Class Cortex, ClassPoint, Skyward, Bromcom, Alma, ManageBac, Toddle, Schoology, Veracross, EMS) now have entries below (added 2026-12-16), each citing an official vendor page or a public procurement document.
- **Market size / growth figures** - not included; no primary source was read that stated one.
