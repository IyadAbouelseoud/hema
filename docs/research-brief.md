# Bunyan pivot: research brief (6 Dec 2026)

Quick research to strengthen the new direction without dropping any feature BUNYAN listed. Older research notes stay in `docs/research/` (background only).

## 1. The new problem statement, tested from every side

**What the lawyers told us:** the law already protects the trainee. The relationship is a Labor Law employment contract (Exec. Reg. 1446H Art. 29), registration is due within 5 days (Art. 31), and the supervisor must prepare a practical and theoretical plan (Art. 34). When a trainee gives up a right, the law cannot do more.

**Why a trainee gives up a right anyway (root cause):** it is a market problem, not a legal one.

| Angle | What is really going on | What it means for Bunyan |
|---|---|---|
| Trainee | Few seats, many graduates. Large firms ask for GPA 3.5/4 or 4.5/5 and English. Many offices never advertise. The trainee has **no alternative**, so any condition is accepted. | Give the trainee alternatives (more visible seats) and a faster way to become qualified. |
| Office | A small office already "has enough trainees", hiring is word of mouth, and there is no cheap way to find a ready trainee. | Let offices find trainees without posting a vacancy (the registry). Reward good offices with better candidates. |
| هيئة / Ministry | Annual supervisor report only (MoJ page), a training plan nobody checks monthly, no picture of who trains where and how well. | Monthly plan reports, Najiz-verified sessions, risk-based field inspection, one dashboard. |
| Bad actors | Some supervisors still exploit (unpaid work, unrelated tasks, missing hours). | Plan-linked tasks, monthly reports, 3-month escalation rule, confidential reports, inspectors. |
| Lazy trainees | Some trainees skip hours or inflate reports. | Same reports cut both ways: Najiz verification and supervisor sign-off protect the licence. |

**Conclusion:** the strongest lever is the trainee's alternatives (economists call it BATNA). Rights are given up when the trainee has nowhere else to go. Bunyan works on three things at once: **more seats** (registry and matching), **faster qualification** (count required theoretical training before and during placement), and **real supervision** (plan, monthly report, verification, inspection). The salary acknowledgement (إقرار) is dropped: it only records a loss after it happened.

## 2. Facts we build on (verified 6 Dec 2026)

