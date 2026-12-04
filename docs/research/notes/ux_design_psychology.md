# UX, Visual Design & Behavioural Psychology for «إنصاف» (Saudi gov-grade, Arabic-first RTL)

Research date: 2026-12-04. About 25 tool calls. Some primary sources could not be fetched: design.dga.gov.sa refused automated access (robots unreachable), and the Material 2 pages render only with JavaScript. Where that happened, this file says so. Claims without a source are listed under Gaps or Inferences.

## Q1. Saudi DGA design system (Platforms Code / National Design System): what exists, URLs, key rules; poor versus exemplary gov UX

### Takeaway
DGA publishes an open, Arabic-first national design system, the "Platforms Code" (منصة الكود / الهوية الرقمية الموحدة), at **https://design.dga.gov.sa**. It was launched around 18 Nov 2024, community sources report version 4.0.0 by Oct 2026, and the DGA encourages it rather than mandating it. Community extractions report **IBM Plex Sans Arabic** as its typeface and "SA flag green" plus gold as the token sources. For a 2-day prototype, the practical approach is to borrow its typeface and green-based palette (to signal "government-grade") without depending on its packages.

### Cited Findings
- Arab News reports that DGA unveiled the "Platform Code" in Riyadh around 18 Nov 2024. It describes it as "a national framework for designing and developing government platform interfaces" and an open-source design system that combines coding frameworks, design tools and community guidelines, aimed at a consistent experience across government platforms — [Arab News](https://arabnews.com/node/2579757/amp)
- The official URL is design.dga.gov.sa. Adoption is not mandatory and no compliance deadline exists, but DGA "strongly encourages adoption" for government and semi-government entities. It is described as "a strong set of guidelines, not rigid rules", with accessibility work (font size, contrast for dyslexia and colour blindness) still in progress. Claimed savings are 15–20% of design time and cost — [TSH interview, May 2025](https://tsh.io/blog/unified-design-system-in-saudi-arabia)
- DXMI (Digital Experience Maturity Index) scores for gov platforms are published. There is no formal penalty, but publication creates pressure to improve — [TSH](https://tsh.io/blog/unified-design-system-in-saudi-arabia)
- An unofficial community kit reports **Platforms Code 4.0.0** per DGA's change log (read 2026-10-08). DGA's stylesheet declares about 1,126 CSS custom properties, with token families `--button-*`, `--link-*`, `--notification-*`, `--tag-*`, and the official React package is `platformscode-new-react`. The kit flags the DGA token `text.secondary` (#dba102, a gold) as **failing contrast**, and notes that DGA's dark theme sits under a selector that never matches. It uses WCAG 2.2 AA as a fallback where DGA is silent. It lists DS-DGA@dga.gov.sa as the contact for the DGA design system. The kit is explicitly "not affiliated with, endorsed by, or certified by" DGA — [dga-kit (unofficial)](https://github.com/mohamedsamy911/dga-kit)
- A community shadcn registry built from `@platformscode/core` names the **font family as IBM Plex Sans Arabic** and colour tokens as "SA Flag green" and "gold". Its components include button, badge, card, skeleton, accordion, drawer and "digital-stamp". It uses no official DGA assets — [platformscode-registry (unofficial)](https://github.com/x7md-lab/platformscode-registry). An icon package exists at [@platformscode/icons on jsDelivr](https://www.jsdelivr.com/package/npm/@platformscode/icons). A community React port is at [dev-dga-hub.vercel.app](https://dev-dga-hub.vercel.app/)
- Gov entities publicly announce portal relaunches "in line with the unified platforms code", for example GAFT — [GAFT news](https://gaft.gov.sa/en/lists/news/gaft-launches-its-revamped-digital-portal-in-line-with-the-unified-platforms-code/)
- KPMG's Saudi report on moving from citizen experience to empowerment is a further reference on the Saudi gov CX framing — [KPMG 2025 PDF](https://assets.kpmg.com/content/dam/kpmg/sa/pdf/2025/from-citizen-experience-to-empowerment.pdf) (not read in full)

### Inferences
- For Insaf, use **IBM Plex Sans Arabic** for UI, which aligns with the DGA system (see Q3), and a **deep green primary** in the SA-flag family. Do not use gold for text: the community audit says DGA's own gold fails contrast. Use gold only as a non-text accent or seal motif.
- Add a "government-grade" cue without impersonating DGA or any authority (AGENTS.md: fictional, nothing sent to authorities). Do not use the DGA logo, the "official website of the Kingdom" banner, or the national emblem. A neutral «نموذج افتراضي» banner in the same slot as gov banners would be honest and still feel familiar.
- DGA's "digital-stamp" component idea maps well to Insaf's hash/verify feature: a stamped, verifiable seal on the fact file.

### Gaps
- Exact official hex values, type scale and spacing tokens: design.dga.gov.sa was not reachable by the fetcher. A builder with a browser should open https://design.dga.gov.sa and copy the green primary hex from the colour page. I did not verify a hex value, so none is given here.
- I found no sourced, specific user-complaint studies about Saudi gov UX, nor sourced design analyses of Absher, Tawakkalna, Singapore, Estonia or UAE. Any claims about them would be unsourced.

## Q2. GOV.UK principles and NN/g research (one thing per page, task lists, errors, alert fatigue)

### Takeaway
Use GOV.UK patterns directly. Ask one question per page for the trainee intake (F1/F2). Use a "complete multiple tasks" task list with only 2–3 statuses, and reserve red for errors. Use a check-your-answers step before «تأكيد». On supervisor and regulator dashboards, prioritise alerts instead of flagging everything.

### Cited Findings
- "One thing per page": start with one question per page. GOV.UK says it is easier for low-confidence users, works well on mobile, and handles errors, branching, loops and save-progress better. The evidence is qualitative (lab testing). In 2017 Tim Paul said no shareable quantitative data existed. For variable-length forms, use "Question 3 of 5", or omit the total if it cannot be accurate. Combine with check-your-answers and save-and-return — [GOV.UK Design Notes, Tim Paul, 2015](https://designnotes.blog.gov.uk/2015/07/03/one-thing-per-page/)
- The task list pattern is now called "Complete multiple tasks". Use it only for long transactions completed over several sessions, and first try to reduce the number of tasks. Name tasks with verbs. Start with the fewest statuses. Statuses: Completed (plain text), Incomplete (blue tag), In progress (teal), Cannot start yet (grey, not linked), and "There is a problem" (red, which "should appear only for errors"). For open-ended tasks, ask "Have you completed this section?". Always allow users to return and change answers. Status text should be short, in sentence case, and use adjectives — [GOV.UK Design System](https://design-system.service.gov.uk/patterns/complete-multiple-tasks)
- Question pages pattern — [GOV.UK question pages](https://design-system.service.gov.uk/patterns/question-pages)
- NN/g (Page Laubheimer) on alert fatigue: dashboards that show every alert with equal urgency overwhelm users. The fix is prioritisation, so critical values stand out from routine ones — [NN/g video](https://www.nngroup.com/videos/alert-fatigue-user-interfaces/)

### Inferences
- Trainee journey: setup becomes a task list («بيانات التدريب», «سجل الساعات», «الرواتب والمبالغ», «الأدلة»), each task a short one-question-per-page flow, and an «راجع قبل التأكيد» summary before «تأكيد». This also fits the AGENTS.md rule that AI only suggests and nothing is saved until confirmed.
- Supervisor and regulator views: no more than 3 severity levels, with a default sort by severity then age. Show a count badge only for the top level.

### Gaps
- Baymard and NN/g articles on form error messages and trust signals were not fetched in this pass. The GOV.UK error-message pattern (https://design-system.service.gov.uk/components/error-message/) is the recommended reference but was not read here.

## Q3. Arabic typography and RTL (fonts, line-height, numerals, bidi, mirroring)

### Takeaway
Use **IBM Plex Sans Arabic** (SIL OFL, on Google Fonts, DGA-aligned) for UI and data. Optionally add **Thmanyah** for display or editorial headings: it is free for commercial use but must not be self-redistributed, so it can't be committed to a public repo. Follow Material's mirroring rules. Keep numbers in `dir="ltr"` spans. Choose one numeral system: Western digits are the safer choice for data-dense, hash and amount displays (see the discussion below).

### Cited Findings
- IBM Plex Sans Arabic is on Google Fonts and Fontsource (open licence, OFL), so it can be loaded via `next/font/google` — [Google Fonts](https://fonts.google.com/specimen/IBM%2BPlex%2BSans%2BArabic/about); [Fontsource](https://fontsource.org/fonts/ibm-plex-sans-arabic/about); [METADATA (OFL)](https://raw.githubusercontent.com/google/fonts/2796410152d4f9524b68ed46e69c1b60f8e0f7c3/ofl/ibmplexsansarabic/METADATA.pb). It won a D&AD award — [D&AD](https://www.dandad.org/work/d-ad-awards-archive/ibm-plex-arabic)
- The DGA Platforms Code reportedly uses IBM Plex Sans Arabic — [platformscode-registry](https://github.com/x7md-lab/platformscode-registry) (community source)
- Thmanyah's font is "available for everyone to download and use for free", including commercial use in websites and apps. It is **not permitted** to modify or rename it, or to upload, host or redistribute the files outside the official source, or to imply endorsement. Download requires submitting an email. Violations may lead to legal action under Saudi law — [Thmanyah help centre](https://ask.thmanyah.com/hc/en-001/articles/45993930027281-Thmanyah-Font-for-Everyone)
- RTL mirroring (Material). **Mirror** back and forward arrows, directional icons, text-alignment-type icons, checkbox and nav placement, and linear time (next points left, previous points right). Progress bars fill from right to left. **Do not mirror** clocks, refresh or history icons, search (handheld), slashes, **charts and graphs**, or media controls. **Numbers are not mirrored.** LTR content such as URLs stays LTR. Numerals should be localised for locales with different digit systems — [Material 1 Bidirectionality](https://m1.material.io/usability/bidirectionality.html)
- Other RTL references: [W3C Arabic Layout Requirements (alreq)](https://www.w3.org/International/alreq/), [Workday RTL & Bidi](https://design.workday.com/globalization/rtl-and-bidi), [Wikimedia Codex bidirectionality](https://doc.wikimedia.org/codex/main/style-guide/bidirectionality.html), [Apple HIG Right to left](https://developer-rno.apple.com/design/human-interface-guidelines/foundations/right-to-left), [Adobe Spectrum bi-directionality](https://spectrum.adobe.com/page/bi-directionality)
- Numerals. Unicode CLDR (Markus Scherer, 2019) says the default for Arabic is native Arabic-Indic digits, "customary in countries like Egypt and Saudi Arabia". In the same thread, another participant observes that many Arab government and news sites use Latin digits — [CLDR-users thread](https://corp.unicode.org/pipermail/cldr-users/2019-April/000918.html). W3C alreq has a numerals draft — [alreq wiki](https://github.com/w3c/alreq/wiki/Arabic-numerals-%28Draft%29)

### Inferences
- `Intl.NumberFormat('ar-SA')` will output Arabic-Indic digits (٠١٢٣) by default under the CLDR default. If the team wants Western digits, use `'ar-SA-u-nu-latn'`. Pick one system per screen and never mix them. Hashes, IDs and QR codes must stay in Western digits and `dir="ltr"`.
- Arabic line-height: Arabic has tall ascenders and descenders and diacritics, so use a larger body line-height than Latin (about 1.7–1.8 for body text, about 1.3–1.4 for headings). This is common practice, not sourced here; see Gaps.
- Don't use letter-spacing or uppercase transforms on Arabic. Letter-spacing breaks the joining of Arabic letters, which are connected. This is well-known behaviour but not sourced in this pass.
- Timelines (case event log) should run right to left, newest first or oldest at the right. Keep charts unmirrored per Material.
- Tailwind v4: use logical utilities (`ms-/me-/ps-/pe-/text-start`), as AGENTS.md already requires. Use `rtl:` variants (for example `rtl:-scale-x-100`) to mirror chevrons and arrows.

### Gaps
- I found no authoritative numeric line-height recommendation for Arabic: the Material language-support page did not render. Saudi DGA's official numeral policy could not be verified. I also could not verify which numeral system Absher or Tawakkalna use.
- Licence and availability of "SST Arabic" (Sony, commercial), 29LT fonts (mostly commercial, some free), Alexandria and Tajawal (both on Google Fonts) were not verified in this pass.

## Q4. Legal-tech design references: what feels premium and trustworthy

### Takeaway
Premium legal-tech design is restrained. It uses a domain-familiar, editorial feel (serif plus warm neutrals, as in Harvey), "invisible" design that doesn't get in the way of thinking, and above all **visible reasoning and citations** so professionals can verify the output. That last point maps directly to Insaf's «مصدر الرقم» on every figure.

### Cited Findings
- Harvey's design principles (Shawn Farsai and Bjørn Rostad, 14 Nov 2025): (1) design with domain awareness, "deeply familiar, yet unmistakably modern"; (2) make the complex feel effortless, "the best design feels invisible"; (3) design with intention, so every choice is deliberate, from hierarchy to motion rhythm. Polish signals credibility. Harvey surfaces reasoning steps and citations so the product is not a black box. The page theme colour is a warm near-black (#1F1D1A) — [Harvey blog](https://www.harvey.ai/blog/how-we-approach-design-at-harvey)
- A community design-token extraction tags Harvey's site as "dark · serif · minimal · warm · monochrome · premium" — [webdesignhot design.md](https://www.webdesignhot.com/design.md/harvey/). Typeface identification: [Fonts In Use – Harvey](https://fontsinuse.com/uses/77027/harvey). The agency case study is at [basement.studio](https://basement.studio/post/from-seed-to-unicorn-how-we-supercharged-harvey-ai)

### Inferences
- Insaf visual identity proposal: a warm off-white "paper" background (not pure #fff), near-black ink text, one deep green primary for actions, and a muted gold rule or seal used only as a motif. Avoid gold for text. Use one Arabic display face for page titles (Thmanyah Serif, or IBM Plex Sans Arabic Bold if licensing is a concern) and IBM Plex Sans Arabic for everything else.
- Motif: the "file" or "dossier" (ملف). Use numbered exhibits («مستند ١»), a stamped seal on verified exports, ruled ledger lines in tables, and tabular numerals for amounts. This gives a distinctive look grounded in the product's purpose, rather than generic SaaS cards.

### Gaps
- Clio, Ironclad and Spellbook design writing was not researched due to the tool-call budget. I found no Saudi or Gulf legal-tech design references.

## Q5. Anti "AI-slop" design: tells and concrete rules

### Takeaway
The recognisable AI-generated look is a combination of Inter everywhere, purple-to-blue gradients, centred heroes with three equal cards, uniform radius and padding, emoji icons, glow and glassmorphism, round fake stats, filler verbs ("empower/unlock"), and missing empty, error and loading states. Fix the typeface first, use colour only semantically, break uniformity on purpose, and design the unhappy paths.

### Cited Findings
- Kosta Canatselis (23 Jul 2026) lists seven tells and fixes. (1) Inter with no type opinion: "Change the font before you change anything else". (2) Purple-blue gradient: "Use colour semantically, not decoratively", and name tokens by function. (3) Generic headlines: write in a real person's voice. (4) Uniform padding, radius and card height: "Break the uniformity on purpose", with the primary element bigger and heavier. (5) Missing empty, loading and error states: "Design the unhappy paths deliberately". (6) Absent or identical motion: micro-interactions only on the primary button and inputs, and "Delete anything that moves purely for decoration". (7) Everything visible at once: use progressive disclosure. He also names the coloured left-edge line on panels as a tell — [Spot the Slop](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)
- Ban list (community UX skill wiki): no default purple-blue gradients, gradient text, glass on every panel, glow, or a single radius everywhere. No Inter for both body and display, Title Case everywhere, or everything centred. No three equal cards or 4×4 identical cards. Use varied column spans (8+4, 9+3). No placeholder names, round stats ("10,000+"), filler verbs, or emoji as icons. Use one SVG icon set with one stroke weight; one primary, one secondary and one tertiary button; cards only for real groupings. Routine motion 100–150 ms, significant motion 200–300 ms, animating transform and opacity only. Use skeletons instead of bare spinners. Hover-only tooltips must also work on focus and tap. Pastel accents must meet 4.5:1 — [Anti AI slop ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list)
- Further catalogues: [Impeccable anti-patterns](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns), [Refero anti-ai-slop](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md), [Built In: AI makes bad design look good enough](https://builtin.com/articles/ai-design-slop-era), [DEV: fixing the AI-generated look](https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh)

### Inferences (concrete rules for Insaf coding agents)
1. No Inter, no purple, no gradients, no glassmorphism, no glow, no emoji in the UI or headings.
2. Radius by role: inputs and buttons 6px, panels 8–10px, tags fully round. Not `rounded-2xl` everywhere.
3. Use tables, not card grids, for events, cases and queues. Right-align text, use tabular numerals for amounts, and write each amount's «مصدر الرقم» in small text beneath it.
4. No fake stats on the landing page («+١٠٬٠٠٠ متدرب»). Every number must be traceable, which AGENTS.md already requires.
5. Write in the voice of a real Saudi lawyer, with no "نُمكّنك" filler. Use specific verbs: «سجّل», «أرفق», «راجع», «صدّر».
6. Each screen needs one dominant action. Secondary actions are text buttons.
7. Every list has a designed empty state (for example «لم تُسجّل أي واقعة بعد — ابدأ بآخر راتب استلمته»), a loading skeleton, and an error state in plain language.

### Gaps
- Most anti-slop sources are practitioner blogs and community wikis, not research. Treat them as consensus taste, not evidence.

## Q6. Behavioural psychology: nudges, fatigue, framing, trauma-informed design, colour semantics

### Takeaway
Build reminders on BIT's EAST principles (Easy, Attractive, Social, Timely). Reminders should offer one-tap logging, be timed to the pay or hour events that matter, and vary in content. Use trauma-informed principles (safety, transparency, choice, control, non-punitive language, a quick exit) for complainants. Traffic-light scores must never rely on colour alone.

### Cited Findings
- BIT's EAST framework ("make a behaviour Easy, Attractive, Social, and Timely") was first published in 2014 and **revised in 2024** — [BIT EAST page](https://www.bi.team/publications/east-four-simple-ways-to-apply-behavioural-insights/); original PDF [BIT-EAST.pdf](https://bi.team/wp-content/uploads/2014/04/BIT-EAST.pdf); summary [The Decision Lab](https://thedecisionlab.com/reference-guide/management/east-framework)
- SAMHSA's six trauma-informed principles: safety; trustworthiness and transparency; peer support; collaboration and mutuality; empowerment, voice and choice; cultural, historical and gender issues. UI recommendations: let users opt in to communications and control reminders, provide undo, use plain language, explain what is happening and why, offer a "quick exit", show warnings before distressing content, use progressive disclosure so users go at their own pace, avoid "harsh commands, blame-based messages and fear-inducing warnings", and use "non-punitive error messages" — [UX Content Collective guide](https://uxcontent.com/a-guide-to-trauma-informed-content-design/)
- Applied case study, heuristics on a social services site: [UXPA Journal](https://uxpajournal.org/?p=6446); background [UX Magazine](https://uxmag.com/articles/trauma-informed-design-understanding-trauma-and-healing)
- GOV.UK: red is reserved for errors only in task statuses — [GOV.UK](https://design-system.service.gov.uk/patterns/complete-multiple-tasks)
- NN/g: prioritise alerts to avoid fatigue — [NN/g](https://www.nngroup.com/videos/alert-fatigue-user-interfaces/)

### Inferences
- Daily nudge design: one notification at most per day, and it should be optional and opt-in (trauma-informed principle of choice). Content should vary («سجّل ساعات اليوم» / «هل استلمت راتب الشهر؟» / «معلومة: ما الفرق بين دليل ومستند؟»). Logging should be one tap (pre-filled «اليوم، ٨ ساعات» with an edit option). Time it to real moments, such as the day after the expected payday and end of the working day. Frame it as empowerment («ملفك يقوى») rather than threat («ستخسر حقك»). Loss framing can raise anxiety and fear, which the trauma-informed guidance warns against. Show a progress streak as file completeness, not as gamified points.
- Learned helplessness (an inference): workers who expect nothing to change don't act. Counter it by showing small, concrete wins ("٣ وقائع موثقة بمستوى «مدعوم بقرينة»") and a clear next step. Insaf never sends anything automatically, so state that explicitly as reassurance: «لن يُرسل شيء لأي جهة دون اختيارك».
- Anonymity and safety cues: a persistent «بياناتك مشفّرة على جهازك» line with a lock icon (true only if M4's crypto is live, per the golden rule), a «خروج سريع» button, and neutral wording (facts, not verdicts, as AGENTS.md requires).
- Traffic-light scores: pair colour with an icon shape (✓ circle, ! triangle, ✕ octagon) and a text label («منخفض/متوسط/مرتفع»). WCAG 1.4.1 says colour must not be the only visual means of conveying information. Use colour-blind-safe hues: green, amber with dark text, and a red that is not pure #f00. Keep evidence levels (including «مدعوم بقرينة») as text badges, not just colours.

### Gaps
- I found no sourced peer-reviewed evidence specific to learned helplessness among exploited migrant or trainee workers and digital tools, nor OECD BI guidance on reminder frequency. The WCAG 1.4.1 URL (https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) was not fetched in this pass but is the canonical source.

## Q7. Supervisor and regulator dashboards (triage, heatmaps, case management, audit trail)

### Takeaway
Base the dashboards on prioritised triage tables rather than KPI card grids. Sort by severity, then age. Use at most three alert levels, with red reserved for real problems. Every row should drill down to source evidence. Show an append-only audit trail ("who saw or changed what, when") as a visible timeline. That supports trust and fits the hash/verify concept.

### Cited Findings
- Equal-urgency alerts cause fatigue. Prioritise so critical items stand out — [NN/g](https://www.nngroup.com/videos/alert-fatigue-user-interfaces/)
- Show status with restraint (few statuses, red only for errors, grey for "cannot start yet") — [GOV.UK](https://design-system.service.gov.uk/patterns/complete-multiple-tasks)
- Surface reasoning and citations so professionals can verify the output — [Harvey](https://www.harvey.ai/blog/how-we-approach-design-at-harvey)
- Charts and graphs should not be mirrored in RTL — [Material](https://m1.material.io/usability/bidirectionality.html)
- Use cards only for real groupings, and favour varied column spans over identical card grids — [ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list)

### Inferences
- Regulator view: a top line with three honest counts, each with its «مصدر الرقم», then a triage table (firm alias, number of trainees, highest flag, oldest open flag age, evidence level mix). A firm × issue-type heatmap uses a single-hue sequential scale with numbers printed in the cells. All data must be fictional and labelled «نموذج افتراضي».
- Supervisor view: "my trainees" table with a hours-versus-limit sparkline, pending confirmations, and a clear «لا يوجد ما يتطلب انتباهك» empty state.
- Audit trail: a reverse-chronological list with actor role, action, timestamp (LTR) and short hash, plus a "verify" link to /verify.
- Scope caution: supervisor and regulator dashboards may fall outside blueprint F1–F9. Per AGENTS.md, anything not built and approved goes on /vision as «رؤية مستقبلية».

### Gaps
- I did not fetch dedicated research on regulator case-management or heatmap design (for example NN/g dashboard articles or Baymard). The recommendations above are inferences from the general sources cited.
