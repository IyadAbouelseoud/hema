# Regulator / admin side of «إنصاف»: risk zones, inspections, AI triage, relocation, support desk (research notes, Dec 2026)

Scope: design patterns and pitfalls for (1) office fairness score with green/yellow/red zones, (2) yellow -> field-inspector review, (3) red -> roster removal + referral, (4) relocating trainees, (5) AI complaint filtering + human double review, (6) support tickets + AI assistant with human escalation, plus ghost-trainee detection.
Research budget was about 20 tool calls, so several Saudi-specific items could not be checked against primary sources. They are marked **[UNVERIFIED]** or listed under Gaps.

## Q1. Traffic-light / risk-based compliance scoring: how real schemes compute scores, appeal rights, transparency, anti-gaming

### Takeaway
Real schemes do not run on complaint counts. They score on an objective, published metric (Nitaqat: Saudisation ratio against a published threshold) or on an inspector's judgement against a published framework (FHRS, Ofsted). Every mature scheme gives the regulated party (a) a review before publication, (b) an appeal window, (c) a published right to reply, and (d) a way to ask for re-rating after improving. Note for Insaf: the current Nitaqat ("Developed Nitaqat") **has no Yellow band**. Its bands are Platinum, High, Medium and Low Green, then Red. "Yellow" belongs to the original 2011 version, so the team should not cite Nitaqat as a precedent for a yellow zone.

