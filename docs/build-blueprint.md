# «إنصاف» Build Blueprint (Hackathon MVP)

Team Bunyan · 6 members · Final presentation **Monday 7 Dec 2026, 9:00 AM–2:00 PM, King Faisal Conference Hall, King Abdulaziz University** (per the participant guide).
This file is the single source of truth for building the prototype. A later planning thread should read it end to end before assigning work.

---

## 0. Ground rules from the judging guide

- The guide requires **hypothetical or anonymized data only**. Every document, name and number in the demo is fictional and marked «نموذج افتراضي».
- Every legal text used must be **documented and verified**. The case is presented as *facts that need legal review*, never as a verdict.
- Upload the presentation and the prototype as the guide asks, then present to the committee.
- Judging weights: Legal accuracy 25% · Solution effectiveness 20% · Innovation 15% · Applicability and prototype quality 15% · AI and technology fit 10% · Reliability and verification 10% · Presentation 5%.
- **Demo length conflict:** one page of the guide says the demo is 3 minutes and a table elsewhere says 90 seconds. Rehearse the 90-second version; keep a 3-minute version ready. Confirm with the organizers on Saturday.
- **Golden rule:** anything shown live really works. Anything not built is shown on a page labelled «رؤية مستقبلية».

---

## 1. Product scope

### 1.1 Built and shown live (MVP)
| # | Feature | Arabic label | Owner |
|---|---|---|---|
| F1 | Case setup: registered GOSI wage, contract wage, training-plan items, contract and registration dates | إعداد الملف | M1 |
| F2 | Fact timeline: add events (deposit, return request, actual return, outgoing transfer, task log, hours log), each with source type, evidence level and attachments | سجل الوقائع | M1 |
| F3 | AI assist: read a receipt or statement image and *suggest* amount, date, direction and counterparty; user must confirm | اقتراح ذكي | M4 (API) + M1 (UI) |
| F4 | Matching engine: registered vs deposited vs returned vs retained, split by evidence level; request vs actual return; supervision gap; hours; registration delay | محرك المطابقة | M3 |
| F5 | Legal mapping: each finding shows related articles as «قد تنطبق — تحتاج مراجعة قانونية» with source links | المراجع النظامية | M3 (logic) + M5 (content) |
| F6 | Shareable fact file: one printable page with timeline, figures, the source of each figure, legal references, fingerprint and QR | ملف الوقائع | M2 |
| F7 | Routing chooser: trainee picks where to take the file; the platform never sends anything automatically | جهة الإحالة | M2 + M5 |
| F8 | Fingerprint and verify page: SHA-256 of the canonical file JSON; upload the JSON to verify; a tampered copy shows a mismatch | التحقق من البصمة | M4 (lib) + M2 (page) |
| F9 | Verification panel: runs the 7 hypothetical scenarios through the engine and shows expected vs actual, pass/fail | لوحة التحقق | M3 (tests) + M2 (page) |

### 1.2 Shown as mockups on the «رؤية مستقبلية» page (not built)
Aggregated regulator dashboard (with a minimum-group-size rule, and a note that small firms can still allow re-identification), the «مكتب تدريب معتمد» badge (pending a granting body and criteria), Tamheer and HRDF wage-support link, legislative proposal, Nafath / Qiwa / Mudad / GOSI integration through an official partnership.

### 1.3 Explicitly out of scope
Real authentication, a real database, sending reports to any authority, scraping any government system, storing real personal data.

---

## 2. The demo case: «سارة» (fictional)

Sara, trainee lawyer, contract signed 1 Sep 2026, registered with the authority 12 Sep 2026 (11 days, so it exceeds the 5-day window in Art. 31 of the regulation). GOSI wage 4,000 SAR. Contract wage 4,000 SAR.
Training plan: drafting memos, attending hearings, legal research, client consultations.

| Date | Event | Amount | Source | Evidence level |
|---|---|---|---|---|
| 27 Oct | Salary deposit | 4,000 | Bank statement (CSV) | documented |
| 27 Oct | Return request from office manager | 3,000 | WhatsApp-style screenshot | message |
| 29 Oct | Cash return to office manager | 3,000 | Sara's statement only | statement |
| 27 Nov | Salary deposit | 4,000 | Bank statement | documented |
| 27 Nov | Return request | 3,000 | Screenshot | message |
| 28 Nov | Transfer to «خ. م.» (Sara labels him as the office manager) | 3,000 | Bank receipt | documented (amount and date); counterparty identity = Sara's statement |
| Oct–Nov | 20 logged tasks, 12 outside the plan (errands, document delivery, reception) | — | Task log signed by Sara | statement |
| Week of 16 Nov | 55 hours logged | — | Hours log | statement |

