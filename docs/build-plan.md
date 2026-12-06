# Bunyan build plan and architecture (v3, 6 Dec 2026)

Source of truth for building Bunyan. Product story: `docs/idea.md`. UX and visual rules: `docs/ux-design-plan.md`. Facts: `docs/research-brief.md`.

Demo is **Mon 7 Dec 2026**. Build window: Sun 6 Dec evening to Mon morning. Everything below is sized for one lead plus Claude.

---

## 1. What we are building

One web app, four portals, one shared design system. Everything shown works on fictional data. Nothing in the UI says "demo", "prototype", "mock" or names a persona as a sample. Integrations appear as connected sources (for example «المصدر: ناجز»), the way a real product shows them.

| Portal | Who | Route prefix | Main job |
|---|---|---|---|
| Public | Anyone | `/` | Understand Bunyan in 10 seconds, sign in, verify a certificate. |
| Trainee | Graduate or trainee lawyer | `/trainee` | Find a seat, follow the plan, send the monthly report, finish the licence. |
| Office | Supervising lawyer or firm | `/office` | Find trainees, publish seats, assign plan tasks, approve reports. |
| Authority (الهيئة) | SBA staff | `/authority` | See everything, verify reports, handle escalations, run match rounds, approve plans. |
| Inspector | SBA field inspector | `/inspector` | Today's visits by risk, a mobile checklist, submit findings. |

## 2. Feature list and priority

P0 must be live for the demo. P1 if time allows. P2 is pitch material only: it does not appear in the product (BUNYAN, 6 Dec 2026).

| ID | Feature | Portal | P |
|---|---|---|---|
| F1 | Sign-in through a National Single Sign-On style screen with an account chooser (trainee, office, authority, inspector accounts) | Public | P0 |
| F2 | Trainee home: one next action, licence progress (the brick bar), this month's report status | Trainee | P0 |
| F3 | Registry profile (سجل المتدرب): qualifications, courses, skills, city, availability, visibility toggle | Trainee | P0 |
| F4 | Opportunities: seats with **published terms** (plan, hours, stipend, supervisor, capacity), save, apply, rank for the match round | Trainee | P0 |
| F5 | Monthly report: tasks done (linked to plan items), sessions with Najiz reference, gap note, submit | Trainee | P0 |
| F6 | Najiz session check, three states: «حضور مؤكَّد» / «تحتاج مراجعة» / «بيانات التحقق غير متاحة» | Trainee, Office, Authority | P0 |
| F7 | Licence passport: every licence requirement with its source system and status; "submit licence application" when complete | Trainee | P0 |
| F8 | ~~Confidential report~~ Dropped by BUNYAN on 6 Dec 2026. Do not build. | — | — |
| F9 | Office home: trainees, reports waiting for approval, open seats, capacity | Office | P0 |
| F10 | Registry search: filter trainees by city, specialty, readiness, availability; invite to interview without a vacancy post | Office | P0 |
| F11 | Plan to tasks: authority-approved plan items; supervisor assigns tasks linked to an item | Office | P0 |
| F12 | Report review: approve or return with a note | Office | P0 |
| F13 | Authority overview: trainees, offices, reports this month, verification mix, escalations, scheduled inspections | Authority | P0 |
| F14 | Escalation queue: late report → justification requested → 3 months silent → referred; assign inspector | Authority | P0 |
| F15 | Risk-based inspection queue and inspector mobile checklist; findings feed the office record | Authority, Inspector | P0 |
| F16 | Two-year curriculum (BUNYAN, 6 Dec): **year one = every case type in the plan, practically**; a case type the office does not practise is covered by a **supplementary placement** (تدريب تكميلي, up to 2 months per type) at a **host office** in the same city that opted in (`Office.hosting.capacity`), under a **tripartite agreement**: home office stays the employer and keeps paying (Art. 29 labour contract unchanged), host supervisor signs off those sessions, trainee consents and signs a confidentiality undertaking, host runs a conflict check. The authority **approves** the agreement once all four items are done; it never compels a firm to host. No host free in the city → the authority's legal-aid clinic «عيادة المساعدة القانونية بالهيئة» hosts. A proposed agreement is not coverage. See `docs/research/notes/case-type-coverage.md`. Study modules support but never replace practice (count only toward study hours). **Year two = a specialization** the trainee picks from month 9. Uncovered year-one types raise the office's follow-up score and appear in the licence passport. | Trainee, Office, Authority, Inspector | P0 |
| F17 | AI assist (Gemini): extract sessions from a pasted report; human confirms each one | Trainee | P0 (offline fallback) |
| F18 | Match round: authority opens a round, trainees and offices rank, deferred-acceptance runs, results with explanation | Authority, Trainee, Office | P1 |
| F19 | Plan approval: authority approves a plan template derived from Ministry requirements | Authority | P1 |
| F20 | Capacity map: open seats per city and per supervisor (Art. 30 cap) | Authority | P1 |
| F21 | Readiness track: theoretical minimum (SBA accreditation or JTC 100 h) for graduates without a seat | Trainee | P1 |
| F22 | Audit log for every authority action (hash chain reused from v2) | Authority | P1 |
| F23 | Certificate verify page (QR on the training certificate) | Public | P1 |
| F24 | Stipend paid by the authority through Mudad; university co-op in the match; office badge | Pitch only (not in the product) | P2 |

