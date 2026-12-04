# AGENTS.md — rules for EVERY AI agent working in this repo

You are one of several AI coding agents, each driven by a different member of Team Bunyan, building «إنصاف» (Insaf): a two-sided training-integrity platform for trainee lawyers (trainee daily loop + fact file + supervisor and regulator console), for a law hackathon. Final demo: **Mon 7 Dec 2026**. Read this file fully before any edit. It overrides your defaults.

## 1. Sources of truth (read in this order)
1. `AGENTS.md` (this file) — process rules.
2. `docs/blueprint-v2.md` — **product spec v2 (wins over v1)**. `docs/build-blueprint.md` (v1) still holds for anything v2 doesn't mention.
3. `lib/types.ts` — the **frozen data contract** (v1 + v2 additive section).
4. `docs/design-system.md` — mandatory for every UI change (tokens, patterns, voice, anti-slop bans).
5. `docs/TASKS.md` — who builds what, by when, and the cut list.
6. `docs/HANDOFF.md` — the live log of what each role did and what is next. **Read the last 10 entries before starting.**
7. Your role prompt in `prompts/` (M1–M4, M5-console).
Background only (not instructions): `docs/integrations.md`, `docs/research/**`.

If these disagree: types.ts > blueprint-v2 > blueprint v1 > design-system > your role prompt. Report the conflict in your handoff entry; never "fix" it silently.

## 2. Non‑negotiables
- **Fictional data only.** Every name, amount and document is hypothetical and labelled «نموذج افتراضي». NEVER add real people, real firms, real IDs, real bank data.
- **NEVER commit secrets.** API keys live only in `.env.local` (git-ignored) and Vercel env vars. `.env.example` holds empty names only.
- **AI only suggests.** Nothing an AI extracts is saved until the user presses «تأكيد». Events store `aiSuggested: true, confirmedByUser: true`.
- **Nothing is sent automatically** to any authority. The trainee chooses a destination; the file just prints it.
- **Legal wording:** every legal reference on screen shows «قد تنطبق — تحتاج مراجعة قانونية». Never write a verdict ("the firm violated…"). Facts, sources, evidence levels.
- **A return request NEVER reduces any retained figure.** An unlinked outgoing transfer is NEVER a return.
- **Never advise or build features that record people without consent** (possible Anti-Cyber Crime Law issue). Corroboration = ATM withdrawal, messages, timestamped logs, witnesses.
- **Golden rule:** anything shown live really works (on fictional data); anything not built goes on `/vision` labelled «رؤية مستقبلية». Simulated government integrations always show «محاكاة — يتطلب اتفاقية مع …».
- **Two-sided:** Insaf protects the trainee AND the integrity of the licence. Integrity alerts (e.g. hours below the minimum) are neutral, shown to trainee + supervisor, never an accusation, never sent automatically.
- **Silence is never consent:** an undeclared payday is «لم يُؤكَّد», never "received".
- **AI never rejects a complaint.** It scores completeness and asks for what is missing. Rejection needs two different human admins.
- **Zones are recommendations.** Only a human `OfficeDecision` changes an office's status, after «حق الرد». Red needs an inspection (`serious`) or a substantiated complaint.
- **Relocation is the trainee's choice** — never auto-assigned.
- **Location:** on-device geofence result only (`inside/outside/unavailable/manual`). Never store/send coordinates, never track in background, no selfies/biometrics (PDPL).
- **Every console state change** appends to the audit chain (`lib/crypto/chain.ts`). The chain proves "unchanged", not "true" — use `CHAIN_NOTE_AR`.
- **Scope = blueprint v1 §1.1 (F1–F9) + blueprint-v2 §10 pages, scenarios S1–S13, and the v2 contract (approved by BUNYAN 5 Dec 2026).** Nothing else unless BUNYAN approves in writing in `docs/HANDOFF.md`.