**Expected engine output for November:** registered 4,000 · deposited 4,000 · returned (documented) 3,000 · retained (documented) **1,000**. October: retained (documented) 4,000 · retained per Sara's statement 1,000. Supervision gap 60%. Hours flag (55 > 48). Registration delay flag (11 > 5 days).
This answers the judges' likely question: *"How do you know the account belongs to the office, and why the money moved?"* The screen shows that the amount and date come from the receipt, the request comes from the message, and the counterparty's identity comes from Sara's own statement.

---

## 3. Architecture

```
Browser (Next.js app, Arabic RTL)
 ├─ UI routes (React, Tailwind, shadcn/ui)
 ├─ Case store (Zustand + localStorage, seeded from fixtures)
 ├─ lib/engine      → pure TypeScript: analyzeCase(case) → Analysis
 ├─ lib/legal       → legal reference table + mapping from finding → refs
 ├─ lib/routing     → finding type → suggested authorities
 ├─ lib/crypto      → canonicalize(json) + SHA-256 (Web Crypto) + QR
 └─ fetch /api/extract (only server call)
Server (Next.js route handler on Vercel)
 └─ /api/extract → Anthropic SDK, claude-opus-5-5, structured output (Zod) → suggestion JSON
     fallback: canned suggestions for fixture images when no API key
```

- No database. Everything lives in the browser. The demo resets via a «إعادة تعيين البيانات التجريبية» button.
- Deploy on Vercel (one URL for judges) and keep a local `npm run dev` fallback plus a recorded video.

### 3.1 Stack
Next.js (App Router, TypeScript), Tailwind CSS with `dir="rtl"`, shadcn/ui, Zustand (persist), Zod, Vitest, `qrcode.react`, `papaparse` (CSV bank statement), `@anthropic-ai/sdk`, font IBM Plex Sans Arabic (Google Fonts). Dates with `date-fns`.

### 3.2 Repo layout
```
app/
  page.tsx                  landing + "ابدأ ملف سارة التجريبي"
  login/page.tsx            mock Nafath button (labelled محاكاة)
  case/new/page.tsx         F1
  case/[id]/page.tsx        F2 timeline + add-event drawer + F3
  case/[id]/result/page.tsx F4/F5 results
  case/[id]/file/page.tsx   F6/F7 printable file
  verify/page.tsx           F8
  tests/page.tsx            F9
  vision/page.tsx           future mockups
  api/extract/route.ts      F3 server
lib/
  types.ts                  ← frozen contract (section 4)
  engine/analyze.ts, engine/rules.ts, engine/money.ts
  legal/refs.ts, legal/map.ts
  routing.ts
  crypto/canonical.ts, crypto/hash.ts
  fixtures/sara.ts, fixtures/scenarios.ts, fixtures/firms.ts
  store.ts
tests/engine.test.ts        Vitest, same scenarios as /tests page
public/demo-docs/           fictional bank statement CSV, receipt PNG, message PNG
```

---

## 4. Data contract (`lib/types.ts`, freeze by Friday 8 PM)

