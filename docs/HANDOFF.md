# Handoff log

Newest entry on top. Format and rules: `AGENTS.md` §7. Read the last 10 entries before you start.

---

### [2026-12-05 16:40 Riyadh] M6 (by Claude for BUNYAN) — Final review: integrate M3 #15, M4 #16, M1 #17 and add the review checklist
- Branch/PR: `claude/project-thread-26lrs8` / see GitHub (contains #15, #16, #17 merged in that order)
- Done:
  - Reviewed #15 (M3), #16 (M4) and #17 (M1): every changed file is inside the author's ownership; no `lib/types.ts` change, no new dependency, no secret in git (only an empty `GEMINI_API_KEY=` in `.env.example`). Geofence keeps only `inside/outside/unavailable` (coordinates never leave the callback).
  - Merged the three branches onto main; the only conflict was this log (kept every entry). Moved the log's intro line back above the entries.
  - `npm run typecheck` now runs `next typegen` first, so it passes on a fresh clone (it failed before a build because `next-env.d.ts` is generated).
  - Added `docs/REVIEW-CHECKLIST.md`: a copy-paste review prompt, the non-negotiables checklist, the demo path and the deployment check.
  - Production build in Chromium: all 20 routes return 200 with no console errors and no overflow at 1280px; Sara's complete file prints on 1 A4 page; the exported JSON verifies as «مطابق» through the QR link.
  - Checked https://insaf-ten.vercel.app (M4's Vercel Drop): it is main + M4 only; `/today`, `/help`, `/case/*/complaint` and `/case/*/relocate` return 404. Replace it with a GitHub-connected Vercel project on main.
- Checks: typecheck ✓ · lint ✓ · test ✓ (78 passed) · build ✓
- Next: BUNYAN connects the repo to Vercel (steps in the review thread); M5 swaps the console fallbacks for M3 `integrityAlerts`/`hoursStatement` and M4 `hashFile`/`tamperDemo` if time allows (both work today).
- Blocked by / REQUEST to M5-console: optional `/admin/inspections` index (inspector lands on `/admin`). REQUEST to M2 (Renad): move `components/outputs/review/*.webp` to `docs/review/`.
- Contract/scope questions for M6: M3 asks for a trusted «substantiated complaint» signal on `Complaint` (contract change, open). `@anthropic-ai/sdk` is still unused.

### [2026-12-05 14:31 Riyadh] M3 — Prevent duplicate attendance records from inflating hours
- Branch/PR: `m3/complete-engine-v2` / https://github.com/IyadAbouelseoud/hema/pull/15
- Done:
  - Added a single-record-per-date attendance selector and used it in both `weeklyHours` and `hoursStatement`; it prefers a completed record over an earlier check-in-only duplicate, and duplicate daily attendance cannot add minutes twice or create an extra completed day.
  - Added tests for four six-hour days plus a duplicate (24 hours, not 30), hours-statement deduplication, and preferring a completed duplicate over an incomplete one.
- Checks: typecheck ✓ · lint ✓ · test ✓ (67 passed) · build ✓ (Next.js 16.5.0; completed successfully with a non-blocking Node localStorage ExperimentalWarning)
- Next: M6 review and merge decision. Latest local verification on this branch: 67/67 tests, typecheck, lint and production build all passed.
- Blocked by / REQUEST to M<X>: none for this fix.
- Contract/scope questions for M6: the existing REQUEST about a trusted substantiation signal for complaints remains open; no contract or threshold changes made.

---


### [2026-12-05 12:00 Riyadh] M3 — Complete v2 engine helpers and edge-case tests
- Branch/PR: `m3/complete-engine-v2` / https://github.com/IyadAbouelseoud/hema/pull/15
- Done:
  - Added `hoursStatement(case, now)`: logged hours from confirmed attendance, signed hours only from approved daily reports, and approved plan items.
  - Added neutral `integrityAlerts(cases, now)`, grouped to one alert per trainee/week; future-dated events are excluded.
  - Added pure `applyDecision(office, decision)` and chronological `zoneHistory(officeId, decisions)`. Human decisions map to office status; score zones remain recommendations.
  - Weekly attendance completeness now requires five distinct dates with completed check-out (or explicit minutes); incomplete weeks do not produce `HOURS_BELOW_MIN`.
  - Partial-pay findings no longer invent a zero received amount when it is absent; payday lateness does not invent missing `daysLate`.
  - Complaint triage ignores cited events unless the complaint's `caseId` and office match the supplied case.
  - Office scoring no longer treats complaint workflow status `inspection` as substantiation. Empty offices remain provisional green/100 as specified, with explicit Arabic wording that the score is not a reliable assessment.
  - Score component notes now identify their data source in Arabic.
  - Added `tests/m3.test.ts` with 25 tests covering the requested edge cases and named invariants; source-level count across engine, v2, platform-store and M3 test files is 53.
  - Fixture zones per current v2 baseline: Ufuq yellow; Sana, Mizan, Rawasi, Nukhba and Wafa green; Wafa provisional.
- Checks: typecheck — (not run) · lint — (not run) · test — (not run; 53 test cases counted from source) · build — (not run)
- Next: run `npm run typecheck && npm run lint && npm test && npm run build`; review the CI results before merging. M6 must approve an additive contract field or explicit human decision signal for substantiated complaints before scoring can count them.
- Blocked by / REQUEST to M6: `Complaint` has no field that distinguishes a substantiated human finding from ordinary workflow statuses; do not infer substantiation from `decided` or `inspection`. Please approve a frozen-contract additive change or define a trusted signal.
- Contract/scope questions for M6: `zoneHistory` is derived from the supplied human decisions and is not persisted; `HoursStatement.fingerprint` remains unset because fingerprinting belongs to the separate crypto flow. No threshold, legal wording, or `lib/types.ts` change was made.

---

### [2026-12-05 14:54 Riyadh] M4 — Production Gemini verification and M5 handoff
- Branch/PR: M4 source prepared from main at 8bebf02 / not opened
- Done: Deployed the M4 implementation to https://insaf-ten.vercel.app/ with Vercel Drop. Production receipt extraction returned SAR 3,000, 2026-11-28, out, mode gemini. Production triage returned mode gemini with summaryAr, missingAr and toneFlag. Gemini 3.8 Flash uses low thinking and a 45-second deadline, as approved by Suhaib for the demo.
- Changed files: lib/ai/gemini.ts and this handoff in addition to the M4 implementation files listed below.
- Checks: typecheck passed · lint passed · test passed (51) · Vercel build Ready. Earlier keyless production confirmed fallback extraction and rules triage. Final source retains no-key tests. The final deployment was tested with the key; no production key was removed for this check.
- Next: Submit this M4 change set as a separate PR. M1 wires upload and confirmation; M5 adopts the shared helpers in its screens.
- RESOLVES: M5-console — Platform store, supervisor view and full regulator console (T-M5-1…T-M5-4). Supplies hashFile(file) in lib/crypto/hash.ts, tamperDemo(log, seq) and exportChain(log, payloads?) in lib/crypto/chain.ts, and public/demo-docs/training-plan-photo.png. Inspection can omit the dataUrl when persisting evidence metadata. The audit UI should pass payloads when exporting if it wants content verification in /verify.
- Blocked by / REQUEST to M5: Replace the local inspection hash and audit tamper workarounds once M4 merges. Verify that the stored audit log stays intact after the tamper demo.
- Contract/scope questions for M6: None for the M4 PR. Vercel Drop is the current deployment; a GitHub-connected deployment and end-to-end trainee UI are separate integration work.

---

### [2026-12-05 13:53 Riyadh] M4 — Demo evidence, shared verification helpers and AI fallback checks
- Branch/PR: local snapshot based on main at 8bebf02 / not opened
- Done: Added the four fictional PNGs and statement CSV, CSV-to-draft import, attachment hashing, verification URL, audit export and tamper helpers. Hardened the existing extraction and triage routes while retaining the Gemini 3.8 Flash default and both fallbacks.
- Changed files: `public/demo-docs/{statement-nov.png,message-nov.png,receipt-nov.png,statement.csv,training-plan-photo.png}`, `lib/ai/csv.ts`, `lib/crypto/{hash,chain}.ts`, `app/api/{extract,triage}/route.ts`, `tests/{ai-csv,ai-fallback,crypto-chain}.test.ts`, and this log.
- Checks: typecheck ✓ · lint ✓ · test ✓ (51 passed) · build ✓. The local production server served the receipt, returned 3000 / 2026-11-28 / out in fallback mode, and returned the original triage text with mode rules.
- Next: Submit the M4 branch for review, create the Insaf Vercel project from the private repository, and test the receipt in Gemini and keyless modes on Vercel. Deployment URL pending.
- Blocked by / REQUEST to M1: wire evidence import into the trainee timeline when ready. REQUEST to M2: adopt verifyUrl if replacing the existing local QR URL construction. REQUEST to M5: adopt the shared helpers in the console, preserving the inspection metadata-only storage and audit payload export.
- Contract/scope questions for M6: None for the small demo image. Vercel rejected the private repository import in the signed-out session. Owner needs to sign in with private-repository access and enter GEMINI_API_KEY in Vercel.
### [2026-12-05 14:12 Riyadh] M1 — Trainee journey from mock sign-in through relocation
- Branch/PR: `m1/frontend-journey` / not opened
- Done:
  - Shipped the four-role mock Nafath entry, Riyadh-date daily loop, one-shot geofence, manual attendance, checkout and pending report, payday declarations, week/month progress and dismissible rights tips. The demo keeps Sara’s already-confirmed November payday visible and opens the return-request draft without duplicating a confirmed request.
  - Connected the four-task mobile setup and review, the v1 timeline drawer and link prompt described in the blueprint, v2 fact types and grouped attendance, and the result ledger with per-figure sources. The v1 routes on main were stubs. Recreated the specified interactions from the blueprint. Attachments retain filenames and SHA-256 fingerprints. AI fields and attachments are persisted on explicit confirmation.
  - Connected complaints, relocation and support to M5’s existing store. RESOLVES: M5-console (by Claude for BUNYAN) — Platform store, supervisor view and full regulator console (T-M5-1…T-M5-4). RESOLVES: M2 (design lead, by Claude for BUNYAN) — «المحضر» docket re-skin of the design system, for the M1 surface.
  - Production Chromium at 375px verified the November upload, confirmation and link → SAR 1,000 documented retained → 100% complaint and platform queue record. Walked M5’s inspection, notice, office reply and removal through the UI, then selected a Jeddah green office and verified the saved choice and fingerprint after reload. Verified the weak complaint still submits, the setup fits at 375px and completes under three minutes in automation, the offline FAQ and human ticket work, and all four attendance results are usable. Checked localStorage for raw coordinates and checked the trainee audit entries for sequential links. No browser page errors in the walkthrough.
  - Changed pages: `app/login/page.tsx`, `app/today/page.tsx`, `app/case/new/page.tsx`, `app/case/[id]/page.tsx`, `app/case/[id]/result/page.tsx`, `app/case/[id]/complaint/page.tsx`, `app/case/[id]/relocate/page.tsx`, `app/help/page.tsx`.
  - Changed journey files: `components/journey/attachments.ts`, `attendance.tsx`, `demo-receipt.ts`, `event-drawer.tsx`, `events.tsx`, `shell.tsx`, `today-panels.tsx`. Also changed `lib/store.ts` and `docs/HANDOFF.md`.
- Checks: typecheck ✓ · lint ✓ · test ✓ (40 passed) · build ✓
- Next: Review the trainee journey on the integrated demo. Replace the local hours-statement builder when the M3 helper lands.
- Blocked by / REQUEST to M2, M3, M4, M5-console: M2 can now read `useCaseStore.getState().auditByCase[caseId]` after `flushAudit()` for the trainee’s confirmed-event history. Wire it into the printable file with the existing fixture snapshot available for demo records that predate the live journal. M3’s `hoursStatement` is available on `m3/complete-engine-v2` and absent on main. M4’s demo PNGs are absent on main, so M1 provides a fictional `receipt-nov.png` download from the extraction drawer. M5-console owns the missing `/admin/inspections` index. The inspector role currently opens a pending inspection’s detail route and otherwise lands on `/admin`.
- Contract/scope questions for M6: The M5 relocation action saves the office choice. M1 saves the reviewed `HoursStatement` and fingerprint in the trainee store. The display uses blueprint-v2 §14’s provisional «نوصي باحتسابها» wording. Support FAQ and extraction were verified offline. No Gemini-key or Vercel verification was performed.

---

### [2026-12-05 08:00 Riyadh] M5-console (by Claude for BUNYAN) — Platform store, supervisor view and full regulator console (T-M5-1…T-M5-4)
- Branch/PR: stacked, merge in order: `claude/project-thread-86uw02` (prompt) → `-store` (T-M5-1) → `-triage` (T-M5-2) → `-offices` (T-M5-3) → `-desk` (T-M5-4) / see GitHub
- Done:
  - `prompts/M5-console.md` upgraded (approved by BUNYAN in the thread): guards enforced in the store, live-score note, fallbacks for missing M3/M4 helpers, hydration and audit-queue rules, test location.
  - `lib/platform-store.ts` (key `insaf-platform-v1`, `skipHydration`). API: `setRole`, `setActor`, `submitComplaint(k, triage?)`, `reviewComplaint(id, action, noteAr)`, `saveAiSummary`, `openIdentity`, `assignInspection`, `saveInspection`, `issueNotice`, `recordOfficeReply`, `decide`, `openTicket`, `replyTicket`, `setTicketStatus`, `chooseRelocation({caseId, fromOfficeId, toOfficeId, traineeAlias?})`, `logSupervisorSignoff`, `resetPlatformDemo`, `ensureGenesis`, `flushAudit`. Guarded actions return `{ok:true,id}` or `{ok:false,errorAr}`. Helpers: `mergeCases`, `latestInspection`, `latestNotice`, `hasVerifiedEvidence`, `pendingRejectBy`, `seedPlatform(now)`.
  - Enforced in the store and unit-tested (11 tests): only `decide()` changes `Office.status`; non-`keep` decisions need a notice plus the office reply (or an expired 15-day window); suspend/remove need a `serious` inspection or a substantiated complaint; reject = `propose_reject` + `confirm_reject` by a different admin; no one-person `close` of an undecided complaint; relocation only after a human removal/suspension, never into a full office; every action is one entry in the hash chain (serialised queue, payloads kept so `verifyChain(log, payloads)` checks content).
  - Pages: `/supervisor`, `/admin`, `/admin/complaints`, `/admin/complaints/[id]`, `/admin/offices/[id]`, `/admin/inspections/[id]`, `/admin/tickets`, `/admin/audit`, on M2's docket components (DocketHeader, Clause, WithMargin, Redacted, SealStamp only on an intact chain). RESOLVES: «المحضر» docket re-skin (07:45) REQUEST to M5.
  - Demo path walked in Chromium (Playwright, production build): Ufuq 63 → 51 once Sara's Nov transfer is confirmed → Sara forwarded → k-weak needs_info, one admin can't reject → inspection `serious` at 375px (photo hashed in browser, only the hash kept) → 49 red recommended → decide refused before notice → notice, office reply, `remove_and_refer` with printed routes → Fahd 21 h alert → AI ticket draft approved by a human → chain verifies, tamper breaks seq 7. No console errors; no horizontal overflow at 375px. Screenshots: `docs/review/m5/`.
- Checks: typecheck ✓ · lint ✓ · test ✓ (40 passed) · build ✓ (each of the five branches)
- Next: M5 (legal) reviews the console wording (zone, decision, integrity alert); add `HoursStatement` to the affected-trainee table once M3 ships `hoursStatement`.
- Blocked by / REQUEST to M1: call `usePlatformStore.getState().submitComplaint(...)` from `/case/[id]/complaint` and `chooseRelocation(...)` from `/case/[id]/relocate` (read office status from `usePlatformStore`); the supervisor sign-off upserts Fahd into `useCaseStore` because fixture trainees aren't in it. REQUEST to M3: `integrityAlerts` and `hoursStatement` (console uses a local fallback in `components/console/data.ts`); healthy fixture aliases read «متدرب a (افتراضي)». REQUEST to M4: `hashFile` and `tamperDemo` (console uses `sha256Hex` and an in-memory edit meanwhile).
- Contract/scope questions for M6: `tests/platform-store.test.ts` sits in M3's `tests/` because vitest only runs `tests/**` (the upgraded prompt records this). Ufuq shows 51 only after demo step 3; on a fresh reset it shows 63 until Sara confirms `receipt-nov.png`.

### [2026-12-05 09:55 Riyadh] M2 (design lead, by Claude for BUNYAN) — «المحضر» verify: match-and-stamp moment
- Branch/PR: claude/project-thread-tokciy-verify → into m2/local-verification (stacked on PR #5) / see GitHub
- Done:
  - /verify: display headline, a three-step «أولًا/ثانيًا/ثالثًا» explainer, «ولا يُرفع شيء».
  - Match: the recomputed SHA-256 inks from grey to Diwan green left to right over 400ms, then the «مطابق» SealStamp is stamped once (260ms). This is the only animated seal in the product. Screen readers get the hash once via aria-label.
  - Mismatch: a red start-border sheet, no seal, hash in grey.
  - Reduced motion: added `animation-delay: 0` to the global reduced-motion rule so delayed animations end at once.
  - Verified end-to-end in Chromium: downloaded Sara's JSON from the file page, opened the QR link → «مطابق» + seal; edited one character → «غير مطابق».
  - Merge note: resolved conflicts with PR #5 in app/page.tsx (kept the new landing, adopted #5's source wording «بيان التأمينات في ملف سارة الافتراضي») and HANDOFF.md (kept every entry).
- Checks: typecheck ✓ · lint ✓ · test ✓ (29 passed) · build ✓
- Next: M1 and M5 adopt Wordmark/DocketHeader/Clause/Redacted (REQUEST in the 07:45 entry).
- Blocked by / REQUEST to M<X>: REQUEST to M2 (Renad): `components/outputs/review/*.webp` (review screenshots from PR #5) look like they belong outside the app source (e.g. docs/review/); please move or drop them.
- Contract/scope questions for M6: none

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
### [2026-12-05 03:08 Riyadh] M2 — Deliver the design system, fact file and verification
- Branch/PR: `m2/design-system` [#2](https://github.com/IyadAbouelseoud/hema/pull/2), `m2/public-pages` [#3](https://github.com/IyadAbouelseoud/hema/pull/3), `m2/printable-file` [#4](https://github.com/IyadAbouelseoud/hema/pull/4), `m2/local-verification` [#5](https://github.com/IyadAbouelseoud/hema/pull/5)
- Done:
  - `/ui` exposes the shared Arabic RTL controls and demo states. Chromium confirmed visible keyboard focus, Tab containment in the drawer and focus restoration after Escape.
  - The landing page links straight to a completed Sara fixture for review while keeping the requested sign-in CTA. `/tests` evaluates all 13 scenarios and expands the expected and actual results. `/vision` describes seven proposals and the agreements they require.
  - The complete Sara fixture prints on one A4 page in Chromium with the Arabic ledgers, evidence, legal references, selected referrals, fingerprint, QR, and audit snapshot head. Funding and payday fixtures exercised the HRDF and amicable settlement choices.
  - JSON exported from the file matches in `/verify`; editing the fictional documented return from `3000` to `2000` gives a mismatch. An intact chain passes and changing entry `seq 2` reports that sequence. Chromium observed no upload request. All six M2 screens fit a 375px viewport.
  - Screenshots: landing [before](../components/outputs/review/home-before.webp) and [after](../components/outputs/review/home-after.webp) · fact file [before](../components/outputs/review/file-before.webp) and [after](../components/outputs/review/file-after.webp) · [one-page A4 print](../components/outputs/review/file-print.webp).
  - Changed files: `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `app/ui/layout.tsx`, `app/ui/page.tsx`, `app/case/[id]/file/page.tsx`, `app/case/[id]/file/print.css`, `app/verify/page.tsx`, `app/tests/page.tsx`, `app/vision/page.tsx`, `docs/HANDOFF.md`.
  - Shared UI files: `components/ui/controls.tsx`, `drawer.tsx`, `icon.tsx`, `index.ts`, `layout.tsx`, `status.tsx`.
  - Output files under `components/outputs/`: `case-file.tsx`, `export-data.ts`, `facts.tsx`, `ledgers.tsx`, `public-header.tsx`, `routing-chooser.tsx`, `verification.ts`, `verify-form.tsx`, plus the five linked review images.
  - Design review §7.1 ✓ IBM Plex Arabic and Mono; flat paper and ink palette. §7.2 ✓ One inline 1.5 px SVG icon set and text symbols. §7.3 ✓ Asymmetric landing layout. §7.4 ✓ Fixture, engine and survey sources with the sample label on each survey signal. §7.5 ✓ Plain action copy. §7.6 ✓ Distinct control, sheet and tag radii; elevation only on the drawer. §7.7 ✓ Hairline rules and no decorative edge accents. §7.8 ✓ Information visible by default or opened by keyboard and touch. §7.9 ✓ Measured main text colours at or above 4.5:1; gold only on the verified seal.
  - Accessibility review §8 ✓ Visible input labels with associated hints and errors. ✓ Statuses use an icon or shape plus text and colour. ✓ Keyboard focus is visible and trapped in open drawers, with Escape to close. ✓ Arabic RTL document with LTR numbers, hashes and identifiers.
- Checks: typecheck ✓ · lint ✓ · test ✓ (29 passed) · build ✓
- Next: M6 reviews the stacked PRs in order, starting with the shared design system.
- Blocked by / REQUEST to M1 and M5-console: Connect the real trainee audit history when the stores expose it. This branch prints and exports a labelled chain compiled from confirmed facts at file creation. The mandated `/login` CTA reaches the current M1 placeholder until M1 completes its flow.
- Contract/scope questions for M6: The reference and step examples use Arabic-Indic digits, while the design system mandates Western digits for the whole screen; the implementation follows the Western-digit rule. The required purple evidence token is defined and the UI renders circumstantial evidence in ink with its own link icon to meet the no-purple rule. The full legal excerpts appear on screen and the A4 print lists the citations with their legal-review note.

---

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