## 3. Architecture

```
app/                     Next.js App Router (RTL Arabic)
  page.tsx               Public landing
  login/                 Sign-in + account chooser
  trainee/  office/  authority/  inspector/   one layout.tsx each (portal shell)
  api/assist/            Gemini route: extract sessions, triage reports (offline fallback)
components/
  shell/                 PortalShell, nav config, PortalBadge, PageHeader, BottomNav
  ui/                    Button, Card, Chip, Field, Stat, BrickBar, EmptyState, SourceTag, VerifyBadge
lib/
  domain/types.ts        Data contract (frozen after the foundation PR, additive only)
  domain/rules.ts        Pure rules: escalation stage, report status, session check, risk score, gap detection, passport status
  domain/match.ts        Deferred acceptance (trainee-proposing), pure + tested
  data/seed.ts           Fictional, realistic data (no persona labels in the UI)
  integrations/          One adapter per source: najiz, moj, sba, jtc, qiwa, gosi, mudad, muwathiq, mueen
                         Same interface a real API would use; today they read seed data
  store.ts               Zustand (persist) app state + actions; the only mutable state
  session.ts             Current account + role (persisted)
  ai/gemini.ts           Reused from v2 (REST, GEMINI_API_KEY, offline fallback)
  crypto/chain.ts        Reused from v2 (audit hash chain)
tests/                   Vitest: rules, match, store invariants
```

**Data flow:** pages read from `useStore` and `useSession`; pure functions in `lib/domain` compute everything shown (statuses, scores, matches); actions in the store change state and append to the audit chain. Integration adapters are the only place that knows where data "comes from", so a real API can replace an adapter without touching pages.

**No database, no real auth.** State lives in the browser (Zustand persist). A «إعادة تعيين البيانات» control sits in the account menu for rehearsals, not on any page.

**Deployment:** GitHub `iyadabouelseoud/hema` → Vercel project `hema` (production branch `main`) → https://hema-sigma-one.vercel.app. Merging to `main` deploys. Env var on Vercel: `GEMINI_API_KEY` (optional).

## 4. Domain model (summary, full contract in `lib/domain/types.ts`)

