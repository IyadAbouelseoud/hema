# «إنصاف» Blueprint v2: two-sided training integrity

**Status:** approved by M6 (BUNYAN) on 5 Dec 2026. It replaces `build-blueprint.md` (v1) wherever the two differ. v1 still holds for everything v2 doesn't mention (the Sara money logic, S1–S8, fingerprint, `/api/extract` contract).
**Why v2:** we had a one-hour meeting with a practising lawyer, a second lawyer gave the same view on integrations, the first 7 trainee survey responses came in, and we ran a six-track research pass. Sources are in `docs/research/2026-12-05-feedback-research.md`, `docs/research/2026-12-04-survey-n7.md` and `docs/research/notes/`.
**Final demo:** Mon 7 Dec 2026, 9 AM, KAU King Faisal Conference Hall. **Feature freeze Sun 6 Dec, 6 PM.**

---

## 0. What changed, and why (read this first)

| # | Input | What we learned | What changes in the product |
|---|---|---|---|
| 1 | Lawyer | Exploitation runs both ways: some trainees get paid and licensed while skipping hours. | Insaf protects the **trainee and the integrity of the licence**. It adds daily attendance and reports, supervisor sign-off, and the `HOURS_BELOW_MIN` finding. Integrity alerts go to the trainee and supervisor. They never accuse anyone and never go out automatically. |
| 2 | Lawyer + research | There are two paths to a licence. The **JTC program** is a Higher Diploma (2 years, with 1-year and 6-month variants). The **office route** is training plus 100 hours of courses (650 SAR per course on the JTC page), or the SBA's SASL certification since Sept 2025. Art. 32 and the Sept 2025 decision require **at least 30 h a week**. | `CaseFile.track`, the `course_fee` event, and `RULES.WEEKLY_HOURS_MIN = 30`. The *~10,000 SAR* total has no source, so say "مئة ساعة، 650 ريال للدورة" instead. |
| 3 | Lawyer + research | Tamheer and HRDF pay the stipend directly, so no kickback is possible. But the host enters attendance and the trainee can't dispute it. Survey R5 had 3,000 on Tamheer, then pay dropped and she left. | `CaseFile.fundedBy`, plus the HRDF route. The trainee also signs attendance (the reverse of Tamheer). `/vision`: "stipend via HRDF with trainee countersignature". |
| 4 | Lawyer | Each office has a fairness score in three zones: green stays, yellow triggers a field inspector, red means removal and referral. Trainees must be **moved to a green office** so they don't lose their training. | `scoreOffice()`, an inspection flow, a human `OfficeDecision`, `relocationOptions()` and an `HoursStatement`. **Due process is mandatory** (§5.3). |
| 5 | Lawyer + research | Mudad: the employer files wages and the employee can only accept or reject excuses. Silence for 3 days counts as acceptance, and there is no "I wasn't paid" button. | **Payday declaration «إقرار استلام الراتب»** with 4 options: received, late, partial or not received. **Silence is never "received".** A non-received answer leads to the complaint page. |
| 6 | Lawyer + research | Weak complaints should be filtered by AI, and a human desk is needed. Research: AI-polished complaints win more often (49.3% vs 39.9%), and the UK ombudsman keeps decisions human. | The AI **completes** complaints. It never rejects them: it scores completeness and asks the trainee for what is missing. **Rejection needs two humans.** Plus an admin console with a support desk and SLA timers. |
| 7 | Lawyer + research | Trainees normalise their own exploitation (survey: «انت وحظك», «مقارنة بأغلب الزميلات للأسف»; R4 saw it and didn't escalate). | A daily rights reminder: one card a day, opt-in, framed as empowerment and linked to a real action. |
| 8 | Lawyer | Attendance should use location, like Jisr. | An on-device geofence check that stores **only inside, outside or unavailable**. No coordinates, no background tracking, no selfie (PDPL: necessity, proportionality, minimisation). It is labelled as self-reported because a web app can't detect a spoofed location. |
| 9 | Lawyer | Evidence should be tamper-proof. | Each file gets a SHA-256 fingerprint (v1), and every event and decision goes into an **append-only hash-chained audit log** (`lib/crypto/chain.ts`). The chain proves the record is *unchanged*, not that it is *true*. Later: RFC 3161 timestamps and «إبرام» signing (`/vision`). |
| 10 | Lawyer | Learn from «صادق» / «موثوق» / Nafath. | **Corrections:** «صادق» (Sadq) is a **private startup** (e-signature). The government signing platform is **«إبرام» (SDAIA)**. **No Saudi platform called «موثوق» was found**; the name matches the UAE's verification service. Nafath needs an SDAIA agreement. For the demo, Nafath is a mock labelled «محاكاة». |
| 11 | 2 lawyers | Integration with government bodies is essential. | `docs/integrations.md` maps every body: data, mechanism today, mechanism later, and the agreement needed. The demo **simulates** them with visible «محاكاة» badges. |
| 12 | Lawyer | UX matters most; most government platforms are bad. | `docs/design-system.md`: a "dossier" identity, GOV.UK patterns, trauma-informed copy, anti-AI-slop rules, and DGA alignment (IBM Plex Sans Arabic). |
| 13 | Survey (n=7) | 5 of 7 had no clear plan or regular supervision. All pay was low or unclear (0, 1,500, 1,500 per task, 2,000, 3,000 via Tamheer). **0 of 7 reported a salary kickback.** | **The pitch now leads with "real training + real pay, provable"**. Kickback detection stays as one strong scenario, not the headline. Say «إشارة أولية، n=7، الاستبيان مستمر». |
| 14 | Research | Nitaqat has **no yellow band** today (bands: Platinum, High/Medium/Low Green, Red). The Al Watan story (31 Oct 2026) covers fake Saudization **in general**: 4,000 registered, 1,000 received, 3,000 returned. It doesn't mention law offices. | Don't cite Nitaqat as the model for the zones. Cite the UK food-hygiene ratings (FHRS) and Ofsted. Present the Al Watan story as the *mechanism*, not as law-office evidence. |

---

## 1. Product in one paragraph

«إنصاف» is a training-integrity platform for trainee lawyers. Every working day, the trainee checks in on site (a yes/no geofence check) and files a short end-of-day report against their training plan, which the supervisor signs off. On payday the trainee declares whether the wage arrived in full, late, partially or not at all. All of this builds a **trainee-owned, hash-chained fact file** that the matching engine reads: registered versus deposited versus returned versus retained, plan coverage, hours below or above the limits. A complaint is drafted from that file, and AI checks it for completeness (it never rejects). A human desk reviews it and, where warranted, sends an inspector. Each office has an explainable fairness score: green, yellow (inspection) or red (a human decision to remove and refer). If an office is removed, its trainees choose a green office and their logged hours go with them.

## 2. Roles and surfaces

| Role | Who | Main screens | Owner (agent) |
|---|---|---|---|
| Trainee «المتدرب» | Sara, Reem, Fahd (fictional) | `/today` (daily loop), `/case/[id]` (timeline), `/case/[id]/result`, `/case/[id]/file`, `/case/[id]/complaint`, `/case/[id]/relocate`, `/help` | M1 (+ M2 for the file) |
| Supervisor «المحامي المشرف» | fictional | `/supervisor`: report sign-off queue, weekly hours, integrity alerts | M5-console |
| Inspector «المفتش الميداني» | fictional | `/admin/inspections/[id]`: mobile field form, checklist, evidence, recommendation | M5-console |
| Platform admin «إدارة المنصة» | fictional | `/admin` overview, complaints queue, office profile and score, decisions, relocation tracker, support desk, audit chain | M5-console |
| Public | anyone | `/` landing, `/verify`, `/tests`, `/vision` | M2 |

**Demo login:** `/login` is a mock Nafath screen labelled «محاكاة نفاذ», with a **role switcher** (four buttons). There is no real auth. The role is kept in the store.

## 3. Data contract v2 (`lib/types.ts`)

The change is additive only (CONTRACT-CHANGE 2026-12-05, approved by M6). Nothing was renamed or removed. Summary:

- `EventKind` adds `attendance`, `daily_report`, `payday_confirmation` and `course_fee`.
- `SourceType` adds `attendance_log`, `supervisor_signoff`, `payday_declaration` and `course_receipt`.
- `FactEvent` gets optional `attendance`, `report` and `payday`.
- `CaseFile` gets optional `officeId`, `supervisorAlias`, `track`, `expectedPayday`, `payAgreement`, `fundedBy`, `city` and `practiceAreas`.
- `FindingCode` adds `HOURS_BELOW_MIN`, `PAY_LATE`, `PAY_PARTIAL`, `PAY_NOT_RECEIVED`, `REPORTS_UNSIGNED` and `PLAN_COVERAGE_LOW`.
- `RouteId` adds `HRSD_AMICABLE` («التسوية الودية») and `HRDF`.
- New types: `Office`, `OfficeSignals`, `OfficeScore` (`Zone`), `Complaint` (`TriageResult`, `ReviewNote`), `Inspection`, `OfficeDecision`, `RelocationOption`, `HoursStatement`, `SupportTicket`, `AuditEntry`, `RightsTip`, `Role`.

Invariants (tests enforce them where possible):
1. Only `confirmedByUser` events count (v1).
2. A payday month with no declaration is «لم يُؤكَّد». **It is never treated as received.**
3. `AttendanceRecord.geo` holds a result, never coordinates.
4. `OfficeScore.zone` is a **recommendation**. Only an `OfficeDecision` written by a human changes `Office.status`.
5. `TriageResult.recommendation` is `forward` or `ask_for_info`. There is **no reject value**. A rejection needs two `ReviewNote`s by two different admins (`propose_reject`, then `confirm_reject`).
6. Every state change in the console calls `appendEntry()` on the audit chain.

## 4. Trainee daily loop (P0, M1)

### 4.1 `/today`: the trainee home
The trainee lands here on every login. One dominant action changes with the time of day:
- **Morning:** «سجّل حضورك». The browser asks for location once; the check runs on the device against the office geofence; only `inside`, `outside` or `unavailable` is stored. The trainee can always choose «تسجيل يدوي» (`manual`), and it is labelled as such.
- **Evening:** «سجّل انصرافك وتقرير اليوم». Pick a plan item (or «خارج الخطة»), write 1–3 lines, set hours (pre-filled from check-in and check-out). Status becomes «بانتظار اعتماد المشرف».
- **Payday (day ≥ `expectedPayday`, month not declared):** a banner reads «هل وصل راتب نوفمبر؟». Four buttons: «استلمته كاملًا» · «تأخر» · «وصل جزء منه» · «لم يصل». If the answer is anything other than "received", a calm CTA reads «نجهّز لك ملفًا بالوقائع؟» and leads to `/case/[id]/complaint`. There is also a secondary link: «استلمته، لكن طُلب مني إرجاع جزء» (it creates a `return_request` draft for confirmation).
- **Progress strip:** this week's hours against the 30-hour minimum and the 48-hour maximum (two markers on one bar), plan coverage («غطّيت ٣ من ٤ بنود»), reports signed versus pending. There is a toggle for **week / month**.
- **Daily rights card «تذكير اليوم»:** `tipFor(today)` from `lib/legal/tips.ts`, with an action link and «قد تنطبق — تحتاج مراجعة قانونية» where it cites a ref. It can be dismissed, and is opt-in from settings (default on in the demo).

### 4.2 `/case/[id]` and its results (v1, extended)
- The timeline renders the new kinds with icons and labels. Attendance rows can be collapsed per week.
- The results page shows the new findings alongside v1. `HOURS_BELOW_MIN` uses the neutral wording «أسبوع دون الحد الأدنى للتدريب». It is shown to the trainee as *protecting their credited training*.

### 4.3 `/case/[id]/complaint`: complaint composer
1. Pick a category (pre-selected from the findings).
2. Tick the facts from the file. The facts linked to findings are pre-ticked.
3. Write a narrative. A live hint lists what's missing (`triageComplaint` runs on every change).
4. Choose the anonymity setting: «لا يظهر اسمي للمكتب» (default on), with one line on what the office will and won't see.
5. Review «راجع قبل الإرسال». It shows completeness and which human team will read it. **The AI never blocks submission.**
6. Submit, which creates a `Complaint` with status `screened` and `slaDueAt = now + FIRST_REVIEW_SLA_DAYS`, plus an audit entry.

### 4.4 `/case/[id]/relocate` (shown when the office's status is `removed` or `training_suspended`)
- The message: «تدريبك محفوظ. ساعاتك المعتمدة تنتقل معك.» Then the `HoursStatement`: logged versus signed hours, plan items covered, and a fingerprint.
- `relocationOptions()` returns up to 3 green offices with free seats, same city first, with the reasons shown. The trainee **chooses**. The request goes to the new office with the statement. **Nothing is auto-assigned.**

### 4.5 `/help`: support
An AI assistant answers how-to questions from a fixed FAQ, with a fallback when there is no key. **Anything about fear, retaliation, money or legal advice is handed to a human** and creates a `SupportTicket`. Its status is visible to the trainee.

## 5. Office fairness score and zones (P0, M3 logic + M5-console UI)

### 5.1 Score (`scoreOffice`)
The score runs from 0 to 100 and is a weighted sum of explained components. The weights are in `RULES.SCORE_WEIGHTS`:

| Component | Weight | From |
|---|---|---|
| Pay regularity | 30 | payday declarations (received = 1, late = 0.5, partial or not received = 0) |
| Wage retention | 25 | months with documented `RETAINED_BELOW_REGISTERED` (high) |
| Supervision and plan | 20 | supervision gap % and the share of reports signed |
| Hours | 15 | weeks above 48 hours. **Weeks below 30 count against the trainee's integrity, not the office.** |
| Substantiated complaints | 10 | complaints a human moved to inspection or decision |

Caps: an inspection rated `needs_improvement` caps the score below green, and one rated `serious` caps it below yellow.

### 5.2 Zones
- **Green (≥ 75):** stays on the roster, eligible to receive relocated trainees.
- **Yellow (50–74):** an inspection is recommended. The admin assigns an inspector.
- **Red (< 50):** shown as *recommended* only when an inspection found `serious` or a complaint was substantiated. Otherwise the engine caps it at yellow and says why. Red still needs a human `OfficeDecision`.
- **Provisional** «مؤقت»: shown when there are fewer than 2 trainees or fewer than 2 months of data, which protects the identity of complainants in small offices.
- Every zone is shown with **colour + icon + text** (never colour alone), with its component breakdown.

### 5.3 Due process (non-negotiable; modelled on FHRS, Ofsted and CFPB)
1. The office sees its draft zone and the reasons **before** anything is final. «حق الرد»: `OFFICE_REPLY_DAYS = 15`.
2. Its reply is stored in `OfficeDecision.officeReplyAr` and shown next to the decision.
3. Appeal: `APPEAL_DAYS = 21`. Publication waits until the appeal is resolved.
4. Re-rating is possible after an improvement plan.
5. Decision outcomes: `keep` · `improvement_plan` · `suspend_training` · `remove_and_refer`. Referral routes are **printed** for the authority; nothing is sent automatically.

## 6. Engine v2 (M3, implemented as baseline)

New rules are in `lib/engine/rules.ts`. M5 must verify them with the lawyer. They are marked in comments.

| Code | Rule | Severity |
|---|---|---|
| `HOURS_BELOW_MIN` | a complete week (5 attendance days) or a weekly `hours` log below 30 h | warn |
| `HOURS_OVER_LIMIT` | v1, plus attendance-derived weeks above 48 h | warn |
| `PAY_LATE` / `PAY_PARTIAL` / `PAY_NOT_RECEIVED` | from `payday_confirmation` | warn / high / high |
| `REPORTS_UNSIGNED` | daily reports still pending more than 3 days after `now` | info |
| `PLAN_COVERAGE_LOW` | at least 10 in-plan logs, but under 50% of plan items touched | warn |

Scenarios S9–S13 are in `lib/fixtures/scenarios.ts`. `/tests` shows **13/13**. Office, triage and chain tests are in `tests/v2.test.ts`. The fixture network in `lib/fixtures/network.ts` has 6 fictional offices, Sara, Reem (partial and late pay), Fahd (the integrity side) and healthy trainees.

Today the engine gives: `off-ufuq` (Sara's office) **51, yellow**. After an inspection rated `serious` it becomes **red, recommended**. The other offices are green; `off-wafa` is provisional. Relocation for Sara offers Jeddah green offices with free seats (`off-nukhba` is full, so it is excluded).

## 7. Complaints and AI triage (P0, M3 rules + M4 API + M5-console UI)
- `triageComplaint()` (rules) computes completeness, evidence counts, priority, the suggested category and what's missing.
- `POST /api/triage` (Gemini) **only** rewrites the summary and the missing-items hints in kind, plain Arabic, and adds a `toneFlag` so humans respond with care. It never scores and never rejects. With no key, it uses the rules text.
- Queue states: `screened` → `in_review` → (`second_review` for a proposed rejection) → `office_reply` → `inspection` → `decided` → `closed`. `needs_info` returns the complaint to the trainee with the kind hints.
- SLA countdowns: first review 5 days, office reply 15, appeal 21.
- **Fairness rule:** a short, emotional complaint with no evidence is **never discarded**. It goes to `needs_info` with help to add evidence.

## 8. Evidence and tamper-evidence (P0, M4)
- v1: attachment SHA-256 and the file fingerprint, plus QR and `/verify`.
- v2: `lib/crypto/chain.ts`. `appendEntry()` and `verifyChain()` cover every trainee event confirmation, sign-off, complaint transition, inspection and decision. `/admin/audit` shows the chain and a **"tamper" demo button** that edits one past entry in memory and shows the broken link.
- Wording (fixed): `CHAIN_NOTE_AR` and `FINGERPRINT_NOTE_AR`. Never claim legal authority. The Evidence Law (Arts 53–54) treats a copy as valid only to the extent it matches the original, which is exactly what the fingerprint shows. M5 must verify this before it is quoted.

## 9. Integrations (simulated in the demo; see `docs/integrations.md`)
Every simulated integration shows a small badge «محاكاة — يتطلب اتفاقية مع <الجهة>»:
- Nafath login (SDAIA)
- Mudad payday notification (the trigger for the payday banner)
- GOSI registered wage (pre-fills `registeredWage`)
- Qiwa contract (pre-fills `contractWage` and `payAgreement`)
- Najiz trainee registration date
- HRDF/Tamheer funding flag

## 10. Pages and owners (v2)

| Route | Owner | Priority |
|---|---|---|
| `/login` (mock Nafath + role switcher) | M1 | P0 |
| `/today` | M1 | P0 |
| `/case/new`, `/case/[id]`, `/case/[id]/result` | M1 | P0 |
| `/case/[id]/complaint`, `/case/[id]/relocate`, `/help` | M1 | P0 |
| `/case/[id]/file`, `/verify`, `/tests`, `/`, `/vision` | M2 | P0 |
| `components/ui/**` design system | M2 | **P0, first, by Sat 11 AM** |
| `/supervisor` | M5-console | P0 |
| `/admin`, `/admin/complaints`, `/admin/offices/[id]`, `/admin/inspections/[id]`, `/admin/tickets`, `/admin/audit` | M5-console | P0 |
| `lib/platform-store.ts` (offices, complaints, inspections, decisions, tickets, audit, role) | M5-console | P0, first |
| `lib/engine/**`, `lib/fixtures/scenarios.ts`, `lib/fixtures/network.ts` | M3 | P0 |
| `lib/ai/**`, `app/api/**`, `lib/crypto/**`, demo docs, deploy | M4 | P0 |

## 11. Demo script v2

**3 minutes:**
1. **(0:00) The hook.** «سارة مسجّلة بـ4,000 ريال. كم بقي معها؟ وكم ساعة تدرّبت فعلًا؟» Two questions, one platform.
2. **(0:15) Sara, `/today`.** The tip of the day. Check-in shows «داخل نطاق المكتب ✓ — لا نحفظ موقعك». The November payday banner, then «استلمته، لكن طُلب مني إرجاع جزء».
3. **(0:40) Timeline.** Upload `receipt-nov.png`. AI suggests 3,000 on 28 Nov, Sara confirms, then the link banner. The result: **1,000** retained, each figure with «مصدر الرقم».
4. **(1:10) Complaint.** The composer pre-fills the facts; completeness 100% → «سيقرأها فريق بشري خلال ٥ أيام».
5. **(1:25) Admin.** The queue shows Sara's complaint (forward, high) and the weak complaint (*AI did not reject: it asked for evidence*). The office profile: **الأفق 51, yellow**, with the components. Assign an inspector.
6. **(1:50) Inspector (mobile view).** Checklist, a photo of the posted training plan (hashed), outcome `serious` → red recommended. The admin decision is `remove_and_refer`, the office reply is shown, and the routes are printed.
7. **(2:15) Sara.** «تدريبك محفوظ»: her hours statement, then 3 green offices. She picks one.
8. **(2:35) The other side.** The supervisor view shows Fahd: 21 h this week, below the 30-hour minimum, with reports returned. «نحمي المتدرب ونحمي الرخصة».
9. **(2:50) Trust.** `/tests` shows 13/13; the audit chain tamper demo shows the broken link. Close.

**90 seconds:** steps 2 → 3 (pre-uploaded) → 5 → 7 → 8, then close.

**Fallback demo path** (if the console isn't stable by Sun 2 PM): the v1 path (Sara timeline → result → file → verify → tests), plus `/today` and static console screenshots on `/vision`.

## 12. Cut list (only if behind at Sun 2 PM; cut top first)
1. The `/help` AI assistant (keep the human ticket form).
2. The week/month toggle on `/today` (keep week).
3. Inspector photo attachments (keep the checklist).
4. The `/admin/tickets` macros and CSAT.
5. The "modify" flow for decisions (keep create-only).

**Never cut:** the payday declaration, triage never rejecting, due-process display, relocation choice, `/tests`, `/verify`.

## 13. Out of scope (unchanged)
- Real authentication or a database
- Sending anything to an authority
- Scraping government systems
- Real personal data
- Biometric or selfie attendance
- Continuous location tracking
- Recording people without consent

## 14. Open items for M5 (lawyer), by priority
1. Do training hours carry over when an office is removed or a trainee transfers? No article was found. **Relocation depends on this**, so until it is confirmed we say «نوصي باحتسابها».
2. The Sept 2025 decision number and wording for 30 h a week (the `MOJ-HRS` ref, `verified:false`).
3. Zone and decision wording (neutral), and who may decide (MoJ / SBA).
4. Whether the 4,000 SAR minimum and GOSI enrolment apply to trainees; this comes only from a secondary claim.
5. The PDPL basis for the geofence yes/no check.
6. Retaliation protection for complainants.
7. The texts of LL-92/93/94/98/107 and LPL-3 (still `verified:false`).
8. The weight of «مدعوم بقرينة» and of trainee-signed attendance as evidence.
9. Every `RIGHTS_TIPS` text.