```ts
export type EvidenceLevel = "documented" | "message" | "statement";
export type SourceType = "bank_statement" | "bank_receipt" | "message_screenshot" | "contract" | "gosi_certificate" | "trainee_statement" | "task_log";

export interface Attachment { id: string; name: string; mime: string; sha256: string; dataUrl?: string; }

export interface Source { type: SourceType; evidence: EvidenceLevel; attachmentIds: string[]; note?: string; }

export type EventKind =
  | "salary_deposit"        // employer → trainee
  | "return_request"        // asked to give money back (no money moved)
  | "return_executed"       // money actually given back (transfer or cash)
  | "outgoing_transfer"     // trainee → someone, purpose unknown
  | "task"                  // a task performed
  | "hours";                // hours worked in a week

export interface FactEvent {
  id: string; kind: EventKind; date: string;          // ISO yyyy-mm-dd
  month?: string;                                     // "2026-11" salary month it relates to
  amount?: number;                                    // SAR
  method?: "transfer" | "cash";
  counterparty?: { label: string; identitySource: EvidenceLevel };
  linkedRequestId?: string;                           // return_executed → return_request
  task?: { title: string; inPlan: boolean; planItem?: string };
  hours?: number;                                     // for kind "hours"
  source: Source;
  aiSuggested?: boolean; confirmedByUser: boolean;
}

export interface CaseFile {
  id: string; traineeAlias: string;                   // e.g. "سارة (افتراضي)"
  registeredWage: number;                             // GOSI
  contractWage: number;
  contractDate: string; registrationDate?: string;
  trainingPlan: string[];
  events: FactEvent[]; attachments: Attachment[];
  createdAt: string;
}

export type FindingCode =
  | "RETAINED_BELOW_REGISTERED" | "RETURN_OVER_HALF" | "RETURN_WITHOUT_CONSENT_DOC"
  | "REQUEST_NOT_EXECUTED" | "UNKNOWN_TRANSFER" | "STATEMENT_ONLY_RETURN"
  | "SUPERVISION_GAP" | "HOURS_OVER_LIMIT" | "REGISTRATION_DELAY" | "NO_ISSUE";

export interface Figure { label: string; value: number; sources: { eventId: string; evidence: EvidenceLevel }[]; }

export interface MonthLedger {
  month: string; registered: number; deposited: number;
  returnedDocumented: number; returnedStatementOnly: number; requestedNotExecuted: number;
  retainedDocumented: number; retainedPerStatement: number; figures: Figure[];
}

export interface Finding { code: FindingCode; severity: "info" | "warn" | "high"; month?: string; message: string; eventIds: string[]; legalRefIds: string[]; routeIds: string[]; }

export interface Analysis { months: MonthLedger[]; supervisionGapPct: number | null; findings: Finding[]; generatedAt: string; engineVersion: string; }
```

---

## 5. Engine spec (`lib/engine`, owner M3)

Pure functions, no UI imports, 100% covered by the scenarios in section 8.

**Per salary month:**
- `registered` = `registeredWage`
- `deposited` = sum of `salary_deposit` amounts for that month
- `returnedDocumented` = sum of `return_executed` with `source.evidence === "documented"`
- `returnedStatementOnly` = sum of `return_executed` with evidence `"statement"` (or `"message"`, since a message proves a request, not a payment)
- `requestedNotExecuted` = `return_request` amounts with no linked `return_executed`
- `retainedDocumented` = `deposited − returnedDocumented`
- `retainedPerStatement` = `deposited − returnedDocumented − returnedStatementOnly`
- A `return_request` alone **never** reduces any retained figure.
- **Link suggestion:** an `outgoing_transfer` dated 0–7 days after a `salary_deposit`, whose amount is within ±10% of an open `return_request` (or ≥ 40% of the deposit), is offered to the trainee as a candidate: «هل هذا التحويل تنفيذ لطلب الإرجاع بتاريخ …؟». Only the trainee's confirmation sets `linkedRequestId` and converts it to `return_executed`. Return requests themselves are entered by the trainee (optionally pre-filled by the AI reading a message screenshot, `mentionsReturnRequest`).
- `outgoing_transfer` with no link is **never** counted as a return. It raises `UNKNOWN_TRANSFER` («تحويل يحتاج توضيح»).

**Rules (thresholds are defaults; M5 confirms with the lawyer on Sunday):**
| Code | Condition | Severity | Legal refs | Route |
|---|---|---|---|---|
| RETAINED_BELOW_REGISTERED | `retainedDocumented < registered` (or the per-statement figure, shown with its lower evidence label) | high / warn | REG-29, LL-92, LL-94 | HRSD, LABOR_CLAIM |
| RETURN_OVER_HALF | returned ÷ deposited > 0.5 | high | LL-93 | HRSD, LABOR_CLAIM |
| RETURN_WITHOUT_CONSENT_DOC | any executed return and no consent document attached | warn | LL-92 | HRSD |
| REQUEST_NOT_EXECUTED | request with no execution | info | — | none (kept on record) |
| STATEMENT_ONLY_RETURN | executed return backed only by a statement | info | — | advise adding evidence |
| UNKNOWN_TRANSFER | outgoing transfer, no purpose link | info | — | ask the trainee to clarify |
| SUPERVISION_GAP | tasks outside plan ÷ all tasks ≥ 40% (minimum 5 tasks) | warn | REG-34, REG-32 | MOJ_SBA |
| HOURS_OVER_LIMIT | any week > 48 h | warn | LL-98, LL-107 | HRSD |
| REGISTRATION_DELAY | `registrationDate − contractDate` > 5 days | info | REG-31 | MOJ_SBA |
| NO_ISSUE | none of the above | info | — | — |