- `Trainee`: id, name, nationalIdMasked, city, degree, gpa?, courses, skills, specialties, availability, registryVisible, stage (`graduate` | `matched` | `training` | `licensing` | `licensed`), officeId?, supervisorId?, startDate?, theoretical (`none` | `sba` | `jtc`, progress).
- `Office`: id, name, city, practiceAreas, supervisors, badge?, riskScore (derived).
- `Supervisor`: id, officeId, name, yearsPractice, traineeCap, traineeIds.
- `Seat`: id, officeId, supervisorId, city, practiceAreas, hoursPerWeek, stipend, planTemplateId, openings, terms published at.
- `PlanTemplate` and `PlanItem`: id, title, category (`sessions` | `pleading` | `drafting` | `study` | `ethics`), requiredCount, caseType?, source («متطلبات وزارة العدل»).
- `Task`: id, traineeId, planItemId (required), title, due, status.
- `MonthlyReport`: id, traineeId, month, tasksDone, sessions (`SessionClaim[]`), gaps, studyLog, status (`draft` | `submitted` | `approved` | `returned` | `late`), submittedAt?, justification?.
- `SessionClaim`: najizRef, date, role (`listener` | `pleading` | `assisting`), check (`confirmed` | `review` | `unavailable`), checkNote.
- `Inspection`: id, officeId, reason, riskAtAssign, inspectorId, date, checklist results, findings, outcome.
- `Escalation`: derived from report history (see rules).
- `MatchRound`: id, opensAt, closesAt, status, traineeRanks, officeRanks, result.
- `LicenceRequirement`: key, title, source, status (`done` | `in_progress` | `missing`), evidence.
- `AuditEntry`: from `lib/crypto/chain.ts`.

## 5. Rules (pure, tested, thresholds only in `lib/domain/rules.ts`)

