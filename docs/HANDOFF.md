# Handoff log

Newest entry on top. Format and rules: `AGENTS.md` §7. Read the last 5 entries before you start.
The pre-pivot log («إنصاف», 4–5 Dec 2026) is in git history at commit `c2b4967`.

---

### [2026-12-07 06:20 Riyadh] Claude (Opus 5.5) — Real attachments and interactive progress
- Branch/PR: claude/project-thread-be7lcj / see PR
- Done: `components/attachments.tsx` (upload with drag and drop, viewer for PDF/image/text, approve or return with note, version history) used on tasks, monthly reports, messages and evidence, licence documents, inspector visits, agreements. Bytes in IndexedDB (`lib/files.ts`), metadata in store `attachments`. `components/progress.tsx` (segmented tracks with hover/tap detail per unit, ledger, period strip, ring) used in CoverageList, trainee home, plan, office licence. Meter gains a threshold marker for risk scores.
- Contract: added `Attachment`, `AttachmentStatus` types (additive). Store key bunyan-data-v10. Rule helper `planItemEvidence`.
- Checks: typecheck ✓ · lint ✓ · test ✓ (44 passed) · build ✓
- Next: BUNYAN review on phone.
- Open questions for BUNYAN: none

### [2026-12-07 03:20 Riyadh] Claude for BUNYAN — Merge PRs 27 and 26 into one product
- Branch/PR: `claude/project-thread-c4936u` / see PR "Merge hearings calendar, circulars and requests into the new shell"
- Done: PR 27 merged to main; PR 26 merged on top with conflicts resolved (types, seed, store, nav, shell). Requests and messages are one page per role («الرسائل والطلبات», tabs «من الهيئة» / «طلباتي»; authority «المراسلات والطلبات»); old `/…/requests` URLs redirect there. Calendar and circulars are rail items with unread counts. The trainee home two-week strip now reads the same store hearings as the sessions calendar (office registration shows on both) and links to «التقويم الكامل». Store key `bunyan-data-v9`.
- Checks: typecheck ✓ · lint ✓ · test ✓ (44) · build ✓
- Next: rehearse the demo path end to end on production.
- Open questions for BUNYAN: REQUEST_SLA_DAYS=5, JUSTIFY_DAYS=7, Art. 29 clause wording (unchanged).