- **Exec. Regulation of the Law Practice Code, 1446H** (Umm al-Qura, 15 Nov 2024), [uqn.gov.sa](https://www.uqn.gov.sa/details?p=26765):
  - Art. 28: office training counts only if the trainee is registered and passes the **minimum theoretical training** set by the Ministry with the Saudi Bar Association (SBA).
  - Art. 30: supervisor (or a partner) has **≥ 3 years** of practice; registration **≤ 4 years**; one supervisor only; a **cap on trainees per lawyer**.
  - Art. 32: trainee must **implement the approved training plan** and meet the minimum working hours.
  - Art. 33: trainee may plead under the lawyer's power of attorney and supervision.
  - Art. 34: supervisor prepares a **practical and theoretical training plan** and transfers knowledge.
- **Sept 2025 ministerial decision** (Sabq, 25 Sept 2025): the minimum theoretical training is met by the SBA's **«الاعتماد المهني السعودي للقانونيين»** or the Justice Training Center's **«تطوير المحامين»** (100 h, 650 SAR per course). Minimum work time: **6 h/day or 30 h/week**.
- **Licence application on Najiz** ([MoJ e-service](https://moj.gov.sa/english/eservices/pages/842b98bd-020f-4f2b-ac7d-1f6dd75bfd8e.aspx)): ≥ 2 years of experience (1 year with a master's), experience certificate from the supervisor, proof of the theoretical training, **report from the supervising lawyer**, criminal record clearance, a declaration on Art. 3, photo. Private-sector experience is proven via **Qiwa** and a **GOSI** certificate.
- **Najiz already has** "تسجيل محامي متدرب جديد" and "المتدربون لدي" (supervisor can add or discharge a trainee) ([MoJ](https://www.moj.gov.sa/English/eServices/Pages/c20b1c9e-7300-4de7-b9de-c84125c0463a.aspx)). So Najiz is the source of truth for registration and for court sessions, and Bunyan sits on top.
- **Justice Training Center** also runs «برنامج تأهيل المحامين» (2-year diploma, 1-year, 6-month tracks); passing counts as experience (Art. 2/2).
- **No public APIs** for Najiz, Qiwa, Mudad, GOSI. Every integration in the pitch is "proposed, via an agreement with the entity". In the product it simply appears as a connected source.
- **Mu'een:** BUNYAN wrote «معيب» in the brief; we read it as **«مُعين»**. We could not confirm an MoJ or SBA service by that exact name in this pass. Keep it as a named integration slot and **confirm the exact name and owner with the lawyers before the pitch.**

## 3. Proven methods we borrow (not clichés)

1. **Centralized matching with deferred acceptance (Gale–Shapley).** Used by the US National Resident Matching Program since 1952 (Roth and Shapley, Nobel 2012). Saudi Arabia already runs a national match for doctors: the **SCFHS Saudi Board matching**, with a scored application, a confidential rank-order list that training centers never see, and results released on a timetable ([SCFHS 2026 guide](https://scfhs.org.sa/sites/default/files/2025-12/Saudi%20Board%20Major%20specialty%20and%20diploma%20programs%20Matching%202026-EN%202.pdf)). The pitch line: *"Doctors in Saudi already get matched to training seats. Trainee lawyers still search by word of mouth."*
   - Why it protects rights: the algorithm is **strategy-proof for trainees** (ranking honestly is always best), and **the seat's terms are published before the match** (plan, stipend, hours, supervisor). A trainee cannot be pushed to accept worse terms after the match, because the terms belong to the seat, not to a private negotiation.
   - Bunyan runs **two channels**: a quarterly match round (structured) and a continuous **registry search** for offices that need someone now (BUNYAN's سجل المتدرب).
2. **Seat capacity from the regulation.** Art. 30 caps trainees per lawyer. Bunyan knows every supervisor's open capacity, so the هيئة can see where seats exist and nudge offices with spare capacity.
3. **Risk-based inspection (the Balady model).** Municipal inspectors visit by risk score, not at random. Bunyan scores each office from late or missing reports, unverified sessions, plan gaps and confidential reports, and gives the inspector a route and a checklist. Inspection outcomes feed back into the score.
4. **Count what is already required.** The theoretical minimum (SBA accreditation or JTC 100 h) is mandatory anyway. Letting graduates complete it **while they wait** for a seat makes them more qualified (fixing the under-qualification cause) and shortens their licence path. Gap modules (case types the office does not handle) are taken from the same catalogue and count toward the plan.
5. **Quality signal for offices.** Offices are rated on facts the platform verifies (plan completion, on-time reports, verified sessions, inspection results), never on anonymous reviews. Good offices get a «جهة تدريب معتمدة» badge and priority in the match. Offices gain something, so they join.

## 4. Improvements added on top of BUNYAN's list (nothing removed)

| # | Improvement | Why |
|---|---|---|
| 1 | Quarterly **match round** next to the registry | Proven, fair, and strategy-proof for trainees. |
| 2 | **Published seat terms** before the match (plan, hours, stipend, supervisor) | Rights are fixed before the trainee is desperate. |
| 3 | **Readiness track** for graduates without a seat (theoretical minimum early) | Directly treats the under-qualification cause. |
| 4 | **Licence passport**: one checklist of every licence requirement, each tied to its source system | "Everything in one place" made concrete. |
| 5 | **Supervisor capacity map** from Art. 30 caps | Tells the هيئة where seats exist. |
| 6 | **Risk-based inspection queue** with a mobile checklist | The Balady model, done properly. |
| 7 | Verified **office quality badge** | Gives offices a reason to join. |
| 8 | **Najiz session check** with three states (team notes) | Verification without surveillance. |
| 9 | **3-month escalation rule** (team notes) | Clear, fair, automatic trigger for human review. |
| 10 | **Stipend through the هيئة via Mudad** (future) | Removes the office's leverage over pay. |

## 5. Open items to confirm with the lawyers before Monday
1. Exact name and owner of «مُعين».
2. Whether the cap on trainees per lawyer has a published number.
3. Whether the SBA would accept running a match round (policy, not tech).
4. Whether monthly reports could replace the annual supervisor report or sit alongside it.