1. **Escalation ladder** (team notes): report missing after the 10th of the next month → `late`, ask for justification. No report, contact or justification for **3 consecutive months** → `referred` to the authority for assessment and possible inspector. A justification pauses the ladder; it never deletes history.
2. **Session check:** Najiz record matches trainee + ref + date → `confirmed`; record exists but date/ref/role differs → `review`; no record available (listener not registered by name) → `unavailable` + request clarification. Never auto-reject.
3. **Year-one coverage:** each year-one case type is covered by the office, by an authority placement, or flagged uncovered (`yearOneCoverage`). Months 1–12 = year one (`YEAR_ONE_MONTHS`), specialization pick from month 9 (`SPECIALIZATION_PICK_MONTH`). Old rule (gap → modules that count toward the plan) is replaced: modules count only toward study hours. (was: plan items whose case type has zero progress while the office does not cover it → recommend modules mapped to that case type; completed modules count toward that plan item (flagged `countedViaStudy`).
4. **Risk score (0–100, recommendation only):** late/missing reports, `review`/`unavailable` share, plan coverage, last inspection outcome. Inspector queue sorts by it. Only a human inspection outcome changes an office's standing.
5. **Licence passport:** each requirement's status comes from its adapter. Application unlocks only when all are `done`.
6. **Match:** trainee-proposing deferred acceptance; office capacity = open seats; ties broken by submission time; rank lists confidential.
7. **AI only assists:** AI output is a suggestion with a «تأكيد» step; it never changes a status by itself.

## 6. Reuse from v2 (kept) and what was removed

Kept: `lib/ai/gemini.ts` (Gemini REST + fallback), `lib/crypto/chain.ts` (audit chain), the stack and tooling, `docs/research/` (background).
Removed: the fact file, salary acknowledgement, kickback/return engine, zones, geofence, relocation, Sara fixtures, demo documents, the docket visual system and every page built on them. They remain in git history at commit `c2b4967` (main before the pivot).

## 7. Build order (next thread)

| Step | What | Done when |
|---|---|---|
| 1 | Foundation (this thread): contract, seed, rules + match tests, shell, landing, login, four portal homes, deploy | Live on the Vercel link |
| 2 | Trainee: report form + Najiz check (F5, F6), passport (F7), opportunities (F4), profile (F3), two-year curriculum (F16) | Trainee story clickable end to end |
| 3 | Office: registry search (F10), plan→tasks (F11), report review (F12) | Office story clickable |
| 4 | Authority + inspector: overview (F13), escalations (F14), inspection (F15), AI session extraction (F17) | Authority story clickable |
| 5 | P1: match round (F18), plan approval, capacity map, audit, verify | If time |
| 6 | Polish pass with `docs/ux-design-plan.md` checklist at 375 px and 1280 px; rehearse demo path | Pitch-ready |

## 8. Demo path (must always work)

1. Landing → «الدخول» → choose the trainee account.
2. Trainee home shows the next action: «ارفع تقرير نوفمبر» and «السنة الأولى: التأسيس الشامل · الشهر 12». Report: two tasks linked to plan items, Najiz sessions → one «حضور مؤكَّد», one labour-court session tagged «ضمن التدريب التكميلي», one «بيانات التحقق غير متاحة» (listener) → add a note. Step 3 shows year-one coverage per case type. Submit. Profile: pick the year-two specialization.
3. Licence passport: 6 of 9 done, sources visible; «التأسيس الشامل» in progress (4 of 5 case types covered).
3b. Authority → «التأسيس الشامل»: criminal cases uncovered → «أرسل الاتفاقية للأطراف» with a Jeddah host office → sign as home office (office portal) and trainee (trainee home), record host signature + conflict check → «اعتمد الاتفاقية».
4. Switch account → office: approve the report; search the registry for a trainee in Jeddah, commercial, available → invite.
5. Switch account → authority: overview; escalation list shows an office whose trainee has been silent 3 months → assign inspector; verification queue: confirm the listener session after reading the trainee's note.
6. Inspector on a phone width: today's visit, checklist, submit finding → office record updates.
7. Authority runs the match round → results; the graduate account sees its match.
8. Licence (added 7 Dec), account «ماجد الشهراني» (t10, stage licensing, all 9 requirements met): «الرخصة» runs live source checks (ناجز, قوى, التأمينات, وزارة العدل, مركز التدريب العدلي, الهيئة) → «أرسل طلب الرخصة» → office home «أُقرّ بإتمام التدريب» → authority «طلبات الرخصة» → «أصدر الشهادة وأحل الطلب إلى ناجز» → trainee «تحديث الحالة من ناجز» → SADAD bill 500 ر.س → «سدّدت الفاتورة» → licence card with QR (5 years).
9. Tasks (added 7 Dec): office «المهام والخطة» → «مهمة جديدة» with due date, time and priority (optionally linked to a Najiz hearing) → trainee «خطتي ومهامي» → «ابدأ العمل» → «سلّم المهمة» → office approves or returns with a note. The trainee home shows a 14-day strip of deadlines and hearings.
10. Inspector visit (upgraded 7 Dec): pre-visit brief (risk factors, trainees, last visit) → «بدء الزيارة» (time only, no location) → checklist by section, interview notes, document requests → summary and outcome → authority decides on the result in «التصعيد والتفتيش».

### Added 7 Dec (feedback pass)
- F1: editable career record (`/trainee/profile`), seat editor with draft/publish and revision log after publication, locked after the match (`/office/seats`); seat fit reasons on opportunities; capacity map (tile cartogram of 13 regions: seekers, seats, hidden supervisor capacity) and an animated deferred-acceptance replay (`/authority/match`).
- F2: readiness track page (`/trainee/readiness`) synced from the provider (SBA or JTC modules).
- Authority overview is a work queue (licences, reports, escalations, visit results, coverage, match round).
- Licence fee (500 ر.س, 5 years via SADAD) and the Najiz route come from a secondary source; confirm with the authority.

## 9. Quality gates

`npm run typecheck && npm run lint && npm test` before each commit, `npm run build` before each PR. Screens checked at 375 px and 1280 px. No string in the UI contains: تجريبي، نموذج افتراضي، demo، prototype، mock، Sara، سارة.