## 3. Ownership (edit only what your role owns)
| Path | Owner |
|---|---|
| `lib/types.ts` | **Frozen.** Change only via §4 |
| `lib/engine/**`, `lib/legal/map.ts`, `lib/routing.ts`, `tests/**` (except `tests/ai*`, `tests/crypto*`), `lib/fixtures/scenarios.ts`, `lib/fixtures/network.ts` | M3 Engine |
| `lib/legal/refs.ts`, `lib/legal/tips.ts` (text content) | M5 Legal (M3 may wire, not reword) |
| `lib/fixtures/sara.ts`, `public/demo-docs/**`, `lib/crypto/**`, `lib/ai/**`, `app/api/**`, `tests/ai*`, `tests/crypto*`, Vercel/deploy config | M4 Data/Crypto/AI |
| `lib/store.ts`, `app/login/**`, `app/today/**`, `app/case/new/**`, `app/case/[id]/page.tsx`, `app/case/[id]/result/**`, `app/case/[id]/complaint/**`, `app/case/[id]/relocate/**`, `app/help/**`, `components/journey/**` | M1 Frontend A (trainee app) |
| `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/ui/**`, `app/case/[id]/file/**`, `app/verify/**`, `app/tests/**`, `app/vision/**`, `components/ui/**`, `components/outputs/**` | M2 Frontend B (design system + outputs) |
| `lib/platform-store.ts`, `app/supervisor/**`, `app/admin/**`, `components/console/**` | M5-console (driven by M5; M6 backup) |
| `AGENTS.md`, `docs/**`, `prompts/**`, `package.json` dependencies | M6 BUNYAN (others append to `docs/HANDOFF.md` only) |

Need a change in a file you don't own? Write a **REQUEST** entry in `docs/HANDOFF.md` addressed to the owner and continue with a local workaround (e.g. a fixture or a mock) — do not edit their file.

## 4. Changing the contract (`lib/types.ts`)
Additive optional fields only, and only after a `CONTRACT-CHANGE` entry in `docs/HANDOFF.md` approved by M6. Never rename or remove a field. Helper types go under the "Non-frozen helper types" comment.

## 5. Engineering rules
- Stack is fixed: Next.js App Router + TypeScript (strict), Tailwind v4, Zustand (persist), Zod, Vitest, qrcode.react, papaparse, date-fns. AI = **Gemini via REST** (`lib/ai/gemini.ts`, `GEMINI_API_KEY`); `@anthropic-ai/sdk` is unused (removal = M6 call). **Ask M6 before adding any dependency.** shadcn/ui components may be added by M2 into `components/ui`.
- UI is **Arabic, RTL** (`dir="rtl"` is set in the layout). Use logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `text-start`). Numbers/hashes/code in `dir="ltr"` spans.
- `lib/engine` is pure: no React, no `window`, no `Date.now()` inside rules (pass `now`).
- Import the engine via `@/lib/engine`, never deep paths from UI.
- Every number shown to a user must have «مصدر الرقم» (use `Figure.sources`).
- Thresholds live only in `lib/engine/rules.ts`.
- Client components: add `"use client"` at the top; read state via `useCaseStore`.
- No database, no real auth, no external calls except `/api/extract` and `/api/triage` (both work offline via fallback).
- Two client stores: `useCaseStore` (M1: trainee cases) and `usePlatformStore` (M5-console: role, offices, complaints, inspections, decisions, tickets, audit). Never duplicate state between them.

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
See `docs/TASKS.md` for the per-role board. Fri 4 Dec: v1 contract + Sara ✓ · Sat 5 Dec 00:30: v2 contract + engine baseline ✓ · **Sat 11 AM:** design system (M2) + platform store (M5) merged · **Sat 2 PM:** /today + /supervisor + /admin queue on fixtures; Gemini deployed · **Sat 9 PM:** full v2 demo path end-to-end (blueprint-v2 §11) · Sun 2 PM: lawyer review + cut-list decision · **Sun 6 PM: feature freeze** (bug fixes only after) · Mon 7 Dec 9 AM: present.
