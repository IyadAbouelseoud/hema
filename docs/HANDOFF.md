# Handoff log

Newest entry on top. Format and rules: `AGENTS.md` §7. Read the last 5 entries before you start.
The pre-pivot log («إنصاف», 4–5 Dec 2026) is in git history at commit `c2b4967`.

---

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
