# Digital identity, document trust, attendance and tamper-evident evidence for «إنصاف» (Insaf), as of Dec 2026

Scope note: research done on 2026-12-04 with about 18 search and fetch calls. Items marked **[UNVERIFIED]** come from background knowledge or secondary sources that I could not confirm against a primary source in this session. Do not show them to users as fact.

## (a) Saudi trust platforms: Nafath, "Sadeq/Sadq", "Mowathaq", Najiz, Evidence Law, and their gaps

### Takeaway
Nafath is the national login (SDAIA). For a relying party it proves "this National ID/Iqama holder approved this request now". It works by number matching in the Nafath app, but only entities with a SDAIA agreement can integrate, and no public attribute list exists. «صادق/Sadq» is a **private Saudi e-signature startup**, not a government platform. The government signing platform found this session is SDAIA's «إبرام» (Ibram). I could not identify any Saudi platform called «موثوق». Under the Evidence Law (نظام الإثبات), non-official digital evidence binds only the parties and can be rebutted. A trainee-held file is therefore *supporting evidence*: its value comes from integrity, corroboration and the other party's sign-off.

### Cited Findings
**Nafath (نفاذ)**
- SDAIA develops and operates Nafath. Integration requires a SDAIA agreement or an approved service provider. SAMA-supervised firms (remote account opening) are one documented private-sector category. Advice found: confirm in writing that your entity and use case are in scope. — [Didit: Nafath integration](https://didit.me/blog/nafath-integration/) (secondary vendor blog)
- User flow: the user enters a National ID or Iqama number, the service shows a request number, and the user picks the **matching number** in the Nafath app and enters a 6-digit PIN within 60 seconds. A wrong number or timeout means starting a new request. An alternative route is Absher password plus an OTP to the registered mobile. — [Didit](https://didit.me/blog/nafath-integration/)
- **No attribute list is published.** The documented outcome is an accepted, rejected or expired request tied to the ID number. Vendors advise collecting other data, such as date of birth, separately. No separate consent screen is documented. — [Didit](https://didit.me/blog/nafath-integration/)
- Third-party e-sign vendors (e.g. SignIt) let customers plug in a "custom Nafath provider", which suggests that private access usually goes through licensed intermediaries. — [SignIt help](https://help.signit.sa/en/how-to-integrate-custom-nafath-provider) (search result only, not fetched)
- Official Nafath app listing: [App Store id1598909871](https://apps.apple.com/sa/app/id1598909871). Background: [Wikipedia: Unified national access](https://en.wikipedia.org/wiki/Unified_national_access). Official contact page: [iam.gov.sa](https://www.iam.gov.sa/contact.html).

**Najiz / MoJ**
- The **Najiz Developers Portal** (MoJ, guideline v1.0, Aug 2025) is a gateway for government **and private-sector** entities. API categories include authentication, courts, enforcement and others. — [Najiz Developers Guideline PDF](https://developers.najiz.sa/files/2026-05/MOJ%20Najiz%20Developers%20Guideline%20%281%29.pdf)
- Onboarding steps:
  - Register and confirm in the Nafath app.
  - Choose a government or business account and enter the unified national number (الرقم الوطني الموحد).
  - A **data-sharing agreement approved by MoJ's Data and Privacy Office is mandatory**. Activation is pending for up to 72 working hours.
  - API access uses Apigee Client ID/Secret and Bearer tokens.
  - The guideline documents no end-user consent flow. — [same PDF](https://developers.najiz.sa/files/2026-05/MOJ%20Najiz%20Developers%20Guideline%20%281%29.pdf)
- MoJ public e-services include "Verify MoJ-issued license" — [moj.gov.sa](https://moj.gov.sa/english/eservices/pages/eebf4b6b-1e54-4f35-b14f-1fa6b9d7a3a0.aspx) — and "Apply for Law Practice License" — [moj.gov.sa](https://moj.gov.sa/english/eservices/pages/842b98bd-020f-4f2b-ac7d-1f6dd75bfd8e.aspx). These were search results only, and I did not read their details.
- The Law Practice directorate page lists "Report a Law Practice Violation" (complaints about violations of the Law Practice Code). The fetched page had no trainee-specific services. — [MoJ Law Practice services](https://moj.gov.sa/english/Ministry/Departments/Mohammah/Pages/Services.aspx)
- The MoJ "verify power of attorney" URL returned *Page not found* and points to Najiz. — [moj.gov.sa](https://www.moj.gov.sa/English/eServices/pages/verify-power-of-attorney.aspx)

**«صادق» / Sadq and government signing (Ibram)**
- **Sadq (صادق)** is a Saudi *private* digital signature and document authentication platform founded in 2022 by Abdullah Allahuo (CEO) and Salem Al-Badawi (CTO). It raised a $1.5M pre-Series A (Apr 2025, led by X by Unifonic Fund) and a $1M extension (Sep 2025, led by Impact46). — [Wamda](https://www.wamda.com/en/2025/09/sadq-secures-1-million-pre-series-a-extension); [Wamda Apr 2025](https://www.wamda.com/index.php/2025/04/sadq-raises-1-5-million-pre-series-a-led-x-unifonic-fund); app: [Sadq on App Store](https://apps.apple.com/sa/app/sadq/id6448858518)
- Sadq's Nafath integration, its licensing (e.g. as a certification service provider) and its verification method (QR or PKI) were **not confirmed** in the sources fetched.
- **«إبرام» (Ibram)**, owned by SDAIA, is a digital signing and stamping platform for government entities. It offers a digital stamp and a digital signature and is used by **more than 87 government entities**. Article published 10 Aug 2026. — [Al-Madina](https://www.al-madina.com/article/1000806)
- **«موثوق» (Mowathaq):** I found **no Saudi platform by this name**. Searches returned only the UAE «التحقق الرقمي / UAE Verify» document-verification platform. — [u.ae UAE Verify](https://u.ae/ar/about-the-uae/digital-uae/digital-transformation/platforms-and-apps/uae-verify). Treat any "Mowathaq" claim as **[UNVERIFIED]**.

**Evidence Law (نظام الإثبات), digital evidence chapter**
- **Art. 53:** digital evidence is "كل دليل مستمد من أي بيانات تنشأ أو تصدر أو تسلم أو تحفظ أو تبلغ بوسيلة رقمية", i.e. any evidence derived from data created, issued, delivered, stored or communicated by digital means and retrievable in an understandable form. **Art. 54** lists its forms: digital records, documents, signatures, communications (email and chat), devices, storage media, and others. — [Jordan-lawyer summary](https://jordan-lawyer.com/2022/05/28/%d8%a7%d9%84%d8%a5%d8%ab%d8%a8%d8%a7%d8%aa-%d8%a8%d8%a7%d9%84%d8%af%d9%84%d9%8a%d9%84-%d8%a7%d9%84%d8%b1%d9%82%d9%85%d9%8a-%d9%81%d9%8a-%d8%a7%d9%84%d9%86%d8%b8%d8%a7%d9%85-%d8%a7%d9%84%d8%b3%d8%b9/) (secondary source. Check against laws.boe.gov.sa)
- Probative force, from the same source (article numbers not given there, roughly arts. 55–59):
  - Digital evidence generally has the same force as writing.
  - **Official** digital evidence binds everyone. It is evidence issued by a public employee, by someone entrusted with a public service, or generated automatically by a public-sector system.
  - **Non-official** digital evidence binds only the parties and can be rebutted, *except* when one of these applies:
    - (i) it arose under electronic transactions or e-commerce rules;
    - (ii) it came through a digital channel agreed in the contract;
    - (iii) it came through a **certified/documented or publicly available** channel.
  - Otherwise it is treated like an ordinary document, and a party may deny the signature but must do so before addressing the substance.
  - A party who refuses a court order to produce verifying material may lose reliance on the evidence, or the evidence may be treated as binding against them.
  - **Copies count only to the extent they match the original record.** — [same source](https://jordan-lawyer.com/2022/05/28/%d8%a7%d9%84%d8%a5%d8%ab%d8%a8%d8%a7%d8%aa-%d8%a8%d8%a7%d9%84%d8%af%d9%84%d9%8a%d9%84-%d8%a7%d9%84%d8%b1%d9%82%d9%85%d9%8a-%d9%81%d9%8a-%d8%a7%d9%84%d9%86%d8%b8%d8%a7%d9%85-%d8%a7%d9%84%d8%b3%d8%b9/)
- Academic analysis: [حجية الدليل الرقمي في نظام الإثبات السعودي (mawq journal)](https://mawq.journals.ekb.eg/article_371999.html); [الدليل الرقمي، د. سعد الجلعود (QU journal)](https://jis.qu.edu.sa/laravel-filemanager/files/shares/المجلد%2017%20العدد3%20الجزء%20الأول/الدليل%20الرقمي،%20د%20سعد%20الجلعود%20%20%20%20%20%20%208.pdf) (not fetched).
- **[UNVERIFIED]** The Evidence Law was issued by Royal Decree M/43 of 26/5/1443H. The Electronic Transactions Law (Royal Decree M/18, 1428H) recognises electronic records and signatures and ties signature reliability to certificates from licensed certification service providers. Both details are from background knowledge and were not fetched this session.

### Inferences
- The "copies count only to the extent they match the original" rule is the legal anchor for SHA-256 fingerprints. Insaf can show that its export matches the original uploaded file byte for byte. It cannot make a WhatsApp screenshot "official".
- A trainee file is non-official digital evidence. Its weight increases when (a) the other party signs or acknowledges an entry, (b) it is corroborated by official records such as bank transfers or GOSI, and (c) its integrity can be checked independently. That fits Insaf's existing evidence-level model.
- Exception (iii), a "certified/documented or publicly available channel", suggests a future direction for /vision only: anchoring file hashes in a public log, or a licensed e-signature or timestamp provider. It must not be claimed in the demo.
- Gaps an Insaf-like platform could fill:
  - Nafath, Najiz and Ibram authenticate *people* and *official documents*. None of them captures the trainee's own day-to-day facts, such as hours, unpaid wages or cash returns, in a form that is tamper-evident and organised by time.
  - None gives a trainee an exportable, verifiable timeline that they own.
  - None gives a privacy-preserving attendance proof that the trainee controls.

### Gaps
- An official Nafath developer or attribute documentation (nafath.sa / iam.gov.sa). I found only vendor blogs. Whether private non-financial apps can integrate in 2026 is unconfirmed.
- The exact article numbers and text of Evidence Law arts. 55–59 from laws.boe.gov.sa, and the Electronic Transactions Law articles, were not fetched.
- Whether Sadq is a licensed certification service provider, and whether it uses Nafath.
- **Tawakkalna, Absher, GSB/Yesser and DGA integration rules were not researched** because of the tool-call budget.
- Najiz services specific to trainee lawyers (registration, training certificate, change of training office) were not confirmed.

## (b) Tamper-evident evidence design: what each technique proves and does not prove

### Takeaway
SHA-256 fingerprints, hash chains or Merkle logs, RFC 3161 timestamps, PKI/PAdES signatures and C2PA each prove a narrow property: *unchanged since*, *existed before*, *signed by key X*, or *claimed provenance*. **None of them proves the content is true.** For a hackathon the realistic set is client-side SHA-256 per file, a hash-chained event log, a QR code that encodes the file's root hash, and a public /verify page that recomputes the hashes. RFC 3161, PAdES and C2PA belong on /vision.

### Cited Findings
- RFC 3161 defines the Time-Stamp Protocol. A Time Stamping Authority (TSA) signs a token that binds a hash of the data to a time. This proves that the datum existed *before* that time, and the TSA never sees the content. — [RFC 3161 (IETF datatracker)](https://datatracker.ietf.org/doc/html/rfc3161)
- C2PA explicitly **does not protect against complete removal of manifests**: "C2PA does not offer any protection against the complete removal of C2PA manifests from assets." — [C2PA 1.4 Security Considerations §2.3](https://spec.c2pa.org/specifications/specifications/1.4/security/Security_Considerations.html)
- C2PA "does not provide any requirements to validate what exists inside of an assertion" (§4.3.3). A signer identity "may be a pseudonym, completely anonymous" (§2.2). A validly signed photo of a staged scene can still mislead (§4.2.2.8). Partial stripping inside a manifest *is* detectable (§4.3.1.2). — [same](https://spec.c2pa.org/specifications/specifications/1.4/security/Security_Considerations.html)
- Academic critique of C2PA's provenance guarantees: [arXiv 2604.24890 "Why the C2PA Specifications Fall Short"](https://arxiv.org/pdf/2604.24890) (not fetched).
- **[UNVERIFIED, standard knowledge]**
  - Certificate Transparency (RFC 6962 / RFC 9162) uses an append-only Merkle tree. Signed tree heads plus consistency proofs let outsiders detect if a past entry was altered or removed.
  - PAdES (ETSI EN 319 142) embeds CAdES signatures and optionally timestamps (PAdES-B-T/LTA) in PDFs.
  - Device attestation (Android Play Integrity, Apple App Attest) proves a request came from a genuine app on a non-tampered device. It says nothing about the user's honesty or the content.

### Inferences: what proves what (for the UI and pitch)
| Technique | Proves | Does NOT prove | Hackathon? |
|---|---|---|---|
| SHA-256 of a file (Web Crypto `crypto.subtle.digest`) | This copy is bit-identical to the one fingerprinted | Who made it, when, or that it is true | Yes |
| Hash chain (each event stores `prevHash`) | No past entry was edited, reordered or deleted without breaking the chain | That entries were true when written, or that the whole chain wasn't rebuilt | Yes |
| Merkle root in a QR code / printed in the PDF | Any later copy of the file can be checked against the printed root | Time, unless the root is published or timestamped elsewhere | Yes |
| RFC 3161 TSA token | The hash existed before time T, attested by a third party | Content truth, or the author | /vision (needs a TSA and a network call, and AGENTS.md allows no external calls except /api/extract) |
| PAdES / PKI signature | Signed by the holder of a certificate, and unchanged since signing | Truth. Identity is only as strong as the CA/KYC behind it | /vision (licensed CSP, Nafath-linked signing) |
| C2PA on photos | Claimed capture or edit history from a signed device or app | Truth of the scene. It does not survive stripping | /vision |
| Supervisor countersignature | The other party acknowledged the entry at the time | That the supervisor was honest | Feasible as an "acknowledged" flag only, with no real auth |

- Suggested Arabic UX wording:
  - «البصمة الرقمية تثبت أن هذه النسخة لم تتغير منذ حفظها — ولا تثبت صحة محتواها.»
  - «السلسلة تكشف أي حذف أو تعديل لاحق للأحداث.»
  - «التحقق يتم على جهازك دون رفع الملف.»
- Re-hashing during verification must happen locally in the browser, so the /verify page never uploads the document. This stays within the AGENTS.md rule against external calls.

### Gaps
- I did not fetch the primary texts of RFC 6962/9162, ETSI PAdES, or the Play Integrity and App Attest docs. Their descriptions above are standard knowledge.
- I did not research which Saudi licensed TSAs or certification service providers exist (e.g. under the Electronic Transactions Law and the National Center for Digital Certification).

## (c) Geo-attendance: design patterns and PDPL limits

### Takeaway
Saudi HR apps such as Jisr enforce check-in from configured site geofences, set per policy. The PDPL requires a lawful basis, purpose limitation, minimisation and destruction once data is no longer needed. Employer monitoring must be necessary and proportionate, and location tracking limited to defined purposes. For Insaf, which is trainee-owned, the privacy-preserving design is a **single on-device check when the trainee taps "I'm here"**: store only `insideGeofence: yes/no`, a coarse timestamp and an accuracy band. Store no raw coordinates and do no background tracking.

### Cited Findings
- Jisr's check-in location policy has four options, set under Settings > Reporting Methods > Where to Punch from:
  - "Based on Schedule Settings": enforce clock-in/out at the location of the assigned shift.
  - "Any Organization Location".
  - "Anywhere": punching allowed outside geofences.
  - "Not Allowed to Punch".
  - A default policy applies, with overrides per employee. — [Jisr Help Center](https://jisr.zendesk.com/hc/en-sa/articles/24977273918353)
- Jisr's selfie and face verification, mock-location detection and data retention were **not documented** on the page fetched. — [Jisr Help Center](https://jisr.zendesk.com/hc/en-sa/articles/24977273918353)
- Common generic anti-spoofing patterns are GPS plus IP plus selfie at clock-in. — [Offision docs](https://offision.com/help/api/docs-ai/docx/article/en/attendance/verify-clock-ins-with-gps-ip-and-selfies); [dev.to GPS fraud prevention](https://dev.to/victor_jatto_c507cfa5f6f9/how-we-prevent-attendance-fraud-using-gps-verification-2dn1) (search results, not fetched; low authority)
- PDPL (Chambers 2026 guide):
  - Lawful bases include consent, contract or legal necessity, and legitimate interests with a written balancing assessment.
  - Processing must be within the data subject's reasonable expectations.
  - **Purpose limitation**: data is generally used only for the collection purpose.
  - **Minimisation**: data is limited to the minimum needed.
  - **Destruction**: once data is no longer necessary, the controller must stop collecting it and destroy it. — [Chambers Data Protection & Privacy 2026 – Saudi Arabia](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/saudi-arabia/law-and-practice)
- PDPL employee monitoring:
  - Employers act as controllers. Monitoring must be **necessary and proportionate**, explained in clear notices, and on a suitable lawful basis.
  - High-risk monitoring needs a documented risk assessment.
  - **Biometric time clocks require enhanced safeguards**.
  - **Location and activity tracking should be limited to defined purposes**.
  - Sensitive data includes health, genetic and biometric data. The source does not list location as sensitive.
  - Breaches must be reported to SDAIA within 72h.
  - Fines go up to SAR 5M and may double for repeat violations. — [Chambers 2026](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/saudi-arabia/law-and-practice)
- SDAIA ran a third public consultation (27 Apr 2025) on proposed PDPL and regulation amendments. Nothing was finalised as of that guide. — [Chambers 2026](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/saudi-arabia/law-and-practice); see also [Gowling WLG 2026 on proposed amendments](https://gowlingwlg.com/en/insights-resources/articles/2026/saudi-arabias-proposed-pdpl-amendments) (not fetched)

### Inferences
- A selfie at check-in is biometric-adjacent: it is face data, and face matching would be biometric and therefore sensitive. Insaf should **not** take selfies. Selfies also clash with the AGENTS.md rule against recording people without consent and with the Anti-Cyber Crime Law concern.
- In Insaf the trainee is the data subject *and* the person collecting the data. Data stays on the device (Zustand persist), and the trainee chooses what to export. This avoids employer-monitoring risk and fits PDPL minimisation.
- Mock-location detection is impossible in a pure web app: the browser Geolocation API exposes no mock flag. A native app could check for mock location on Android. Be honest about this: a geofence yes/no from a browser is a **self-reported, device-asserted** fact. It is circumstantial («مدعوم بقرينة») at best, not proof.
- Any geofence feature is outside the current scope (F1–F9, S1–S8 plus the cash-return addition) and needs BUNYAN (M6) written approval in HANDOFF.md before it is built. Otherwise it goes on /vision.

### Gaps
- Bayzat and Menaitech geofence and selfie docs, and Jisr anti-spoofing docs, were not fetched.
- I found no SDAIA guidance that classifies location data specifically.
- Labour Law and MHRSD rules on employee attendance tracking were not researched.

## (d) Supervisor-signed daily logs: lessons from medical residency e-logbooks, and recommended design for Insaf

### Takeaway
Medical e-logbooks (e.g. New Innovations, MedHub, BAOMS eLogbook, residency procedure logs) follow a common pattern. The trainee logs an entry soon after the event, the supervisor validates or countersigns it within a set window, and entries carry dates, supervision level and an audit trail. I could not fetch SCFHS-specific e-portfolio documentation. Insaf can adopt the same pattern as a "supervisor acknowledged" status on events. This adds weight under the Evidence Law because the other party has acknowledged the entry. But it must never block the trainee: an unacknowledged entry still counts.

### Cited Findings
- Examples of residency logbooks where procedures need supervisor verification:
  - [UAEU procedure log info](https://nihs.uaeu.ac.ae/en/docs/general_procedure_log_information_residency_fellowships.pdf)
  - [BAOMS eLogbook top tips](https://www.baoms.org.uk/_userfiles/pages/files/education_and_training/elogbook_top_tips_march_2019.pdf)
  - [MedHub procedures mobile](https://meded.ucsf.edu/sites/meded.ucsf.edu/files/archive/Procedures%20in%20the%20MedHub%20mobile%20app.pdf)
  - [New Innovations resident guide](https://neurology.ufl.edu/files/2011/09/Resident-guide-to-New-Innovations.pdf)
  - [WVU work hours policy](https://medicine.hsc.wvu.edu/media/371202/clinical-educational-work-hours-policy.pdf)
  - All of these are search results only and were **not fetched**. Treat the pattern description as **[UNVERIFIED]**.

### Inferences: recommended concrete design for Insaf
**Build now (hackathon, within current scope):**
1. **Per-document SHA-256** computed in the browser with Web Crypto at upload. Show it in an LTR span under «البصمة الرقمية». Label: «تثبت أن النسخة لم تتغير، لا أن محتواها صحيح».
2. **Hash-chained event log.** Each confirmed event stores `hash = SHA-256(canonicalJSON(event) + prevHash)`. If a contract field is needed, it must go through a CONTRACT-CHANGE request to M6. Until then, compute the chain on the fly when exporting the file.
3. **File root hash plus QR code** on the exported fact file (qrcode.react). The **/verify** page re-computes the hashes locally from the uploaded export. It shows «مطابق / غير مطابق» and lists any broken link in the chain.
4. **Evidence levels stay honest.** Integrity does not upgrade an evidence level. Corroboration does: ATM withdrawal, bank transfer, messages, witnesses.
5. **Supervisor acknowledgement**, if M6 approves it, is a field showing who acknowledged an entry, when, and how (e.g. a reply message). It is a corroboration source, not a requirement.

**/vision («رؤية مستقبلية») only:**
- Nafath login for the trainee and the supervisor's countersignature. This requires a SDAIA agreement or a licensed intermediary.
- A Najiz Developers API to verify the supervising lawyer's licence. This requires a MoJ data-sharing agreement.
- RFC 3161 timestamps from a licensed Saudi TSA, or publishing daily Merkle roots to a public transparency log. Either one targets the Evidence Law's "documented or publicly available channel" exception.
- PAdES-signed PDF export.
- An opt-in check-in that records "inside office geofence: yes/no" at the moment the trainee taps the button:
  - computed on device;
  - no raw coordinates stored;
  - no background tracking;
  - no selfie;
  - retention limited to the case file, which the trainee can delete.
  - Label it as a self-reported, device-asserted fact, because web apps cannot detect spoofing.

### Gaps
- SCFHS e-portfolio / e-logbook specifics (scfhs.org.sa) could not be fetched or confirmed.
- No Saudi source was found on the evidential value of supervisor-countersigned logs in labour or law-practice disputes.
