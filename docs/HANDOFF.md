# Handoff log

Newest entry on top. Format and rules: `AGENTS.md` §7. Read the last 5 entries before you start.
The pre-pivot log («إنصاف», 4–5 Dec 2026) is in git history at commit `c2b4967`.

---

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