Every `Figure` keeps the `eventId`s and evidence levels behind it so the UI can show «مصدر الرقم» next to every number.

---

## 6. Legal references (`lib/legal/refs.ts`, content owner M5)

Each entry: `{ id, law, article, quoteAr, url, verified: boolean }`. The UI shows the short quote and a link, plus «قد تنطبق — تحتاج مراجعة قانونية».

| id | Law / article | Gist | Source | Status |
|---|---|---|---|---|
| LPL-3 | نظام المحاماة م3(ج) | Two years' experience for a licence (one year with a master's; PhD exempt; approved training years count) | [nezams.com](https://nezams.com/?p=4920) (secondary) | Find the official text on laws.boe.gov.sa |
| REG-29 | اللائحة التنفيذية م29 | «ينظم العلاقة بين المحامي والمتدرب عقد العمل وفق أحكام نظام العمل» | [أم القرى](https://www.uqn.gov.sa/details?p=26765) | Verified |
| REG-31 | اللائحة م31 | Lawyer submits the registration request within 5 days of contracting; 30 days to complete documents | same | Verified |
| REG-32 | اللائحة م32 | Trainee carries out the approved training plan and minimum hours | same | Verified (wording to quote) |
| REG-34 | اللائحة م34 | Lawyer supervises and qualifies the trainee: knowledge transfer and a practical and theoretical training plan | same | Verified |
| LL-92 | نظام العمل م92 | No deduction for private claims without the worker's written consent | [HRSD](https://www.hrsd.gov.sa/knowledge-centre/articles/311) | Re-check text |
| LL-93 | نظام العمل م93 | Total deductions capped at half the wage | HRSD | Re-check text |
| LL-94 | نظام العمل م94 | Court may order repayment plus a fine of up to double | HRSD | Re-check text |
| LL-98 / LL-107 | نظام العمل م98 / م107 | 8 h/day, 48 h/week; overtime +50% | HRSD | Re-check text |
| PDPL | نظام حماية البيانات الشخصية | Consent, minimization, local hosting (for our own compliance page) | SDAIA | Re-check |

**Corrections already applied from the review:** the two-year condition is Art. **3** of the Law (not Art. 2). The 5-day rule is Art. **31** of the regulation and concerns *submitting the registration request*. The fingerprint proves the copy matches the saved fingerprint; it does not by itself make a document legally authoritative. «72,000 ريال» is an arithmetic scenario (3,000 × 24 months). The Nitaqat threshold change is a fact; a resulting rise in kickbacks is a hypothesis. Call our survey «استطلاع استكشافي لفريق بنيان». I could not find a published Bar Association survey on training challenges; its 2022–2026 strategy draft lists "no mandatory training system" as a challenge ([Al Watan, 7 Mar 2022](https://www.alwatan.com.sa/article/1102070)).

---

## 7. Routing (`lib/routing.ts`)

| routeId | Authority | When suggested |
|---|---|---|
| HRSD | وزارة الموارد البشرية (بلاغ مخالفة أجور / توطين) | wage, deduction, hours findings |
| LABOR_CLAIM | مطالبة عمالية (م94 نظام العمل) | money returned |
| MOJ_SBA | وزارة العدل / هيئة المحامين | training-plan, supervision, registration findings |
| PP_NAZAHA | النيابة العامة / نزاهة | only if the trainee marks forgery or fraud |

The UI lists the suggestions; the trainee ticks where they intend to go. The file prints the chosen destination. **No automatic sending.** Show a fixed note: «المنصة لا تمنح الحماية النظامية للمبلّغ؛ نظام حماية المبلغين يغطي الجرائم الجسيمة».

---

## 8. Verification scenarios (owner M3; same fixtures power Vitest and `/tests`)

| # | Scenario | Key input | Expected |
|---|---|---|---|
| S1 | Clean month | deposit 4,000, nothing else | retained 4,000 · NO_ISSUE |
| S2 | Request not executed | deposit 4,000 + request 3,000 | retainedDocumented 4,000 · REQUEST_NOT_EXECUTED |
| S3 | Partial return by transfer | deposit 4,000 + documented return 2,500 | retainedDocumented 1,500 · RETAINED_BELOW_REGISTERED · RETURN_OVER_HALF (62.5%) |
| S4 | Cash return, statement only | deposit 4,000 + statement return 3,000 | retainedDocumented 4,000 · retainedPerStatement 1,000 · STATEMENT_ONLY_RETURN |
| S5 | Unknown-reason transfer | deposit 4,000 + outgoing 3,000, no link | retained 4,000 · UNKNOWN_TRANSFER |
| S6 | Full return | deposit 4,000 + documented return 4,000 | retained 0 · RETURN_OVER_HALF (100%) |
| S7 | Sara (full case) | section 2 | figures in section 2 + SUPERVISION_GAP 60% + HOURS_OVER_LIMIT + REGISTRATION_DELAY |

`/tests` shows a table: scenario · expected · actual · ✓/✗, and «7/7 ناجحة». M5 also runs a **timing test**: one teammate builds Sara's file by hand (Word plus screenshots), another uses the app. Record minutes and completeness (fields with a source) for both, for one slide.

---

## 9. Fingerprint spec (`lib/crypto`, owner M4)

1. `canonicalize(caseFile + analysis)`: JSON with sorted keys, no whitespace, attachments replaced by their `sha256`.
2. `sha256(canonical)` with `crypto.subtle.digest`, hex string.
3. Each attachment is hashed at upload time (`sha256` field).
4. The file page shows the fingerprint, a «تنزيل نسخة البيانات (JSON)» button and a QR pointing to `/verify?h=<hash>`.
5. `/verify`: upload the JSON → recompute → «مطابق ✓» or «غير مطابق ✗ — تم تعديل الملف بعد إنشائه».
6. Live tamper demo: open the JSON, change 3000 to 2000, upload → mismatch.
7. Wording on screen: «البصمة تتحقق من مطابقة النسخة للبصمة المحفوظة».

---

## 10. AI assist spec (`/api/extract`, owner M4)

- Input: an image (PNG/JPG) of a receipt, statement or message, base64.
- Model `claude-opus-5-5` through `@anthropic-ai/sdk`, `client.messages.parse` with `output_config: { format: zodOutputFormat(Schema), effort: "low" }`. Opus 5.5 thinking is always on (don't send `thinking: disabled`). Check `stop_reason === "refusal"` before reading output, and enable the server-side fallback (`fallbacks: "default"` with the `server-side-fallback-2026-07-01` beta) if time allows.
- Schema: `{ docType: "bank_statement"|"bank_receipt"|"message"|"other", amount: number|null, currency: string|null, date: string|null, direction: "in"|"out"|"unknown", counterpartyLabel: string|null, mentionsReturnRequest: boolean, confidence: "low"|"medium"|"high" }`.
- UI: the suggestion fills the event form in yellow with «اقتراح — راجِع وأكّد». Nothing is saved until the user presses «تأكيد». The event stores `aiSuggested: true, confirmedByUser: true`.
- Fallback: with no `ANTHROPIC_API_KEY`, return canned suggestions keyed by the three demo filenames, so the demo works offline.
- Only fictional demo documents are ever sent.
- **Provider option (team decision, 4 Dec):** a free Google Gemini key (Google AI Studio) may replace the Anthropic call. Keep the same Schema and the same `/api/extract` contract so the UI doesn't change; use Gemini's JSON response mode with the schema, read the key from `GEMINI_API_KEY` in Vercel env vars, and keep the offline fallback. Free-tier inputs may be used by Google to improve its products, so send fictional documents only.

---

## 11. Team split (same 6 roles as before)

| Member | Role | Owns | Done when |
|---|---|---|---|
| M1 | Frontend A: trainee journey | F1 case setup, F2 timeline and add-event drawer (source, evidence level, attachments), F3 suggestion UI, result page layout | Sara's case can be entered from scratch in under 3 minutes |
| M2 | Frontend B: outputs and shell | RTL design system and landing, F6 printable file, F7 routing chooser, F8 verify page, F9 tests page, «رؤية مستقبلية» page | The file prints cleanly in Arabic on A4; verify detects tampering |
| M3 | Engine | `lib/engine`, rules, legal mapping logic, routing logic, Vitest suite S1–S7 | `npm test` green; `analyzeCase(sara)` matches section 2 |
| M4 | Data, fingerprint, AI | fixtures (Sara, S1–S7), fictional demo documents (CSV, receipt, screenshot, all marked افتراضي), `lib/crypto`, QR, `/api/extract` with fallback, Vercel deploy | Deployed URL works with and without the API key |
| M5 | Legal and research | `refs.ts` content with exact quotes and links, all on-screen legal wording and disclaimers, routing correctness, lawyer review of Sara's case, 5 trainee testimonies, exploratory survey, timing test, compliance note | Every article on screen has a verified quote and link; lawyer sign-off received |
| M6 (BUNYAN) | Product owner and pitch | merges, daily integration, demo script, slides, judge Q&A, backup video, uploads to the organizers | 90 s and 3 min demos rehearsed 3× each |

**Interfaces between members:** M1/M2 consume `types.ts` and `analyzeCase()`; until M3 delivers, they use `fixtures/sara.analysis.json` (M3 writes it by hand on Friday night). M4's fixtures are imported by M3's tests and by the store seed.

---

## 12. Timeline

| When | Milestone |
|---|---|
| **Fri 4 Dec, by 8 PM** | Repo and Vercel project created (M4). `types.ts` frozen (M3 + M1). Fixture v0 for Sara (M4). Hand-written `sara.analysis.json` (M3). Screen wireframes (M1, M2). Testimony outreach started (M5). |
| **Sat 5 Dec, 2 PM** | Engine plus S1–S7 green (M3). Crypto lib and `/api/extract` working (M4). F1/F2 forms working on the store (M1). |
| **Sat 5 Dec, 9 PM** | Full journey wired: setup → events → result → file → verify → tests. First run-through. Slides v1 (M6). Legal quotes v1 (M5). |
| **Sun 6 Dec, 2 PM** | Lawyer feedback applied (thresholds, wording, routing). Support letter, testimonies and survey numbers on the slides. |
| **Sun 6 Dec, 6 PM** | **Feature freeze.** Only bug fixes after this. Record the backup demo video. Three timed rehearsals. Upload presentation and prototype link as the guide requires. |
| **Mon 7 Dec** | Arrive early in Jeddah (KAU, King Faisal Conference Hall). Test the URL on venue Wi-Fi; keep a phone hotspot and the video ready. |

---

## 13. Demo script (90 seconds)

1. (10 s) «سارة مسجّلة في التأمينات بـ4,000. كم بقي معها فعلاً؟»
2. (25 s) Open Sara's timeline. Upload the receipt image → AI suggests 3,000 on 28 Nov → confirm.
3. (20 s) Result: November retained 1,000 (documented). October retained 4,000 documented vs 1,000 per her statement. Point to «مصدر الرقم» on each figure, and show that the request alone did not reduce anything.
4. (15 s) Findings with legal references (REG-29, LL-92/93/94, REG-34) marked «تحتاج مراجعة قانونية». Supervision gap 60%.
5. (10 s) Open the fact file, choose the destination, show the fingerprint. Change one number in the JSON → verify shows a mismatch.
6. (10 s) `/tests`: 7/7 scenarios pass.

---

## 14. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Venue internet fails | Offline fallback in `/api/extract`, local `npm run dev`, recorded video |
| Arabic print layout breaks | M2 tests printing on Saturday night in Chrome; ship a ready PDF of Sara's file as a backup |
| A judge challenges a legal claim | M5's verified-quote table, and «تحتاج مراجعة قانونية» wording everywhere |
| Scope creep | Anything not in 1.1 goes to «رؤية مستقبلية» after Saturday 2 PM |
| Privacy question | Fictional data only; compliance note (local hosting, consent, minimization, no automatic sharing) |

## 15. Open items awaiting the lawyer
Thresholds (supervision gap %, hours), whether a message counts toward an executed return, exact routing wording per authority, whether Art. 61 (unpaid work) should appear, and phrasing of the case as "facts for review".
