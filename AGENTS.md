# AGENTS.md — rules for EVERY AI agent working in this repo

You are one of several AI coding agents, each driven by a different member of Team Bunyan, building «إنصاف» (Insaf): a trainee-owned fact file for trainee lawyers, for a law hackathon. Final demo: **Mon 7 Dec 2026**. Read this file fully before any edit. It overrides your defaults.

## 1. Sources of truth (read in this order)
1. `AGENTS.md` (this file) — process rules.
2. `docs/build-blueprint.md` — product spec. Section numbers below (§) refer to it.
3. `lib/types.ts` — the **frozen data contract** (§4).
4. `docs/HANDOFF.md` — the live log of what each role did and what is next. **Read the last 10 entries before starting.**
5. Your role prompt in `prompts/` (M1–M4).

If these disagree: types.ts > blueprint > your role prompt. Report the conflict in your handoff entry; never "fix" it silently.

## 2. Non‑negotiables
- **Fictional data only.** Every name, amount and document is hypothetical and labelled «نموذج افتراضي». NEVER add real people, real firms, real IDs, real bank data.
- **NEVER commit secrets.** API keys live only in `.env.local` (git-ignored) and Vercel env vars. `.env.example` holds empty names only.
- **AI only suggests.** Nothing an AI extracts is saved until the user presses «تأكيد». Events store `aiSuggested: true, confirmedByUser: true`.
- **Nothing is sent automatically** to any authority. The trainee chooses a destination; the file just prints it.
- **Legal wording:** every legal reference on screen shows «قد تنطبق — تحتاج مراجعة قانونية». Never write a verdict ("the firm violated…"). Facts, sources, evidence levels.
- **A return request NEVER reduces any retained figure.** An unlinked outgoing transfer is NEVER a return.
- **Never advise or build features that record people without consent** (possible Anti-Cyber Crime Law issue). Corroboration = ATM withdrawal, messages, timestamped logs, witnesses.
- **Golden rule:** anything shown live really works; anything not built goes on `/vision` labelled «رؤية مستقبلية».
- **Scope = blueprint §1.1 (F1–F9), scenarios S1–S8, and the approved cash-return addition (`atm_withdrawal` event + «مدعوم بقرينة» evidence level `circumstantial`).** No other features, evidence levels, event kinds or scenarios unless BUNYAN approves in writing in `docs/HANDOFF.md`.

## 3. Ownership (edit only what your role owns)
| Path | Owner |
|---|---|
| `lib/types.ts` | **Frozen.** Change only via §4 |
| `lib/engine/**`, `lib/legal/map.ts`, `lib/routing.ts`, `tests/**`, `lib/fixtures/scenarios.ts` | M3 Engine |
| `lib/legal/refs.ts` (text content) | M5 Legal (M3 may wire, not reword) |
| `lib/fixtures/sara.ts`, `public/demo-docs/**`, `lib/crypto/**`, `lib/ai/**`, `app/api/**`, Vercel/deploy config | M4 Data/Crypto/AI |
| `lib/store.ts`, `app/case/new/**`, `app/case/[id]/page.tsx`, `app/case/[id]/result/**`, `app/login/**`, `components/journey/**` | M1 Frontend A |
| `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/case/[id]/file/**`, `app/verify/**`, `app/tests/**`, `app/vision/**`, `components/ui/**`, `components/outputs/**` | M2 Frontend B |
| `AGENTS.md`, `docs/**`, `prompts/**`, `package.json` dependencies | M6 BUNYAN (others append to `docs/HANDOFF.md` only) |

Need a change in a file you don't own? Write a **REQUEST** entry in `docs/HANDOFF.md` addressed to the owner and continue with a local workaround (e.g. a fixture or a mock) — do not edit their file.

## 4. Changing the contract (`lib/types.ts`)
Additive optional fields only, and only after a `CONTRACT-CHANGE` entry in `docs/HANDOFF.md` approved by M6. Never rename or remove a field. Helper types go under the "Non-frozen helper types" comment.

## 5. Engineering rules
- Stack is fixed: Next.js App Router + TypeScript (strict), Tailwind v4, Zustand (persist), Zod, Vitest, qrcode.react, papaparse, date-fns, @anthropic-ai/sdk. **Ask M6 before adding any dependency.** shadcn/ui components may be added by M2 into `components/ui`.
- UI is **Arabic, RTL** (`dir="rtl"` is set in the layout). Use logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `text-start`). Numbers/hashes/code in `dir="ltr"` spans.
- `lib/engine` is pure: no React, no `window`, no `Date.now()` inside rules (pass `now`).
- Import the engine via `@/lib/engine`, never deep paths from UI.
- Every number shown to a user must have «مصدر الرقم» (use `Figure.sources`).
- Thresholds live only in `lib/engine/rules.ts`.
- Client components: add `"use client"` at the top; read state via `useCaseStore`.
- No database, no real auth, no external calls except `/api/extract`.

## 6. Git workflow
- `main` is always green and deployable. Never push to `main` directly; never force-push.
- Branch: `m<N>/<short-feature>` (e.g. `m1/add-event-drawer`). Small PRs (≤ ~400 lines). PR title: `[M1] Add event drawer`.
- Before every commit, run and pass: `npm run typecheck && npm run lint && npm test` and before a PR also `npm run build`.
- Rebase on `main` before opening a PR. BUNYAN (M6) reviews and merges.
- Commit messages: imperative, one line, prefixed with role: `M3: add HOURS_OVER_LIMIT rule`.

## 7. Handoff system (mandatory)
At the **end of every agent session** (and whenever you stop mid-task), append an entry to the TOP of the log in `docs/HANDOFF.md` using exactly this template:

```
### [YYYY-MM-DD HH:MM Riyadh] M<N> — <one-line summary>
- Branch/PR: <branch> / <PR link or "not opened">
- Done: <bullets, each verifiable>
- Checks: typecheck ✓/✗ · lint ✓/✗ · test ✓/✗ (N passed) · build ✓/✗
- Next: <the next concrete step for this role>
- Blocked by / REQUEST to M<X>: <what you need, or "none">
- Contract/scope questions for M6: <or "none">
```
Never edit or delete another role's entry. If you consumed someone's REQUEST, reply in your own entry with `RESOLVES: <their entry title>`.

## 8. Stop and ask your human before
Deleting files, adding a dependency, editing a file you don't own, changing `lib/types.ts`, changing a threshold, adding any legal text, touching deploy/env settings, or any action outside this repo. If checks fail 3 times in a row on the same error, stop and write a handoff entry describing it.

## 9. Milestones (Riyadh time)
Fri 4 Dec 8 PM: types frozen + Sara fixture (done in scaffold) · **Sat 5 Dec 2 PM:** engine green, crypto + /api/extract working, F1/F2 forms on the store · **Sat 9 PM:** full journey wired (setup → events → result → file → verify → tests) · Sun 2 PM: lawyer feedback applied · **Sun 6 PM: feature freeze** (bug fixes only after).
