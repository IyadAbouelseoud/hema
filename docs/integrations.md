# Government integration map

**Rule:** the demo integrates with nothing real. Every integration is **simulated**, with a visible badge reading «محاكاة — يتطلب اتفاقية مع <الجهة>». No public APIs were found for GOSI, Qiwa, Mudad, Absher, Tawakkalna or SBA (research notes: `docs/research/notes/validation_and_integrations.md`). The real path for each is a **data-sharing agreement**. That makes Insaf a natural *government-owned* platform, sitting with the MoJ or SBA.

| # | Body / platform | What Insaf needs | Demo (simulated) | Production path | Agreement / legal basis | Status of evidence |
|---|---|---|---|---|---|---|
| 1 | **Nafath** «نفاذ» (SDAIA) | Verified identity for trainee, supervisor, inspector | `/login` mock: number-matching screen + role switcher | Nafath IAM via SDAIA agreement or an approved intermediary | SDAIA integration agreement | Vendor sources only; no public developer docs found |
| 2 | **Najiz** «ناجز» (MoJ) | Trainee registration, registration date, supervisor licence, training plan | `registrationDate` pre-filled with the badge | **Najiz Developers Portal**: open to private firms with an MoJ-approved data-sharing agreement; Nafath sign-up; activation ≤72 working hours (guideline v1.0, Aug 2025) | MoJ data-sharing agreement | Najiz already registers trainees: the lawyer adds the trainee and the trainee confirms via Nafath |
| 3 | **SBA** «هيئة المحامين» | Licence status, SASL certification, CPD hours | Track + course hours shown as entered | Partnership (no API found) | SBA MoU | Not found |
| 4 | **JTC** «مركز التدريب العدلي» | 100-hour course completion and fees; JTC program track | `course_fee` events | Certificate feed or Najiz | MoJ | Courses are 650 SAR each on the JTC page |
| 5 | **GOSI** «التأمينات» | Registered wage and start date | `registeredWage` pre-filled with the badge | GOSI certificate uploaded by the trainee (today) or a government agreement | GOSI / HRSD | No public API |
| 6 | **Mudad** «مدد» (WPS) | Payday event (trigger for the payday declaration), wage file status | Payday banner on `expectedPayday` with the badge | Notification webhook via HRSD agreement. Mudad's own rule treats silence as acceptance after 3 days; Insaf never does | HRSD agreement | Mudad compares the transfer with the GOSI wage, so **money returned after the transfer is invisible to it**. That is Insaf's gap to fill |
| 7 | **Qiwa** «قوى» | Documented contract (both parties approved), contract wage | `contractWage`, `payAgreement` pre-filled | HRSD agreement | HRSD | A contract counts as documented only when both sides approve it |
| 8 | **HRSD** amicable settlement «التسوية الودية» | Destination for wage disputes (21 working days, then the labour court) | Route `HRSD_AMICABLE` printed on the file | Pre-filled intake export | – | Claimant declares the claim is not vexatious «إقرار عدم كيدية» |
| 9 | **HRDF** «هدف» / **Tamheer** «تمهير» | Funding source; stipend paid directly (Tamheer 3,000 SAR/month, 3–6 months) | `fundedBy` + `HRDF` route | Agreement: trainee **countersigns** attendance (Tamheer lets only the host record it) | HRDF | HRDF 2026 guide |
| 10 | **SAMA open banking** (licensed account-information providers) | With consent, prove deposits **and** returns from the bank feed | `/vision` only | Licensed AISP (regime effective 26 Mar 2026; e.g. Lean licensed) | Trainee consent under SAMA open banking rules | Strongest future fix for the kickback blind spot |
| 11 | **«إبرام»** (SDAIA signing) | Official e-signature or stamp on decisions and hours statements | `/vision` | SDAIA | – | Used by more than 87 government entities |
| 12 | **Trusted timestamping** (RFC 3161 TSA) | Independent time for the audit-chain root | `/vision` | Licensed TSA | – | – |
| 13 | **Nazaha / Public Prosecution** | Only for forgery or fraud the trainee flags | Route `PP_NAZAHA` (opt-in toggle) | Printed referral | – | Whistleblower law covers only serious crimes |
| 14 | **Labour courts / Board of Grievances** | After amicable settlement fails | Printed file | – | – | – |

## Platforms named in feedback: corrections
- **«صادق» (Sadq)** is a **private Saudi startup** for e-signature and document verification (founded 2022). It is not a government platform. *What to learn from it:* a smooth signing UX with a QR verify link. Insaf already has the fingerprint, QR and `/verify`.
- **«موثوق» (Mowathaq):** **no Saudi platform** by this name was found. The name matches the UAE's document-verification service. *Lesson:* a public verify page that anyone can use without an account. Insaf's `/verify` already works that way and recomputes on the device.
- **What Insaf does that they don't:** it makes a **sequence of facts** tamper-evident (a hash chain), not just one document. It separates "unchanged" from "true", and it keeps the evidence level of each fact.

## What we tell judges
«كل جهة لها بيانات جزء من الصورة؛ إنصاف يجمعها حول المتدرب. اليوم نعرضها محاكاةً بوضوح، وغدًا عبر اتفاقيات مشاركة البيانات — وأولها بوابة مطوري ناجز المفتوحة للجهات الخاصة باتفاقية.»
