# Handoff log

Newest entry on top. Format and rules: `AGENTS.md` §7. Read the last 10 entries before you start.

---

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
