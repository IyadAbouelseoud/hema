# AGENTS.md — rules for every AI agent in this repo

You are building **«مِراس» (Miras; formerly «بُنيان»)**: a proposed Saudi Bar Association (الهيئة السعودية للمحامين) platform that takes a trainee lawyer from graduation to licence in one place. Final pitch: **Mon 7 Dec 2026**. Lead and only reviewer: **BUNYAN** (`IyadAbouelseoud`). Read this file fully before any edit.

## 1. Sources of truth (read in this order)
1. `AGENTS.md` (this file): process rules.
2. `docs/build-plan.md`: features (F1–F24), architecture, rules, demo path. **Wins on scope.**
3. `lib/domain/types.ts`: the data contract.
4. `docs/ux-design-plan.md`: mandatory for every screen (navigation, psychology, tokens, anti-slop rules, voice).
5. `docs/idea.md`: the product story. `docs/research-brief.md`: facts we may say aloud.
6. `docs/HANDOFF.md`: live log. Read the last 5 entries before starting.
7. `prompts/BUILD.md`: the build prompt for the next session.
Background only: `docs/research/**` (pre-pivot research; facts still useful, product ideas there are obsolete).

If two sources disagree: types.ts > build-plan > ux-design-plan > idea. Note the conflict in your handoff entry.

## 2. Non-negotiables
- **It must look like a real product.** No «تجريبي», «نموذج افتراضي», "demo", "prototype", "mock", "sample" anywhere in the UI. No persona labels. The only framing line is the footer «منصة مقترحة بإشراف الهيئة السعودية للمحامين». Do not use real logos (Najiz, MoJ, SBA, Qiwa, Mudad); entity names appear as plain text only.
- **Fictional data only.** Every person, office, licence number and court reference is invented. Never add real people, firms, IDs or bank data.
- **No secrets in git.** `GEMINI_API_KEY` lives in `.env.local` and Vercel only.
- **AI assists, humans decide.** AI extracts, summarises and flags missing info. It never rejects a report, never changes a status by itself, and its output shows «اقتراح آلي — يحتاج تأكيدك» until a human confirms.
- **Najiz check has three states only:** «حضور مؤكَّد» / «تحتاج مراجعة» / «بيانات التحقق غير متاحة». An unavailable record is never a rejection; it asks for clarification.
- **No confidential reports (بلاغ سري).** BUNYAN dropped the feature on 6 Dec 2026. Do not add a reporting channel, page or data for it.
- **Match rank lists are confidential:** an office never sees how a trainee ranked its seat.
- **Escalation rule:** late report → justification requested; 3 months with no report, contact or justification → referred to the authority. A justification pauses; it never deletes history.
- **Risk scores and badges are recommendations.** Only a human inspection outcome changes an office's standing.
- **Seat terms are published before interviews** and cannot change after a match.
- **No location tracking, no selfies, no biometrics.** Verification comes from official records.
- **Legal wording:** cite articles as facts («وفق المادة 34 من اللائحة التنفيذية لنظام المحاماة»). Never write a verdict about a person or office.
- **Western digits** everywhere in the UI.

## 3. Ownership
BUNYAN owns everything and merges every PR. If several agents run at once, split by folder and say so in `docs/HANDOFF.md` before starting:
| Area | Paths |
|---|---|
| Domain | `lib/domain/**`, `lib/data/**`, `lib/integrations/**`, `tests/**` |
| Trainee | `app/trainee/**` |
| Office | `app/office/**` |
| Authority + inspector | `app/authority/**`, `app/inspector/**`, `app/api/**`, `lib/ai/**` |
| Shell + design system | `app/page.tsx`, `app/layout.tsx`, `app/login/**`, `app/globals.css`, `components/**` |

## 4. The contract (`lib/domain/types.ts`)
Additive optional fields only after the foundation PR. Never rename or remove a field. Write the change in your handoff entry.

## 5. Engineering rules
- Stack (fixed): Next.js 16 App Router, TypeScript strict, Tailwind v4, Zustand (persist), Zod, Vitest, lucide-react, date-fns, qrcode.react. Gemini via REST (`lib/ai/gemini.ts`). Ask BUNYAN before adding a dependency.
- Arabic RTL. Logical classes only (`ms-`, `pe-`, `start`, `end`). Numbers, dates and references in `dir="ltr"` spans with `num`.
- `lib/domain` is pure: no React, no `window`, no `Date.now()` (pass `now`). Thresholds live only in `lib/domain/rules.ts`.
- All mutable state is in `lib/store.ts`; the signed-in account is in `lib/session.ts`. Do not duplicate state.
- Every page uses `PortalShell` (via the portal `layout.tsx`) and starts with `PageHeader` (title, one-line purpose, ≤ 1 primary action).
- Navigation lives in `components/shell/nav.ts`. A nav item stays `ready: false` until its page ships; flip it in the same PR.
- Use the shared components in `components/ui` (Chip, BrickBar, PageHeader, Stat, Section, SourceTag, Explain, EmptyState). Same job, same component.
- Every number on screen has a source line (`SourceTag` or `Stat.source`).
- No database, no real auth, no external calls except `/api/assist` (Gemini, with offline fallback).

## 6. Git workflow
- `main` deploys to production (Vercel project `hema` → https://hema-sigma-one.vercel.app). Keep it green.
- Work on a branch, open a PR, BUNYAN merges (merge commit). Never force-push.
- Before every commit: `npm run typecheck && npm run lint && npm test`. Before a PR also `npm run build`.
- Commit messages: imperative, one line (`Add monthly report form`).
- Note: `next dev` may rewrite this file. Restore it with `git checkout AGENTS.md` before committing.

## 7. Handoff (mandatory)
At the end of every session, add an entry to the TOP of `docs/HANDOFF.md`:
```
### [YYYY-MM-DD HH:MM Riyadh] <who> — <one-line summary>
- Branch/PR: <branch> / <link or "not opened">
- Done: <verifiable bullets>
- Checks: typecheck ✓/✗ · lint ✓/✗ · test ✓/✗ (N passed) · build ✓/✗
- Next: <the next concrete step>
- Open questions for BUNYAN: <or "none">
```

## 8. Stop and ask BUNYAN before
Deleting files outside your area, adding a dependency, changing a threshold or the contract, adding legal text, touching deploy or env settings, or anything outside this repo. If checks fail 3 times on the same error, stop and write a handoff entry.