### [2026-12-07 03:30 Riyadh] Claude for BUNYAN — UX pass 2 from the team's user test
- Branch/PR: `claude/project-thread-0ylhqu` / PR "Act on the user-test feedback across all portals"
- Done:
  - Services rail: grouped items with counts per role, sand context header (trainee month bar, office capacity), mobile tab bar with a «المزيد» sheet.
  - Correspondence: `/trainee|office|authority/messages`. The authority asks both parties for a justification or evidence; replies (reason, text, attachment) come back through the system; the authority accepts, asks for more, logs a call, or assigns an inspector visit. Replaces «سجّل تواصلًا/سجّل تبريرًا». Case file `/authority/escalations/[id]`.
  - Verification queue grouped per trainee, with one evidence request for all flagged sessions and bulk confirm.
  - Supplementary training: per-trainee planner with every same-city office that practises the case type (available, full with free date, or not hosting with an invite), radio-card picker, 1–2 month periods, follow-up period when a period ended short.
  - Tripartite agreement page for each party, Nafath-style signature with a request number, host conflict register (auto-match against the home office's clients, host decides each potential match), authority review then approval.
  - Coverage rows: the state chip sits beside its case type; a finished period with fewer cases than required now reads «انتهت الفترة · ينقص N» instead of «مكتمل» (the 3/4 bug).
  - Supervisor licence review `/office/licence/[id]`: six sections to review before the declaration; return with a note shows on the trainee licence page.
  - Interactive two-week calendar: hover/focus details, click a day for an agenda with links to the task or report.
  - Fuller pages: monthly report (side summary, past months, richer task cards), inspector home and history, office seats (round timeline, capacity), graduate home (ranked seats, licence stepper).
  - Contract (additive): Placement.signatures/conflict; Signature; ConflictEntry; ConflictRegister; SessionClaim.evidenceThreadId; LicenceApplication.supervisorReview/returnedNote; Thread; ThreadKind; Message. Store key `bunyan-data-v8`.
  - Seed: account `acc-host` (بدر العتيبي, مكتب ميثاق); office o6 «مكتب سَنَد» (Jeddah, not hosting) with supervisor s6; HOST_CASES, OFFICE_CLIENTS, THREADS, MESSAGES; placement pl4 (proposed); inspector visit v1 moved to o5 (Jeddah) and two past visits added.
- Checks: typecheck ✓ · lint ✓ · test ✓ (41) · build ✓
- Next: rehearse the demo path with the new messages and agreement steps.
- Open questions for BUNYAN: `JUSTIFY_DAYS = 7` (days to answer a justification request) is a new rule in `lib/domain/rules.ts`; confirm the number. Agreement clause 2 cites Art. 29 of the executive regulation as fact; confirm the wording with the lawyer.
### [2026-12-07 03:20 Riyadh] Claude for BUNYAN — Hearings calendar, circulars and requests (from the «منصة محامي» review)
- Branch/PR: `claude/project-thread-dauzar` / see PR "Add hearings calendar, circulars and requests"
- Done:
  - Reviewed the «منصة محامي» service-provider guide (145 pages). It is an office practice-management tool; kept only what serves the trainee journey and dropped cases, clients, finance and HR.
  - `/trainee/calendar`: month grid with Najiz hearings, task due dates and the report deadline; .ics download for the phone calendar. `/office/calendar`: office hearings from Najiz; the supervisor registers trainees per hearing (feeds the trainee calendar); unstaffed hearings flagged.
  - Circulars: `/authority/circulars` publishes to trainees, offices or both, with legal basis, required action and deadline, and a per-account read bar. `/trainee/circulars`, `/office/circulars`: unread/all, «اطّلعت على التعميم» confirmation, unread strip on both homes.
  - Requests: `/trainee/requests`, `/office/requests` open a categorised request with a 5-day reply date and a 3-stage tracker; `/authority/requests` inbox sorted by due date with «طلب معلومات» and «الرد وإغلاق الطلب». Explained in the form that it is not a complaint channel.
  - Shell: new «المركز» group in the rail (desktop) and header icons with counts (mobile), from `UTIL` in nav.ts.
  - Contract (additive): `Circular`, `CircularAudience`, `SupportRequest`, `RequestCategory`, `RequestStatus`, `RequestEvent`, `OfficeHearing`. Store gains `circulars`, `requests`, `hearings`; key `bunyan-data-v7`.
  - New threshold: `REQUEST_SLA_DAYS = 5` in rules.ts (proposed; confirm). Rules: `requestDueBy`, `daysUntil`, `circularsFor`, `toIcs`. Tests in `tests/center.test.ts`.
  - AI ideas moved to the future-plan section of `docs/pitch-playbook.md`.
- Checks: typecheck ✓ · lint ✓ · test ✓ (35 passed) · build ✓ · Playwright pass over the 8 new pages, no console errors
- Next: rehearse the calendar step (office registers a trainee → trainee sees it) in the demo.
- Open questions for BUNYAN: confirm the 5-day reply target for requests.

### [2026-12-07 01:00 Riyadh] Claude for BUNYAN — Feedback pass: working journeys for all four roles
- Branch/PR: `claude/project-thread-7rvbt7` / PR "Make every role's journey work end to end"
- Done:
  - Landing: rotating hero with a live constellation of the 8 sources; national figures strip.
  - F1: editable career record; seat editor (draft/publish, revision log, locked after match); seat fit on opportunities; capacity map; animated match replay.
  - F2: readiness track page with provider sync. F3: task board (start, hand in, withdraw), office task builder with due date, time, priority and Najiz link; 14-day deadline strip on the trainee home; supervisor session attestation.
  - Licence: new account `acc-licensing` (t10 ماجد الشهراني, all requirements met); 6-step flow across trainee, office, authority, MoJ/Najiz and SADAD; authority page `/authority/licences`.
  - Authority overview rebuilt as a work queue; visit-result decisions on escalations. Inspector: brief, start time (no location), sectioned checklist, interviews, document requests, summary.
  - Contract (additive): Trainee.experience/languages/headline/theoretical.doneModules; Seat.title/description/preferredSkills/state/updatedAt/revisions; TaskStatus "in_progress"; Task.dueTime/priority/brief/assignedAt/startedAt/submittedAt/submission/feedback/najizRef; SessionClaim.attestedBy; Inspection.startedAt/interviews/requests/decision; new LicenceApplication, LicenceStep, TrackModule, ExperienceEntry. Store key `bunyan-data-v6`.
  - Rule change: `planProgress` counts only tasks handed in or approved (open tasks no longer count).
- Checks: typecheck ✓ · lint ✓ · test ✓ (32) · build ✓ · cross-role Playwright run of licence and inspection flows, no console errors
- Next: rehearse demo path steps 8–10.
- Open questions for BUNYAN: confirm licence fee (500 ر.س for 5 years via SADAD) and the Najiz route «خدمات التراخيص» with the authority (secondary source).

### [2026-12-06 19:25 Riyadh] Claude for BUNYAN — Eight-point star identity; third de-AI pass
- Branch/PR: `claude/project-thread-1yb3uq` / PR 24 (same PR)
- Done: BUNYAN picked direction A from four options (star, Najdi crenellations, seal, wordmark). `Star`, `Logotype` (star + «مِراس» in Noto Kufi Arabic 800 via next/font, `--font-kufi`) and `Mark` (app icon) in components/ui; `app/icon.svg` updated. Landing hero numbered step boxes replaced by one line; decorative icons removed from the coverage list. Contact sheets of every screen: project files `miras/all-screens-*.jpg`.
- Checks: typecheck ✓ · lint ✓ · test ✓ (24) · build ✓
- Next: merge PR 24, then PR 22 (rename leftovers there to «مِراس»).
- Open questions for BUNYAN: none

### [2026-12-06 19:40 Riyadh] Claude for BUNYAN — Square-Kufi logotype and a copy cut
- Branch/PR: `claude/project-thread-1yb3uq` / PR 24 (same PR)
- Done: BUNYAN rejected the «مِ» monogram as AI-looking. New identity: «مِراس» drawn in square Kufi on a 21×8 grid (`Logotype` in components/ui; kasra in brick), used as the header wordmark on every surface; `Mark`/favicon = the square meem with its kasra. Cut visible explanatory lines on inspector, escalations, profile, seats, licence, registry, report, match and opportunities (rules stay behind «» explain toggles).
- Checks: typecheck ✓ · lint ✓ · test ✓ (24) · build ✓
- Next: BUNYAN reviews PR 24.
- Open questions for BUNYAN: none

### [2026-12-06 19:30 Riyadh] Claude for BUNYAN — Rename to «مِراس», new mark, second de-AI pass
- Branch/PR: `claude/project-thread-1yb3uq` / PR "Rename to مِراس with a new mark; second de-AI pass"
- Done:
  - Name «بُنيان» → «مِراس» in the UI, metadata, AGENTS.md and docs (storage keys unchanged so saved data survives). Footer hadith line removed (it played on the old name).
  - New mark: the letter «مِ» as a monogram with the kasra in brick (`Mark` in components/ui, `light` variant for dark surfaces); `app/icon.svg` favicon replaces `favicon.ico`.
  - De-AI: KPI tiles are now one `.kpis` strip split by hairlines (no icon squares); chips are flat 4px tags without dots; `NextStep` is a notification banner («مطلوب منك» strip, figure, one button); `Ring` and `ServiceTile` removed; filter pills squared; landing e-services are a plain linked list (GOV.UK/DGA style).
- Checks: typecheck ✓ · lint ✓ · test ✓ · build ✓ · 1280/390 screenshots
- Next: if BUNYAN wants a Gemini-generated mark, process it in PhotoCraft and swap `Mark`.
- Open questions for BUNYAN: none

### [2026-12-06 19:45 Riyadh] Claude for BUNYAN — Platform pass: service-portal look, less copy, product motion only
- Branch/PR: `claude/project-thread-1yb3uq` / PR "Make Bunyan look and work like a service platform"
- Done:
  - Shell: deep green header (wordmark tile, portal name, date, account), «الخدمات» side panel with solid active state, wider layout (max-w-7xl), plain tab bar on phones.
  - Components: `PageHeader` (22px title, short purpose, chips row, up to 2 actions), `Stat` (icon, number, source, optional link), `Section` (count badge; the hint moved behind an info icon), new `ServiceTile`, `Ring`, `Meter`, `.dtable`, `.btn-sm`. `NextStep` is now a task banner with a due figure.
  - Motion: removed page rise-in, scroll reveals, count-up, brick laying, marquee, card lift and gliding indicators (`components/motion.tsx` deleted). Kept fast press, menu pop and bar width transitions. Radii 6/8.
  - Homes rebuilt as dashboards: trainee (KPI row with licence ring, tasks table, plan meters, coverage, specialization), graduate (KPI row), office (KPIs, trainees table, banner only when reports wait), authority (KPIs, follow-up table, risk meters), inspector (visit cards with facts grid). Landing is a service portal: login panel by portal, 8 e-services, linked entities. Long page purposes cut to one short line.
  - Screenshots: `docs/design/platform-pass/` (before/after).
- Checks: typecheck ✓ · lint ✓ · test ✓ (24 passed) · build ✓ · 1280 and 390 px screenshots, no console errors
- Next: BUNYAN reviews and merges; PR 21 and PR 22 will conflict on `app/trainee/page.tsx`, `app/office/page.tsx`, `app/authority/page.tsx` and `app/authority/coverage/page.tsx`: rebase them onto this.
### [2026-12-06 18:55 Riyadh] Claude — Turn saved seats into the match rank list
- Branch/PR: claude/project-thread-rhm7f4 / see PR
- Done: opportunities page rank card now lists saved-but-unranked seats with «أضف رقم N» and «أضف كل المحفوظات»; deadline chip (days left / مقفل); lock note on submission; «المحفوظة» filter chip. No contract change.
- Checks: typecheck ✓ · lint ✓ · test ✓ (24 passed) · build ✓
- Next: none for this flow.
- Open questions for BUNYAN: none
### [2026-12-06 19:00 Riyadh] Claude for BUNYAN — Replace authority-assigned placements with tripartite host agreements
- Branch/PR: `claude/project-thread-rfzgfb` / see GitHub
- Done:
  - Evaluated the year-one coverage solution (`docs/research/notes/case-type-coverage.md`): the goal holds; the هيئة "assigning" a firm did not (no power to compel, Art. 29 employment, conflicts, liability, capacity, pay).
  - Contract (additive): `Office.hosting?`, `Placement.status` gains `"proposed"`, `Placement.agreement?`, `Placement.hostSupervisor?`. Rules: `PLACEMENT_MAX_MONTHS`, `CLINIC_ID/NAME`, `agreementReady`, `hostLoad`, `hostName`; `hostOffices` now needs opt-in + free capacity; proposed agreements are not coverage. Store: `updatePlacement`, persist key v5.
  - UI: authority «التأسيس الشامل» sends agreements, tracks 4 items, approves; clinic fallback. Office home signs as home office. Trainee home consents + confidentiality. Coverage list, report, office review, seats, profile, landing, authority overview wording updated. Inspector checklist item for hosts.
  - Docs: build-plan F16 + demo step, idea, pitch playbook (line + 3 Q&A).
- Checks: typecheck ✓ · lint ✓ · test ✓ (25 passed) · build ✓
- Next: rehearse the new step 3b of the demo path.
- Open questions for BUNYAN: confirm with the lawyers the five case types and the clinic fallback.

### [2026-12-06 18:10 Riyadh] Claude for BUNYAN — Design and motion pass; future plan removed from the landing
- Branch/PR: `claude/project-thread-vaaxx3` / [PR 20](https://github.com/IyadAbouelseoud/hema/pull/20) (same PR)
- Done:
  - Tokens: radius 8/12, soft layered shadows, deep surface `--deep`, easing tokens. ux-design-plan Part E updated (shape, elevation, motion).
  - Motion system in `app/globals.css` + `components/motion.tsx` (`RevealRoot`, `CountUp`, `useScrolled`): press feedback on every button, card and tab; page rise-in; scroll reveals; bricks laid in sequence; bars grow; stats count up; animated menus, status messages and «ما معنى» panels. All off under reduced motion.
  - Shell: gliding active indicator on the rail and tab bar, header shadow on scroll, skeleton loader, skip link, Escape closes the account menu, safe-area padding on phones.
  - Components: Chip (dot + word), Stat, Section, PageHeader refined; new `NextStep` (deep card, one primary action) on trainee, graduate, office and authority homes.
  - Landing rebuilt: product composition with a Najiz check floater, sources marquee, four portals, closing call to action. BUNYAN: «الخطة المستقبلية» removed from the site; P2 is pitch-only (build-plan updated).
- Checks: typecheck ✓ · lint ✓ · test ✓ (24 passed) · build ✓ · demo walk and audit at 375 and 1280 px ✓ (no errors, no overflow)
- Next: BUNYAN reviews PR 20 on the preview and merges.
- Open questions for BUNYAN: none

### [2026-12-06 19:30 Riyadh] Claude for BUNYAN — Two-year curriculum: full coverage in year one, specialization in year two
- Branch/PR: `claude/project-thread-vaaxx3` / [PR 20](https://github.com/IyadAbouelseoud/hema/pull/20) (same PR)
- Done:
  - BUNYAN's rule: offices must give year-one trainees every case type in the plan, enforced by the authority; year two is a specialization. Theory modules no longer stand in for practice.
  - Contract (additive, approved by BUNYAN's request): `Trainee.specialization`, `PlanItem.year` + `PlanItem.specialization`, `SessionClaim.placementId`, new `Placement` (supplementary placement at a host office). Store: `placements` + `addPlacement` (persist key bumped to v4).
  - Rules: `trainingMonth`, `trainingYear`, `yearOneCoverage`, `hostOffices`, `coverageSummary`; thresholds `YEAR_ONE_MONTHS=12`, `SPECIALIZATION_PICK_MONTH=9`, `UNCOVERED_POINTS=10`; risk score counts uncovered year-one trainees; passport gains row 9 «التأسيس الشامل» (main trainee now 6 of 9); study counts only toward hour items.
  - Seed: plan split into both-years / year 1 (5 case types) / year 2 (3 specialization items); new Jeddah office «مكتب ميثاق للمحاماة» (o5, labour/administrative/criminal); main trainee starts Jan 2026 (month 12 on demo day) with three placements and criminal left uncovered for the demo; labour-court Najiz record in November.
  - UI: shared `CoverageList`; trainee home (year chip, coverage, specialization card), report step 3 «التغطية والإرسال» and placement tags on sessions, profile specialization picker, passport, seat cards; office home notice, trainee cards with coverage, plan grouped by year; new authority page `/authority/coverage` with «أسند تدريبًا تكميليًا (شهران)» + overview banner; inspector checklist item. Landing stage 2 and passport figure updated; docs (build-plan F16, idea, playbook, ux) updated.
- Checks: typecheck ✓ · lint ✓ · test ✓ (24 passed) · build ✓ · demo walk at 1280/375 with no console errors
- Next: merge PR 20 and rehearse; in the report add the labour-court session (shows «ضمن التدريب التكميلي»), then on the authority side assign criminal cases.
- Open questions for BUNYAN: the two-year split and the five year-one case types are a proposal, not a current regulation; confirm the list with the lawyers.

### [2026-12-06 18:45 Riyadh] Claude for BUNYAN — Build the Bunyan demo path (all four portals)
- Branch/PR: `claude/project-thread-vaaxx3` / PR "Build the Bunyan demo path"
- Done:
  - **Confidential report dropped** at BUNYAN's request (6 Dec 17:11): removed `ConfidentialReport` from the contract, seed, store, `officeView()`, risk score, nav, landing copy, AI triage and docs (AGENTS, build-plan, ux plan, idea, pitch playbook, research brief, BUILD prompt). Contract change approved by BUNYAN in the thread.
  - Trainee: `/trainee/report` (3-step stepper, Najiz suggestions, inline 3-state check, clarification required for «غير متاحة», paste-to-extract via `/api/assist`, gap modules «يُحتسب في», draft saved each step, success names the supervisor), `/trainee/licence` (passport + sticky disabled apply bar with reason), `/trainee/opportunities` (seat terms, save, confidential rank list with up/down), `/trainee/profile` (registry card, visibility, readiness track F21). Home now has a graduate variant (match status, office invitations, readiness).
  - Office: `/office/trainees` (approve or return with required note), `/office/registry` (filters + «ادعُ للمقابلة»), `/office/seats` (assign task from plan item, rank applicants per seat, plan coverage).
  - Authority: `/authority/reports` (manual confirm / request proof for unverified sessions), `/authority/escalations` (ladder, contact, justification, assign inspector → scheduled `Inspection`, office record with last visit), `/authority/match` (runs deferred acceptance, plain-Arabic steps, stability check). Authority, office and inspector actions call `log()`.
  - Inspector: visit start links, `/inspector/visit/[id]` (checklist yes/no/na, note required on «لا», outcome, findings → office risk updates), `/inspector/history`.
  - `/api/assist` (Zod, Gemini with rules fallback, session extraction only). `lib/integrations` adapters (najiz, qiwa, gosi, moj). New seed account: graduate «عبدالرحمن الحارثي» (t4) for the opportunities and match story. Nav items filter by trainee stage (graduates do not see the monthly report).
  - PortalShell wrapped in Suspense (needed for the dynamic inspector route to build).
  - Walked the demo path in Chromium (prod build) at 1280 px and the inspector at 375 px: no console errors; all portal pages at 375/1280 have no horizontal overflow and no banned words.
- Checks: typecheck ✓ · lint ✓ · test ✓ (19 passed) · build ✓
- Next: BUNYAN merges, then rehearse the demo path on the Vercel URL (use «إعادة تعيين البيانات» in the account menu between rehearsals). P1 not built: plan approval (F19), capacity map (F20), audit log page (F22), certificate verify (F23).
- Open questions for BUNYAN: «مُعين» name/owner and the Art. 30 cap are still unconfirmed (cap stays per-supervisor in seed, «مُعين» is not shown anywhere in the UI).

### [2026-12-06 17:00 Riyadh] Claude for BUNYAN — Pivot to Bunyan and lay the new foundation
- Branch/PR: `claude/project-thread-cpkmrr` / see GitHub
- Done:
  - Wrote the new product docs: `docs/idea.md` (team idea, Arabic), `docs/research-brief.md`, `docs/build-plan.md` (features, architecture, rules, demo path), `docs/ux-design-plan.md` (navigation, psychology, tokens, anti-slop rules), `docs/pitch-playbook.md` (10-minute talk track, demo script, Q&A).
  - Replaced `AGENTS.md`, added `prompts/BUILD.md` (paste into the next session), reset this log.
  - Removed the Insaf code (fact file, salary acknowledgement, kickback engine, zones, geofence, relocation, console, docket design system, fixtures, demo documents, role prompts). Kept `lib/ai/gemini.ts` and `lib/crypto/{chain,hash,canonical}.ts`.
  - Dependencies: removed `@anthropic-ai/sdk`, `papaparse`, `@types/papaparse`; added `lucide-react` (approved by BUNYAN's brief to rebuild).
  - New foundation: `lib/domain/types.ts` (contract), `lib/domain/rules.ts` (escalation ladder, Najiz 3-state check, plan progress and gaps, risk score, licence passport), `lib/domain/match.ts` (deferred acceptance + stability check), `lib/data/seed.ts`, `lib/store.ts` (with `officeView()` that strips confidential reports), `lib/session.ts`, design tokens in `app/globals.css`, `components/ui`, `components/shell` (portal shell, role rule colours, account switcher, nav config with `ready` flags).
  - Pages: landing `/`, sign-in `/login` (National SSO style + account chooser), `/trainee`, `/office`, `/authority`, `/inspector` homes.
  - Checked in Chromium at 375 px and 1280 px: no console errors, no horizontal overflow.
- Checks: typecheck ✓ · lint ✓ · test ✓ (18 passed) · build ✓
- Next: run `prompts/BUILD.md` in a new session (trainee report first).
- Open questions for BUNYAN: confirm the exact name and owner of «مُعين» (the brief said «معيب»); confirm the cap on trainees per lawyer if the lawyers know it.