### Cited Findings
- **Nitaqat, 2026:** MHRSD issued the "Developed Nitaqat Programme Procedural Guide 2026" (May 2026), under Ministerial Decision No. 182495. Bands: Platinum, High Green, Medium Green, Low Green, Red. **No Yellow band.** — [Clyde & Co, Jun 2026](https://www.clydeco.com/es/insights/2026/06/developed-nitaqat-programme-key-update)
- **Nitaqat, assessment level:** Saudisation is now assessed per **entity**, across all branches doing the same economic activity, not per establishment. Thresholds come from a logarithmic formula **Y = M × log(X) + C**, so targets rise smoothly with headcount instead of jumping at size brackets. Thresholds vary by sector and are fixed for 2026–2028. — [Clyde & Co](https://www.clydeco.com/es/insights/2026/06/developed-nitaqat-programme-key-update)
- **Nitaqat, sanctions are graduated:** Low Green carries restrictions on new visas and profession changes. Red is fully restrictive. — [Clyde & Co](https://www.clydeco.com/es/insights/2026/06/developed-nitaqat-programme-key-update)
- **Nitaqat, primary documents (not fetched):** [HRSD Nitaqat Mutawar Program PDF](https://www.hrsd.gov.sa/sites/default/files/2023-04/Nitaqat%20Mutawar%20Program.pdf). The 12-month weighted-average calculation that secondary sources mention is **[UNVERIFIED]**.
- **Nitaqat, "phantom" compliance (gaming):** HRSD/GOSI planned an AI system that analyses GOSI registrations against set criteria to flag fictitious ones. Citizen complaints of "registered without a real work relationship" also trigger a GOSI review. Penalty per violation is the higher of twice the contributions due or SR10,000. The registration periods are voided and the firm is barred from recruiting. Article date is unclear (shows © 2020). — [Zawya](https://www.zawya.com/en/legal/hr-ministry-to-use-ai-to-detect-fake-saudization-ui3ydnl2)
- **UK Food Hygiene Rating Scheme (FHRS), safeguards:**
  - **Appeal:** if lodged within 21 days, the rating is **not published** and shows "awaiting publication" until the appeal is decided. The council should decide within 21 days.
  - **Right to reply:** a written response can be published **alongside the rating** at any time.
  - **Re-rating:** a re-inspection can be requested after improvements, with evidence. The rating can go up, down or stay the same. Most councils charge a fee.
  - [GOV.UK – appeal, explain or improve your rating](https://www.gov.uk/food-hygiene-ratings/appeal-explain-or-improve-your-rating)
  - FSA safeguards guidance: [food.gov.uk PDF](https://www.food.gov.uk/sites/default/files/media/document/food-hygiene-rating-scheme-business-safeguards-explained.pdf). The Northern Ireland FHRS appeal/re-rating has a statutory basis: [Food Hygiene Rating Act (NI) 2016](https://www.legislation.gov.uk/nia/2016/3/crossheading/appeal-rerating-etc/data.html).
- **Ofsted, due process before publication:** providers get a **5 working day factual-accuracy check** on the draft report. Formal complaints are due within 5 working days of the final report and are answered **before** publication. — [GOV.UK press release, 16 Jul 2020](https://www.gov.uk/government/news/changes-to-ofsteds-post-inspection-processes-and-complaints-handling)
- **Ofsted, move away from single-word labels:** from 10 Nov 2025, schools get **report cards** on a 5-point scale per evaluation area: Urgent improvement / Needs attention / Expected standard / Strong standard / Exceptional. Each grade comes with a narrative of strengths and areas to improve. Nearly 7 in 10 surveyed parents preferred the new format. — [GOV.UK, 9 Sep 2025](https://www.gov.uk/government/news/ofsted-confirms-changes-to-education-inspection-and-unveils-new-look-report-cards); [EIF Nov 2025](https://www.gov.uk/government/publications/education-inspection-framework/education-inspection-framework-for-use-from-november-2025)
- **OECD, general principles:** the [OECD Regulatory Enforcement and Inspections Toolkit (2018)](https://www.oecd.org/en/publications/oecd-regulatory-enforcement-and-inspections-toolkit_9789264303959-en) builds on the 2014 OECD Best Practice Principles. It offers a 12-criteria checklist for assessing inspection systems. I could not retrieve the full criteria text. From general knowledge **[UNVERIFIED wording]**, they include evidence-based enforcement, risk-based selectivity and proportionality, responsive regulation, a long-term vision, coordination, transparent governance, information integration, a clear and fair process, compliance promotion, and inspector professionalism.

### Inferences
- **Score the office on verified, normalised facts, not raw complaint volume:** for example, the rate of confirmed findings per trainee-year, weighted by evidence level. Copy Nitaqat's smooth formula idea so that small and large offices are treated fairly, with no cliff edges at size brackets.
- **Use four or five graded bands with a narrative (Ofsted-style),** not a bare colour. Consider "Green / Watch (Yellow) / Red", with a published definition for each, and graduated consequences like Nitaqat: Yellow = inspection + improvement plan; Red = suspension from the roster.
- **Copy FHRS mechanics directly:**
  - a draft/preliminary zone visible only to the office;
  - an X-day factual-accuracy check (حق الرد);
  - an appeal window, with the score held unpublished while the appeal is pending;
  - the office's published reply shown alongside the score;
  - re-rating on request after improvement, with evidence.
- **Expect gaming in both directions.** Offices may coach trainees or pressure them to withdraw complaints. Offices may also create fake training placements. Insaf needs anti-gaming signals for both (see Q7).

### Gaps
- HRSD «ملتزم» self-assessment programme: not researched this session. Reportedly a voluntary labour-law self-assessment that earns a compliance certificate/discount on penalties **[UNVERIFIED]**.
- Balady (MoMRAH) inspection scoring and Singapore MOM risk-based enforcement: not researched. No sourced detail.
- Exact Nitaqat averaging window and appeal path: not confirmed.

## Q2. Fairness and due process for the regulated office and the complainant (right to reply, evidence thresholds, minimum sample, k-anonymity, retaliation)

### Takeaway
The precedents agree on a pattern: **notify -> office responds within a fixed window -> regulator decides -> complainant can comment on the response.** CFPB gives companies 15 days (60 for a final response). Ofsted and FHRS give pre-publication review windows of 5 and 21 days. I found no regulator source on k-anonymity or minimum sample sizes for complaint-based scores. That rule would be Insaf's own design choice, and should be labelled as such.

### Cited Findings
- **CFPB company process:**
  - CFPB checks a complaint is complete, then sends it to the company via a secure portal.
  - The company must respond within **15 calendar days**. If that response is not final, it has up to **60 days** for a final one.
  - Response categories include "cannot respond".
  - The consumer is invited to review the response, and that feedback is shared with the company.
  - Complaints are published once the company responds, or after 15 days, whichever comes first. Complaints failing the publication criteria are removed.
  - [CFPB – Company process](https://consumerfinance.gov/compliance/consumer-complaint-program/company-process)
- **CFPB shares complaints with other agencies:** complaints go to state and federal agencies for supervision and enforcement. This is the precedent for "referral". — [CFPB](https://consumerfinance.gov/compliance/consumer-complaint-program/company-process); [CFPB blog on state sharing](https://www.consumerfinance.gov/about-us/blog/starting-today-sharing-consumer-complaint-data-with-state-agencies)
- **CFPB caveat:** most CFPB operations had been halted as of March 2025, so it is a design precedent, not a model of current operations. — [Yale Insights](https://insights.som.yale.edu/insights/when-ai-is-the-editor-consumer-complaints-are-more-likely-to-succeed)
- **FHRS and Ofsted:** pre-publication review windows (21 days and 5 working days) and published right of reply. — see Q1 sources.

### Inferences
- **Minimum sample before showing a zone:** do not compute a public zone until there are at least N independent complainants and/or a verified inspection. Below that, show "insufficient data" (بيانات غير كافية). This is a design proposal, not sourced.
- **k-anonymity:** for offices with very few trainees, any complaint reveals the complainant. Suppress complaint-derived metrics publicly below k (for example k = 3–5) and rely on inspection instead. Design proposal, not sourced.
- **Retaliation protection:** delay notifying the office for complaints from a sole trainee. Watch for retaliation signals after a complaint (termination, withheld certificate). Treat retaliation as an aggravating finding.
- **Evidence levels:** zone movement should require evidence above "self-reported only". This maps onto Insaf's existing evidence levels, including `circumstantial` «مدعوم بقرينة». It should also require the office's response or a lapsed response window.

### Gaps
- No source found on a Saudi legal basis for whistleblower or retaliation protection specific to trainee lawyers (Saudi Bar Association / MoJ rules). Needs a legal reviewer (M5).
- No regulator publication found that sets numeric minimum-complaint thresholds.

## Q3. AI complaint triage: real deployments, risks, best practice

### Takeaway
Regulators adopting AI keep the decision human. FOS says plainly "our decisions will remain human". The new problem is AI-*written* complaints: they are longer, they contain hallucinated laws, and evidence shows they are **more likely to win relief for identical content**. So an Insaf triage model must score completeness and evidence, not polish. It must never auto-reject, and it should help vulnerable users write clearly.

### Cited Findings
- **UK FOS (27 Mar 2026):**
  - FOS is "adopting AI responsibly" under published AI principles: accountability, fairness, human oversight. It has appointed AI leads and issued guidance for staff and consumers.
  - "Crucially, our decisions will remain human."
  - In a small sample, up to **one third** of responses to initial assessments appeared AI-generated or AI-assisted.
  - Some submissions exceeded 200 pages in reply to a 6-page provisional decision. AI hallucinations include "fabricated laws, misquoted regulations or invented past decisions."
  - [FOS – Embracing AI's transformational impact](https://www.financial-ombudsman.org.uk/data-insight/our-insight/embracing-ais-transformational-impact-consumer-complaints)
- **FOS follow-up:** coverage says FOS is turning to phone calls to cut through AI-written complaints. — [Insurance Business UK](https://www.insurancebusinessmag.com/uk/news/cyber/ombudsman-turns-to-phone-calls-as-ai-complaints-pile-up-595010.aspx); [Resultsense, 27 Oct 2026](https://www.resultsense.com/news/2026-10-27-financial-ombudsman-phones-ai-complaints/) (secondary; not fetched)
- **FOS on motor finance:** FOS reportedly uses AI to help process about 60,000 motor-finance complaints. — [Car Dealer Magazine](https://cardealermagazine.co.uk/financial-ombudsman-service-using-ai-to-help-wade-through-60000-motor-finance-complaints/312423) (secondary; not fetched)
- **Yale / arXiv study of over 1M CFPB complaints (2015–2024):**
  - AI-assisted complaints rose to **9.8%** by March 2024.
  - They received relief **49.3%** of the time versus **39.9%** for human-written ones.
  - In experiments, the same content edited by ChatGPT was more likely to get relief.
  - AI-assisted complaints came disproportionately from ZIP codes with more limited-English-proficiency residents.
  - The author proposes building AI tools into complaint forms, or training staff to separate content from presentation.
  - [Yale Insights](https://insights.som.yale.edu/insights/when-ai-is-the-editor-consumer-complaints-are-more-likely-to-succeed); [arXiv 2311.16466](https://arxiv.org/abs/2311.16466)

### Inferences
- **Design rule: AI never rejects.** AI outputs (a) a category, (b) a completeness checklist (dates, office, amounts, evidence attached), and (c) an evidence-level suggestion. It asks the complainant for the missing items. Any "close as incomplete" requires a human, and a **second human** before final rejection (double review).
- **Presentation bias:** because polish raises success rates, Insaf should help *every* complainant structure their story (in Arabic, any dialect). Reviewers should see a normalised structured summary next to the original text.
- **Hallucination guard:** do not let the assistant cite laws freely. Insaf already restricts legal references to the curated `lib/legal/refs.ts` with «قد تنطبق — تحتاج مراجعة قانونية». Keep that restriction for the admin side.
- **Audit log:** record model version, prompt, output, and human override for each triage decision. Measure how often humans disagree with the AI per category.

### Gaps
- Saudi complaint platforms (HRSD/Musaned complaints, «بلاغ», «كلنا أمن»), any AI triage they use, and their published SLAs: not researched. No sourced detail.
- Arabic-dialect performance of LLM classifiers on complaints: no source gathered.
- CFPB's internal routing automation: its company-process page describes only "screens and routes", with no detail.

## Q4. Relocating affected trainees when a training provider closes or is removed

### Takeaway
Medical residency (ACGME) and higher education (accreditor "teach-out") rules give the template:
1. Written notice to trainees.
2. Let them finish where possible; otherwise the institution must *actively assist* transfer to another accredited program.
3. A named receiving institution with similar content and schedule, reachable without relocating far.
4. A list of each student's completed requirements and the credits accepted.
5. Records retention.
6. A communications plan.

### Cited Findings
- **ACGME-based policy (University of Minnesota GME):**
  - On program reduction or closure, the Program Director and DIO notify the GMEC and affected residents **in writing**.
  - Residents must be allowed to complete training at the institution. If they cannot, the institution must **assist them to enroll in another ACGME-accredited program**.
  - Institution closure follows the same notify-and-support pattern.
  - [UMN GME policy](https://gmepolicy.umn.edu/training-program-reductionclosure-or-sponsoring-institution-closure-policy)
  - Similar policies: [Northwestern McGaw 12/2024](https://mcgaw.northwestern.edu/docs/policy-on-program-closure-or-reduction-in-complement-12-2024.pdf), [UCLA 2/2025](https://medschool.ucla.edu/sites/default/files/media/documents/program_reduction_%26_closure_2.2025_final.pdf)
- **HLC teach-out, provisional plan must include:**
  - equitable treatment so students can finish within a reasonable time;
  - a list of enrolled students;
  - at least one other institution with reasonably similar content, delivery and scheduling;
  - a record-retention plan;
  - academic advising;
  - a communications plan.
  - [HLC teach-out policy](https://www.hlcommission.org/accreditation/policies/teach-out-arrangements/)
- **HLC teach-out agreement must include:** each student's completed requirements and "the number and type of credits the receiving institution will accept"; tuition and fees, including any additional charges; and a time period. Receiving institutions must show students can access programs **without moving or travelling substantial distances**. — [HLC](https://www.hlcommission.org/accreditation/policies/teach-out-arrangements/)
- **US Dept of Education:** reminders to institutions admitting students affected by a closure. — [FSA Partners 2016 (historical)](https://fsapartners.ed.gov/knowledge-center/library/electronic-announcements/2016-12-07/general-subject-important-reminders-institutions-admitting-transfer-students-who-have-been-affected-school-closure); [studentaid.gov closed school webinar](https://studentaid.gov/sites/default/files/closed-school-general-info-webinar.pdf)

### Inferences
- **Insaf "relocation" flow:**
  1. Freeze the red office's roster.
  2. Generate a per-trainee **hours/credit statement** (hours already accrued, verified by the Insaf event log).
  3. Match to green offices by city, practice area, capacity, and remaining months.
  4. The trainee **chooses** from a short list, never auto-assigned.
  5. The receiving office confirms it will credit the prior hours.
  6. Written notice and a communications timeline.
- **Credit for completed hours must carry over.** The trainee must not lose hours because the office failed.
- **Do not make the trainee bear the cost:** the HLC requires fee disclosure; Insaf could flag any receiving office that charges.

### Gaps
- Tamheer (HRDF on-the-job training) rules when a host employer exits: not researched.
- Saudi Bar Association / MoJ rules on transferring a trainee lawyer's training period between offices: not researched. Critical; needs a legal reviewer (M5).

## Q5. Admin dashboard must-haves

### Takeaway
Combine a regulator's case-management pieces with helpdesk SLA mechanics:
- triage queue;
- case timeline;
- evidence viewer with hash verification;
- inspector assignment and field report;
- SLA timers per priority with warning-before-breach;
- role-based access;
- immutable audit trail;
- analytics (heatmap by city, repeat offenders, AI-vs-human disagreement).

### Cited Findings
- **Zendesk SLA model:** metrics are first reply time, next reply time, periodic update, requester wait time, agent work time, and total resolution time.
  - Targets are set per **priority**, in business or calendar hours. Example: urgent ticket, first reply in 15 minutes; standard first-reply SLA, 1 hour at normal priority.
  - Rules can flag tickets **before** breach. Breaches are recorded when they happen and never back-dated.
  - Group SLAs measure how long a team holds a ticket.
  - [Zendesk – About SLA policies](https://support.zendesk.com/hc/en-us/articles/5600997516058-About-SLA-policies-and-how-they-work)
- **Regulatory clocks to show as SLA timers:**
  - CFPB: 15 days to respond, 60 days to a final response ([CFPB](https://consumerfinance.gov/compliance/consumer-complaint-program/company-process)).
  - FHRS: 21-day appeal decision ([GOV.UK](https://www.gov.uk/food-hygiene-ratings/appeal-explain-or-improve-your-rating)).
  - Ofsted: 5-day factual-accuracy check ([GOV.UK](https://www.gov.uk/government/news/changes-to-ofsteds-post-inspection-processes-and-complaints-handling)).

### Inferences
- **Views:**
  - "Awaiting AI triage" and "Awaiting 1st review" queues.
  - "Awaiting 2nd review" queue, where any reject or zone change needs a second, different reviewer (four-eyes).
  - "Awaiting office reply" with a countdown.
  - "Inspector assigned".
  - "Appeal pending", which suppresses the public zone.
- **Inspector mobile report:** structured checklist, timestamped photos of documents (not covert recording of people), interview notes of consenting witnesses, and a SHA-256 hash of each upload shown alongside. This reuses Insaf's existing crypto/verify.
- **Audit trail:** every state change, viewer access to evidence, AI suggestion and human override, kept append-only.
- **Analytics:** confirmed findings per 10 trainees by city (heatmap); repeat offenders (offices with confirmed findings in two or more cycles); time-to-resolution vs SLA; AI/human disagreement rate.

### Gaps
- Freshdesk / Zendesk macros, CSAT and knowledge-base docs were not fetched. Standard features, but no citations gathered beyond SLA.

## Q6. Support tickets + AI assistant with human escalation

### Takeaway
Use the ticketing pattern (priority-based SLAs, flag before breach), with an AI assistant that answers from a curated knowledge base and hands off to a human. Regulator practice is that the AI never makes the decision ([FOS](https://www.financial-ombudsman.org.uk/data-insight/our-insight/embracing-ais-transformational-impact-consumer-complaints)). Evidence of hallucinated laws argues for retrieval-only answers.

### Cited Findings
- Priority-based SLA targets and pre-breach triggers. — [Zendesk](https://support.zendesk.com/hc/en-us/articles/5600997516058-About-SLA-policies-and-how-they-work)
- AI-drafted submissions caused fabricated laws and long, unfocused text, which forced manual verification. FOS added phone calls. — [FOS](https://www.financial-ombudsman.org.uk/data-insight/our-insight/embracing-ais-transformational-impact-consumer-complaints); [Insurance Business UK](https://www.insurancebusinessmag.com/uk/news/cyber/ombudsman-turns-to-phone-calls-as-ai-complaints-pile-up-595010.aspx)

### Inferences
- **Escalate to a human immediately on:**
  - user request;
  - mention of retaliation, threat or harassment;
  - safety or distress;
  - a question needing legal judgement;
  - two failed answers.
- **Offer a voice or callback option** for users who struggle with text, matching FOS's turn to phone calls.

### Gaps
- No primary source gathered on AI-to-human handoff rates or CSAT benchmarks.

## Q7. Trainee-side abuse: ghost / fake training (trainee paid and licensed without working)

### Takeaway
This is the training-sector version of Saudi "phantom Saudisation" and payroll "ghost employees". Detection relies on **cross-system mismatches**: registered with GOSI/paid, but no activity trail. It also relies on duplicate identifiers and complaint-triggered review.

### Cited Findings
- **Ghost-employee red flags:**
  - shared bank accounts, addresses, phones or emails across records;
  - out-of-sequence IDs;
  - low or no withholding;
  - missing benefits or onboarding records;
  - **no supervisor link, no time-off activity, no time entries while being paid**;
  - steady, unremarkable pay.
- **Ghost-employee analytics:** duplicate scans, outlier analysis, cross-matching HR, timekeeping and payroll, and Benford's law.
- [Thomson Reuters](https://tax.thomsonreuters.com/news/ghosts-on-the-ledger-how-payroll-analytics-can-help-exorcise-phantom-employees-and-employers/)
- **Saudi precedent:** HRSD/GOSI AI flags GOSI registrations with no real work relationship. Penalties include voiding the registration periods. — [Zawya](https://www.zawya.com/en/legal/hr-ministry-to-use-ai-to-detect-fake-saudization-ui3ydnl2). More coverage: [Saudi Gazette – 14 firms penalized](https://saudigazette.com.sa/article/126366), [noqta.tn 2026 (secondary, not fetched)](https://noqta.tn/en/blog/phantom-saudization-penalties-gosi-nitaqat-2026)

### Inferences
- **Insaf signals** (flag for human review only; never an automatic penalty):
  - a trainee with salary transfers but zero logged attendance, tasks, court appearances or supervisor sign-offs;
  - one office supervising implausibly many trainees per licensed lawyer;
  - identical activity logs across trainees;
  - a trainee simultaneously registered elsewhere;
  - salary returned in cash. This links to the existing `atm_withdrawal` corroboration and the rule that "a return request never reduces a retained figure".
- **Fairness:** both the office and the trainee are complicit in ghost training. Scoring must not let an office improve its zone by having ghost trainees who never complain. Normalise by *verified active* trainees.

### Gaps
- Saudi Bar Association rules on how training is verified today (attendance, supervisor reports): not researched.
- Using GOSI data would need a government data-sharing agreement. That is outside hackathon scope, so it belongs on `/vision` only.

## Cross-cutting notes for the Insaf build (inferences)
- **Hackathon scope:** AGENTS.md limits features to F1–F9 / S1–S8. Almost all of the regulator side belongs on `/vision` labelled «رؤية مستقبلية» unless M6 approves it in HANDOFF.md.
- **Wording:**
  - zones must describe facts and evidence levels, not verdicts;
  - use labels such as «تحتاج مراجعة» rather than «مخالف»;
  - red should mean "referred for review" with due process, not "guilty".
- **Unsourced design proposals:** "minimum sample before scoring" and "k-anonymity for small offices" have no sourced regulator precedent in these notes. Present them as Insaf's own safeguards.
