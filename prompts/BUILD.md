# Build prompt for the next session

Paste everything below the line into a new Claude Code session on `iyadabouelseoud/hema`.

---

You are building «بُنيان» (Bunyan), a Saudi Bar Association trainee-lawyer platform, for a hackathon pitch on **Mon 7 Dec 2026**. The foundation is already on `main` and live at https://hema-sigma-one.vercel.app. Your job is to build the P0 features so the whole demo path works end to end, on fictional data, and looks like a real product.

**Read first, in order:** `AGENTS.md`, `docs/build-plan.md`, `docs/ux-design-plan.md`, `lib/domain/types.ts`, `lib/domain/rules.ts`, `lib/store.ts`, `components/ui/index.tsx`, `components/shell/nav.ts`, and the top of `docs/HANDOFF.md`. Follow them exactly.

**What already exists:** the contract, seed data, pure rules (escalation ladder, Najiz 3-state check, plan progress and gaps, risk score, licence passport), deferred-acceptance matching with tests, the portal shell with role colours and account switching, the landing page, the sign-in flow, and a home page for each portal.

**Build, in this order** (feature IDs from `docs/build-plan.md` §2). After each step: run `npm run typecheck && npm run lint && npm test`, flip the nav item to `ready: true`, commit, and keep going.

1. **Trainee monthly report** `/trainee/report` (F5, F6, F16): 3-step stepper. Step 1 tick this month's tasks (each shows its plan item). Step 2 add sessions: Najiz reference, date, court, role, plan item; run `checkSession` against `NAJIZ_SESSIONS` and show the chip inline; for «بيانات التحقق غير متاحة» ask for a short clarification. Step 3 gaps: show `planGaps` + `recommendModules`, let the trainee log study hours on a module (counts toward the plan item, labelled «يُحتسب في: …»), a short summary, then submit. Success state names who acts next. Store via `upsertReport`.
2. **Licence passport** `/trainee/licence` (F7): `licencePassport` rows with source and status, brick bar, sticky «قدّم طلب الرخصة» disabled with the reason until complete.
3. **Opportunities** `/trainee/opportunities` (F4, F18 trainee side): seat cards with published terms; save; rank seats for the open match round (drag or up/down buttons); explain that the rank list is confidential.
4. **Profile / registry** `/trainee/profile` (F3): edit the registry card, visibility toggle, theoretical-training progress (F21).
5. **Confidential report** (F8): entry from the trainee home and profile, a page that says who can and cannot see it before the form, then submit to `confidential`.
6. **Office** `/office/trainees` (F12 approve or return with a note), `/office/registry` (F10 filters + «ادعُ للمقابلة» → `invite`), `/office/seats` (F11 assign a task to a trainee from a plan item). Office pages must use `officeView()`.
7. **Authority** `/authority/reports` (verification queue), `/authority/escalations` (F14 ladder + assign inspector → creates a scheduled `Inspection`), `/authority/confidential` (F17: call `/api/assist` for summary + missing info with rules fallback; actions: request info, open review, send inspector, close with two-person rule), `/authority/match` (F18: run `deferredAcceptance`, show results and the steps in plain Arabic). Every authority action calls `log()`.
8. **Inspector** `/inspector/visit/[id]` (F15): `INSPECTION_CHECKLIST` with yes/no/na + note, outcome, findings, submit → office record and risk score update.
9. **`/api/assist`** route: reuse `lib/ai/gemini.ts`; Zod schemas; offline rules fallback; never returns a decision.
10. Polish with the checklist in `docs/ux-design-plan.md` Part G at 375 px and 1280 px. Walk the demo path in `docs/build-plan.md` §8 in Chromium (Playwright is pre-installed) and fix anything that breaks.

**Rules that fail review:** any «تجريبي/demo/prototype/mock» text or persona label in the UI; AI deciding anything; a confidential report reachable from the office side; a status without a word; more than one primary button on a page; Eastern Arabic digits; a number without a source line; gradients, glass, emoji, or a generic three-card hero.

**When done:** open a PR to `main` titled `Build the Bunyan demo path`, add a handoff entry at the top of `docs/HANDOFF.md`, and report the PR link plus what is not built.
