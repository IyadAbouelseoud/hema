# Task board: v2 build (Sat 5 – Sun 6 Dec 2026, Riyadh time)

The spec is `docs/blueprint-v2.md`. Each teammate pastes their prompt from `prompts/` and then adds `Today's task: <ID>`.
**P0 = needed for the demo.** Do the cut list (blueprint-v2 §12) only if M6 calls it at Sun 2 PM.
Merge order matters: **T-M2-1 and T-M5-1 first** (everyone builds on them), then the M3/M4 libraries, then the screens.

| ID | Owner | Task | Due | Depends on | Done when |
|---|---|---|---|---|---|
| T-M6-0 | M6 | Review and merge the v2 contract PR (this one). Add collaborators. Map names to roles in `docs/HANDOFF.md` | Sat 9 AM | – | `main` has v2; every teammate can push branches |
| T-M2-1 | M2 | Design tokens + `components/ui/**` + `/ui` kitchen sink | **Sat 11 AM** | T-M6-0 | `/ui` renders every component and state |
| T-M5-1 | M5-console | `lib/platform-store.ts` (state, actions, audit append, reset) | **Sat 11 AM** | T-M6-0 | Store API listed in HANDOFF; M1 can call `submitComplaint` |
| T-M4-1 | M4 | Gemini key in Vercel + deploy + fallback tests | Sat 12 PM | T-M6-0 | Deployed URL works with and without the key |
| T-M3-1 | M3 | Edge-case tests, `hoursStatement`, `applyDecision`, `integrityAlerts` | Sat 1 PM | – | ≥45 tests green |
| T-M1-1 | M1 | `/login` (mock Nafath + roles) + `/today` daily loop | Sat 2 PM | T-M2-1, T-M5-1 | Check-in → report → payday banner works for Sara |
| T-M5-2 | M5-console | `/supervisor` + `/admin` overview + complaints queue | Sat 2 PM | T-M5-1 | Sara forwarded; k-weak → needs_info; no one-person reject |
| T-M4-2 | M4 | Demo docs (PNG/CSV + training-plan photo), `hashFile`, `verifyUrl`, chain export/tamper helpers | Sat 3 PM | – | `receipt-nov.png` → 3000 / 2026-11-28 / out |
| T-M1-2 | M1 | `/case/new` task-list setup + timeline v2 kinds + results v2 | Sat 6 PM | T-M1-1 | New case in < 3 min at 375px |
| T-M5-3 | M5-console | Office profile + right of reply + decision + inspection form | Sat 6 PM | T-M5-2, T-M3-1 | Ufuq: yellow → inspection serious → red recommended → decision with routes |
| T-M2-2 | M2 | Landing + file page v2 + routing chooser + `/verify` (file + chain) | Sat 6 PM | T-M2-1 | A4 print on one page; chain verify shows broken seq |
| T-M1-3 | M1 | `/case/[id]/complaint` + `/case/[id]/relocate` + `/help` | Sat 9 PM | T-M5-1, T-M3-1 | Sara complaint 100% → submitted; relocation choice saved |
| T-M5-4 | M5-console | `/admin/tickets` + `/admin/audit` (verify + tamper demo) | Sat 9 PM | T-M4-2 | Tamper shows the broken seq; an AI draft needs human approval |
| T-ALL-1 | M6 | **Full v2 demo run** on the Vercel URL, with and without the key | **Sat 9 PM** | all above | Every step in blueprint-v2 §11 works |
| T-M5-L | M5 (legal) | Lawyer review of the §14 open items, `RIGHTS_TIPS`, zone and decision wording, `verified:false` refs | Sun 12 PM | – | `refs.ts` updated; HANDOFF lists what was confirmed |
| T-M2-3 | M2 | `/tests` restyle (13/13) + `/vision` | Sun 12 PM | T-M2-1 | 13/13 shown; vision sections name the agreements they need |
| T-M6-1 | M6 | **Cut-list decision** (blueprint-v2 §12) | **Sun 2 PM** | T-ALL-1 | Decision recorded in HANDOFF |
| T-M6-2 | M6 | Pitch: 90 s + 3 min scripts, slides, judge Q&A (include the research corrections table) | Sun 4 PM | – | 3 rehearsals done |
| T-ALL-2 | all | **Feature freeze**, backup video, 3 rehearsals, uploads | **Sun 6 PM** | – | Bug fixes only after this |
| T-M6-3 | M6 | Keep the survey running with the v2 questions (below); refresh the numbers for the slide on Sun night | Sun 10 PM | – | Slide shows n=__, with the date |

## Survey v2 fixes (send from now on)
1. Replace «هل طُلب إرجاع مبلغ؟» with **«هل طُلب منك إعادة جزء من راتبك أنت (وليس أتعاب عميل)؟»** (R7 misread the old question).
2. Add «كم ساعة تقريبًا كنت تعمل في الأسبوع؟» (choices: أقل من 30 · 30–48 · أكثر من 48).
3. Add «هل كنت تعرف أين تشتكي لو واجهت مشكلة؟» (نعم / لا / غير متأكد).
4. Add «هل دفعت رسوم دورات التدريب العدلي من مالك الخاص؟ كم تقريبًا؟».
5. Add «لو ألغي تدريب مكتبك، هل تعرف كيف تنتقل دون أن تخسر مدتك؟».
6. Add «هل كان الأجر مدعومًا من تمهير أو هدف؟».
