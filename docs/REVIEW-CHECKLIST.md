# Insaf — final review prompt and checklist

Use this before every merge to `main` from now until the demo (Mon 7 Dec 2026, 9 AM Riyadh), and once more at feature freeze (Sun 6 Dec, 6 PM).
Paste the **Review prompt** into any AI agent (or follow it yourself). The **Checklist** is what the agent must prove, with evidence, item by item.

---

## 1. Review prompt (copy-paste)

```
You are the final reviewer for «إنصاف» (Insaf) in the repo IyadAbouelseoud/hema. The demo is Mon 7 Dec 2026.
Read, in order: AGENTS.md, docs/blueprint-v2.md (§10 pages, §11 demo path, §12 cut list), lib/types.ts,
docs/design-system.md, docs/TASKS.md, and the last 10 entries of docs/HANDOFF.md.

Then review <PR number / branch / "main"> against docs/REVIEW-CHECKLIST.md §2:
1. List every changed file and its owner from AGENTS.md §3. Flag any file edited by a role that does not own it.
2. Merge the branch onto the latest main locally. Report conflicts.
3. Run on a fresh clone: npm ci && npm run typecheck && npm run lint && npm test && npm run build. Paste the counts.
4. Start the production build (npx next start -p 3100) and walk the demo path in §3 in Chromium at 1280px and 375px.
   Record console errors, horizontal overflow, and any step that fails.
5. Grep the diff for each non-negotiable in §2.B and say pass/fail with the line that proves it.
6. Output: a table (item · pass/fail · evidence), then a list of blocking issues, then non-blocking issues.
   Do not fix files you do not own; write a REQUEST in docs/HANDOFF.md instead.
Never commit secrets. Never push to main. Restore AGENTS.md if `next dev` rewrote it.
```

---

## 2. Checklist

### A. Process
- [ ] Every changed file is owned by the PR's role (AGENTS.md §3), or a REQUEST/approval for it exists in HANDOFF.
- [ ] `lib/types.ts` unchanged, or a CONTRACT-CHANGE entry approved by M6 exists. Additive only.
- [ ] No new dependency in `package.json` without M6 approval.
- [ ] HANDOFF entry added at the top, in the AGENTS.md §7 template, with real check results (not "not run").
- [ ] Branch rebased/merges cleanly on main; PR ≤ ~400 lines or split with a reason.
- [ ] `AGENTS.md` not rewritten by `next dev`.

### B. Non-negotiables (grep the diff)
- [ ] Fictional data only; every person/office/amount labelled «افتراضي» / «نموذج افتراضي».
- [ ] No secret in git: `git grep -nE 'AIza|sk-[A-Za-z0-9]|GEMINI_API_KEY *= *[^ ]'` returns only `.env.example` with an empty value.
- [ ] AI output is a suggestion until «تأكيد»; saved events carry `aiSuggested: true, confirmedByUser: true`.
- [ ] Nothing is sent to an authority automatically; routing only prints.
- [ ] Every legal reference shows «قد تنطبق — تحتاج مراجعة قانونية»; no verdict wording.
- [ ] A return **request** never lowers a retained figure; an unlinked outgoing transfer is never a return.
- [ ] Undeclared payday reads «لم يُؤكَّد», never "received".
- [ ] AI never rejects a complaint; rejection needs two different admins.
- [ ] Office status changes only through a human `decide()` after notice + right of reply; red/suspend/remove needs a `serious` inspection or substantiated complaint.
- [ ] Relocation is the trainee's choice.
- [ ] Geolocation: only `inside/outside/unavailable/manual` is stored; no coordinates in state, localStorage or network; no background tracking, selfies or biometrics.
- [ ] No feature records people without consent.
- [ ] Every console state change appends to the audit chain; chain copy uses `CHAIN_NOTE_AR`.
- [ ] Simulated government integrations show «محاكاة — يتطلب اتفاقية مع …»; unbuilt features live on `/vision` as «رؤية مستقبلية».
- [ ] Every number on screen has «مصدر الرقم».
- [ ] Thresholds only in `lib/engine/rules.ts`; engine stays pure (no React, `window`, `Date.now()`).

### C. Quality gates (fresh clone)
- [ ] `npm run typecheck` ✓ (runs `next typegen` first, so a fresh clone works without a prior build)
- [ ] `npm run lint` ✓
- [ ] `npm test` ✓ — record the count
- [ ] `npm run build` ✓
- [ ] No console errors on any route; no horizontal overflow at 375px.

### D. Design and accessibility (docs/design-system.md)
- [ ] Docket components (`Wordmark`, `DocketHeader`, `Clause`, `Redacted`, `SealStamp`) used on new screens; seal animates only on `/verify` match.
- [ ] Arabic RTL with logical classes; numbers, hashes and code in `dir="ltr"`; Western digits.
- [ ] Visible labels, keyboard focus, status = icon/shape + text + colour, contrast ≥ 4.5:1.

---

## 3. Demo path to walk (blueprint-v2 §11)

1. `/` → «ابدأ كمتدربة (سارة)» → `/login` (mock Nafath, «محاكاة») → `/today`.
2. `/today`: check in (geofence result only), check out + daily report, payday declaration, rights tip.
3. Timeline `/case/sara-demo`: upload `receipt-nov.png`, review the AI suggestion, press «تأكيد», link it to the return request.
4. `/case/sara-demo/result`: documented retained figure updates with sources; Ufuq score drops 63 → 51 in `/admin`.
5. `/case/sara-demo/file`: fact file prints on **one A4 page** (Chromium PDF), QR and fingerprint present.
6. Download the JSON → `/verify?h=…` → upload → **«مطابق»** + seal; edit one character → «غير مطابق».
7. `/case/sara-demo/complaint`: submit → appears in `/admin/complaints`; weak complaint → needs info, one admin cannot reject.
8. Inspector: inspection `serious` at 375px → red recommended → decision refused before notice → notice → office reply → `remove_and_refer`.
9. `/case/sara-demo/relocate`: trainee picks a green office; choice persists after reload.
10. `/supervisor`: Fahd's low-hours integrity alert (neutral wording); sign-off logged.
11. `/admin/tickets` AI draft approved by a human; `/admin/audit` chain verifies, tamper breaks the right `seq`.
12. `/tests` all scenarios pass; `/vision` labelled «رؤية مستقبلية».

## 4. Deployment check
- [ ] The team link is the Vercel project connected to GitHub `main` (auto-deploys on merge), not a manual upload.
- [ ] `GEMINI_API_KEY` set in Vercel → Settings → Environment Variables (Production + Preview), never in git.
- [ ] Deployment Protection off for Production (Settings → Deployment Protection → Vercel Authentication: disabled), so anyone with the link can open it.
- [ ] The deployed `/today`, `/admin` and `/verify` match the latest main commit (Vercel → Deployments shows the commit SHA).
