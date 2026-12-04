# Handoff log

Newest entry on top. Format and rules: `AGENTS.md` §7. Read the last 10 entries before you start.

---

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
- Contract/scope questions for M6: cash-return additions (atm_withdrawal, «مدعوم بقرينة», S8) are NOT in scope for the initial build.
