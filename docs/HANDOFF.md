# Handoff log

Newest entry on top. Format and rules: `AGENTS.md` §7. Read the last 10 entries before you start.

---

### [2026-12-05 09:20 Riyadh] M2 (design lead, by Claude for BUNYAN) — «المحضر» printable fact file
- Branch/PR: claude/project-thread-tokciy-file → into m2/printable-file (stacked on PR #4) / see GitHub
- Done:
  - File letterhead: Wordmark, dashed «نموذج افتراضي» chip, display title, a line saying the file holds facts and no verdict, docket triad (file id, Hijri + Gregorian date, confirmed-fact count), double rule.
  - Every section heading is numbered أولًا/ثانيًا… by a CSS `@counter-style`, so no component in ledgers.tsx/facts.tsx changed.
  - Ledgers close with an accounting double rule.
  - Footer: «مختوم» SealStamp appears only once the fingerprint exists (it means "sealed with this fingerprint", not "true"), next to the QR.
  - Print: Sara's complete sample still prints on ONE A4 page (checked with a Chromium PDF: 1 page before, 1 page after).
- Checks: typecheck ✓ · lint ✓ · test ✓ (29 passed) · build ✓
- Next: verify match-and-stamp moment (into m2/local-verification).
- Blocked by / REQUEST to M<X>: none
- Contract/scope questions for M6: none

### [2026-12-05 08:40 Riyadh] M2 (design lead, by Claude for BUNYAN) — «المحضر» public pages: landing, scenarios, vision
- Branch/PR: claude/project-thread-tokciy-pages → into m2/public-pages (stacked on PR #3) / see GitHub
- Done:
  - Public header: Wordmark + underline nav (vision now in the nav).
  - Landing: docket triad, Markazi headline, stacked-sheet exhibit (ledger + الهامش + double-ruled total + «مختوم» sample seal, not a proof claim), أولًا/ثانيًا/ثالثًا survey register (n=7), PhotoCraft-finished image band with «صورة توضيحية مولّدة» caption, clause-numbered steps, footer says «لا يمثّل أي جهة حكومية».
  - /tests: docket triad (engine version, run date, count), display headline, clause-headed ledger. Logic unchanged.
  - /vision: «غير مبني في النموذج» chip, archive image, every proposal numbered as a clause, agreement in a margin note.
  - Images in public/brand/ (webp, ~190 KB, served through next/image): p01-docket, p06-archive, p12-lattice, p02-seal. All generated, fictional, no people.
  - CSS fixes: ledger total double rule spans the whole row; docket rules hidden on phones.
- Checks: typecheck ✓ · lint ✓ · test ✓ (29 passed) · build ✓
- Next: printable fact file as an A4 docket (into m2/printable-file).
- Blocked by / REQUEST to M<X>: none
- Contract/scope questions for M6: none

### [2026-12-05 07:45 Riyadh] M2 (design lead, by Claude for BUNYAN) — «المحضر» docket re-skin of the design system
- Branch/PR: claude/project-thread-tokciy → into m2/design-system (stacked on PR #2) / see GitHub
- Done:
  - Tokens: archival paper, Diwan green #12372A (was Bootstrap's #0F5132; `green-ink` kept as alias so nothing breaks), brass seal, radius 3px controls / 0 sheets, paper grain.
  - Fonts: Markazi Text (display, via next/font/google, no npm package) + IBM Plex Sans Arabic + Plex Mono.
  - New components in `components/ui/docket.tsx`: DocketHeader, DualDate, Clause, WithMargin, Redacted, Wordmark, SealStamp. All existing exports unchanged.
  - Ledger: `ledger-total` double rule, headers keep start alignment, numeric cells can end-align.
  - `/ui` shows the new pieces. `docs/design-system.md` updated (approved by BUNYAN 5 Dec). Western digits fixed in the doc.
- Checks: typecheck ✓ · lint ✓ · test ✓ (29 passed) · build ✓
- Next: stacked PRs into #3 (landing, scenarios, vision + images), #4 (A4 docket file), #5 (verify match-and-stamp).
- Blocked by / REQUEST to M1 and M5: adopt `Wordmark`, `DocketHeader` and `Clause` on /today and the console; use `Redacted` for trainee names in the console queue until an authorised opening.
- Contract/scope questions for M6: none. Note: `next dev` rewrites AGENTS.md (Next agentRules); restore it before committing.

### [2026-12-05 00:40 Riyadh] M6 (by Claude) — CONTRACT-CHANGE v2 approved: two-sided integrity, daily loop, office zones, console, Gemini
- Branch/PR: claude/project-thread-ohj2ag / PR (see GitHub)
- Done:
  - Inputs: a 1-hour lawyer meeting, the first 7 trainee survey responses (`docs/research/2026-12-04-survey-n7.md`) and a 6-track research report (`docs/research/2026-12-05-feedback-research.md`, notes in `docs/research/notes/`).
  - Spec: `docs/blueprint-v2.md` (wins over v1), `docs/design-system.md`, `docs/integrations.md`, `docs/TASKS.md`.
  - `lib/types.ts` (additive only):
    - EventKinds: attendance, daily_report, payday_confirmation, course_fee.
    - Optional CaseFile fields: officeId, track, expectedPayday, payAgreement, fundedBy, city, practiceAreas.
    - FindingCodes: HOURS_BELOW_MIN, PAY_LATE, PAY_PARTIAL, PAY_NOT_RECEIVED, REPORTS_UNSIGNED, PLAN_COVERAGE_LOW.
    - RouteIds: HRSD_AMICABLE, HRDF.
    - New types: Office, OfficeSignals, OfficeScore, Complaint, TriageResult, ReviewNote, Inspection, OfficeDecision, RelocationOption, HoursStatement, SupportTicket, AuditEntry, RightsTip, Role.
  - Engine baseline:
    - `analyzeCase` v2 findings.
    - `office.ts`: `signalsFromCases`, `scoreOffice`, `relocationOptions`.
    - `triage.ts`: `triageComplaint`, which never rejects.
    - New rules in `rules.ts`: `WEEKLY_HOURS_MIN` 30, zones 75/50, SLA 5/15/21.
    - ENGINE_VERSION 0.2.0.
  - Crypto: `lib/crypto/chain.ts` (hash-chained audit log, `verifyChain`, `CHAIN_NOTE_AR`).
  - AI: Gemini via REST (`lib/ai/gemini.ts`, default model `gemini-3.8-flash`). `/api/extract` switched to Gemini with a 5 MB limit. New `/api/triage`, which only polishes text. Both have offline fallbacks.
  - Fixtures:
    - Sara gained an attendance week, reports and payday declarations.
    - `lib/fixtures/network.ts`: 6 fictional offices, Reem, Fahd, healthy trainees, 3 complaints, 2 tickets.
    - `lib/legal/tips.ts`: 9 rights tips (M5 must approve).
    - Ref `MOJ-HRS` (30 h/week, `verified:false`).
  - Scenarios S9–S13 and `tests/v2.test.ts`. Zones today: Ufuq 51 yellow (red recommended after a `serious` inspection), the others green, Wafa provisional.
  - AGENTS.md v2 (new non-negotiables, M5-console ownership, Gemini). Prompts M1–M4 upgraded; new `prompts/M5-console.md`.
- Checks: typecheck ✓ · lint ✓ · test ✓ (29 passed) · build ✓
- Next: M2 T-M2-1 and M5 T-M5-1 first (by Sat 11 AM), then follow `docs/TASKS.md`.
- Blocked by / REQUEST to M5: the lawyer must confirm the blueprint-v2 §14 items. The first is whether training hours carry over when an office is removed, because relocation depends on it. M5 must also approve every `RIGHTS_TIPS` text.
- Contract/scope questions for M6: BUNYAN chose "full regulator console as P0" (5 Dec, 00:10). The cut list is in blueprint-v2 §12 and is decided Sun 2 PM. `@anthropic-ai/sdk` can be removed (M6 call).

### [2026-12-04 17:50 Riyadh] M6 (by Claude) — CONTRACT-CHANGE approved: S8 cash return «مدعوم بقرينة»
- Branch/PR: main
- Done:
  - `lib/types.ts` (additive): EvidenceLevel `circumstantial`, EventKind `atm_withdrawal`, FindingCode `CIRCUMSTANTIAL_RETURN`, MonthLedger `returnedCircumstantial`.
  - Engine `isCorroborated`: non-documented cash return + ATM withdrawal ±10% within 0–3 days of the linked request or payday. Still excluded from documented figures; included in per-statement figures.
  - Scenario S8 + window test. Prompts and AGENTS.md updated to S1–S8.
- Checks: typecheck ✓ · lint ✓ · test ✓ (13 passed) · build ✓
- Next: M3 add S8 edge tests; M1/M2 show the «مدعوم بقرينة» badge; M4 add ATM line to demo CSV.
- Blocked by / REQUEST: M5 — ask the lawyer how much weight circumstantial evidence carries, and confirm no-recording guidance.
- Contract/scope questions for M6: none

### [2026-12-04 18:00 Riyadh] M6 (scaffold by Claude) — Repo scaffolded, contract frozen, engine S1–S7 green
- Branch/PR: main (initial commit)
- Done:
  - Next.js 16 + TS + Tailwind v4, Arabic RTL layout (IBM Plex Sans Arabic), «نموذج افتراضي» banner.
  - `lib/types.ts` = blueprint §4 verbatim (FROZEN) + helper types `RouteId`, `LegalRef`, `LinkSuggestion`.
  - `lib/engine`: `analyzeCase`, `suggestLinks`, `confirmLink`, rules in `rules.ts`. All S1–S7 + Sara details + link suggestion + tamper test pass.
  - `lib/legal/refs.ts` + `map.ts`, `lib/routing.ts`, `lib/crypto` (canonicalize + SHA-256), `lib/store.ts` (Zustand persist, seeded with `SARA_DEMO_START`).
  - `/api/extract` with Anthropic (`claude-opus-5-5`, structured output) and offline fallback keyed by demo filenames.
  - `/tests` page live (runs the real engine). Other routes are owner-labelled stubs.
- Checks: typecheck ✓ · lint ✓ · test ✓ (11 passed) · build ✓
- Next: M1–M4 start from `prompts/`. M4: create Vercel project + demo docs. M3: review rule edge cases. M1/M2: build pages on the store.
- Blocked by / REQUEST: M5 — verify `LL-*` and `LPL-3` quotes (currently `verified: false`).
- Contract/scope questions for M6: none (S8 approved later, see entry above).
