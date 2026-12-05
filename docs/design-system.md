# «إنصاف» design system: «المحضر» (the docket)

> v2, 5 Dec 2026 (approved by BUNYAN). Replaces the "dossier" palette: the old look read as a default template. Token source of truth: FigCraft `insaf-design-system.figcraft` → `insaf-tokens.css` → `app/globals.css`.

Owner: M2. Every frontend agent (M1, M2, M5-console) follows this file. Research and sources: `docs/research/notes/ux_design_psychology.md`.

## 1. The idea

Insaf is a **case file that the trainee owns**. The identity borrows from a lawyer's physical dossier: warm paper, dark ink, ledger tables, a stamped seal, document numbers. It should feel calm, exact and official, like a well-run Saudi government service crossed with a serious law office. It should not look like a startup landing page.

Three words: **هادئ، دقيق، موثوق** (calm, exact, trustworthy).

## 2. Tokens (Tailwind v4 `@theme` in `app/globals.css`)

```css
@theme {
  --font-sans: "IBM Plex Sans Arabic";   /* all UI and body text (DGA-aligned) */
  --font-display: "Markazi Text";        /* titles and clause headings ONLY */
  --font-mono: "IBM Plex Mono";          /* references, hashes, amounts in tables */

  --color-paper: #F1EFE9;  --color-sheet: #FBFAF6;
  --color-rule: #D6D1C4;   --color-rule-soft: #E6E2D8;
  --color-ink: #15171A;    --color-ink-2: #55585A;  --color-ink-3: #6E706D (small print only);
  --color-diwan: #12372A (primary; legacy alias --color-green-ink);  --color-green-wash: #E2EAE4;
  --color-seal: #9C7A2E (decoration only, never text);  --color-seal-wash: #F3ECDB;
  /* evidence and zone colours unchanged */
  --radius-control: 3px;  --radius-sheet: 0;   /* tags stay rounded-full */
}
```

- **Numbers:** Western digits everywhere (`Intl.NumberFormat("ar-SA-u-nu-latn")`), inside `dir="ltr"` spans, with tabular numerals (`font-variant-numeric: tabular-nums`). Never mix digit systems on one screen. Hashes and ids use mono and LTR.
- **Arabic type:** body line-height 1.75, headings 1.35. **No letter-spacing and no uppercase on Arabic.** Body 16px minimum (17px on `/today`), table text 14px minimum.
- **Spacing scale:** 4/8/12/16/24/32/48. The page gutter is 24px on mobile and 48px on desktop.

## 3. Signature elements (what makes it ours)

1. **Document numbers.** Every fact, complaint and decision has a visible reference such as «واقعة 07» or «C-03» (mono, ltr). The file *feels* indexed.
2. **The seal.** A small gold circular seal SVG appears **only** where something is verified: a matching fingerprint, a supervisor-signed report, an intact audit chain. Seeing it means something is proven. Don't use it as decoration elsewhere.
3. **Ledger tables.** Money, hours and queues are tables with hairline rules, right-aligned text, LTR numbers in a fixed column, and «مصدر الرقم» in small text under each figure. Use tables, not card grids.
4. **Evidence chips.** Icon plus label, coloured per evidence level. The same chip appears in the timeline, results, file, complaint and console.
5. **Zone badge.** A shape-coded icon (● green circle / ▲ yellow triangle / ■ red square) plus text («أخضر — بيئة تدريب سليمة») and the score number. Add «مؤقت» when provisional.
6. **Simulation badge.** A dashed outline plus «محاكاة — يتطلب اتفاقية مع …» on every simulated integration. It's honest and consistent.

## 3b. Docket signatures (components in `components/ui/docket.tsx`)

- `DocketHeader`: the «الرقم · التاريخ · المرفقات» triad from Saudi official letters, top of every page.
- `DualDate`: Hijri (Umm al-Qura) + Gregorian, Western digits in both. Pass the date; it never reads the clock.
- `Clause`: section headings numbered «أولًا، ثانيًا». Never "01 / 02".
- `WithMargin`: body + «الهامش». «مصدر الرقم» and evidence chips sit in the margin beside their row.
- Ledger totals: `<tr className="ledger-total">` draws the accounting double rule.
- `SealStamp`: stamps once (260ms) and only where something is proven.
- `Redacted`: names hidden until an authorised opening, which the audit chain logs.
- `Wordmark`: «إنصاف» in Markazi with the brass seal ring. Replaces the file-icon logo.
- Paper grain is an inline SVG noise on `body` (no request). Motion budget: seal stamp 260ms, ledger ink-in 160ms, drawer 240ms, hover 120ms. No count-ups, no parallax, no loops.

## 4. Layout and patterns (from GOV.UK and NN/g, adapted)

- **One thing per page** for any multi-step input (setup, payday declaration, complaint). Show a step count («الخطوة ٢ من ٤») and a **«راجع قبل التأكيد»** review page before every confirm.
- **One dominant action per screen.** Everything else is a text button. Keep the number of button variants at three: primary, secondary and text.
- **Task list** for case setup: «بيانات التدريب» · «الأجر والعقد» · «خطة التدريب» · «الأدلة». Statuses: «مكتمل» / «غير مكتمل» / «قيد التنفيذ».
- **Console** (admin/supervisor): lead with the triage table, sorted by severity and then age, not a wall of KPI cards. At most 3 alert levels. Only the top level gets a count badge. Every row opens its evidence. History is always visible.
- **Mobile first** for `/today` and the inspector form. They are used on phones on site. Touch targets are at least 44px.
- **States:** every list has a designed **empty** state with a next step («لم تسجّل حضور اليوم بعد — يبدأ يومك من هنا»), a **loading** skeleton (not a bare spinner) and an **error** state in plain Arabic that says what to do.
- **Motion:** 120ms for hovers and presses, 240ms for drawers and banners, transform and opacity only. Respect `prefers-reduced-motion`.
- **RTL:** logical classes only (`ms/me/ps/pe/start/end`). Mirror arrows, chevrons and progress bars (they fill right to left). **Don't mirror** charts, clocks, media controls or numbers.

## 5. Voice and copy (trauma-informed, empowering)

- Write like a calm Saudi lawyer friend, with short sentences and specific verbs: «سجّل»، «أرفق»، «راجع»، «أكّد»، «صدّر».
- **Facts, not verdicts.** Write «المتبقي الموثّق 1,000 أقل من المسجّل 4,000», never «المكتب خالف».
- **Empower, don't frighten.** Write «ملفك يقوى كل يوم», never «ستخسر حقك».
- **Reassure on control** wherever the trainee shares anything: «لن يُرسل شيء لأي جهة دون قرارك».
- **Integrity alerts** (Fahd) are neutral and forward-looking: «أسبوع دون الحد الأدنى للتدريب — أكمل ساعاتك ليُحتسب تدريبك كاملًا».
- **Errors** are non-punitive: «لم نتمكن من قراءة الصورة. جرّب صورة أوضح أو أدخل المبلغ يدويًا».
- **Every legal ref** carries «قد تنطبق — تحتاج مراجعة قانونية».
- Provide a **quick exit** «خروج سريع» (top corner, goes to `/`) on the complaint and help pages.

## 6. Daily nudge rules (EAST + trauma-informed)

- At most **one** reminder card a day. It is opt-in, can be dismissed, and its content changes each day (`tipFor`).
- Tie it to a real moment: check-in in the morning, the report in the evening, the payday banner on payday.
- Each card has a one-tap action. Show progress as *file completeness*, not points or streak fire.
- Show small concrete wins («٣ وقائع موثّقة هذا الشهر») to counter learned helplessness.

## 7. Anti AI-slop rules (hard bans; reviewers reject PRs that break them)

1. No Inter, no purple, **no gradients**, no glassmorphism, no glow, no gradient text.
2. **No emoji** in the UI or headings. Use one SVG icon set (lucide-style, 1.5px stroke) drawn inline, with no new dependency unless M6 approves one.
3. No hero with three equal feature cards. Vary column spans (8+4, 9+3).
4. No fake or round stats («+10,000 متدرب»). Every number on screen traces to a source. Survey numbers are labelled «n=7».
5. No filler verbs («نُمكّنك»، «ثورة»، «بسهولة تامة»).
6. No uniform `rounded-2xl` or `shadow-xl` everywhere. Shadows: one subtle elevation for drawers only.
7. No coloured left-border "accent" panels as decoration.
8. No hover-only information. Tooltips must also work on focus and tap.
9. Pass contrast at 4.5:1 for text. Gold is never text.

## 8. Accessibility checklist (per PR)

- Every input has a visible label (placeholder text is not a label). Errors are linked with `aria-describedby`.
- Status is never shown by colour alone.
- Keyboard: every action is reachable, focus is visible (2px green-ink ring), and drawers trap focus and close on Esc.
- `lang="ar" dir="rtl"` stays on `<html>`. LTR islands use `dir="ltr"`.

## 9. References
- [DGA Platforms Code](https://design.dga.gov.sa)
- [GOV.UK Design System](https://design-system.service.gov.uk)
- [NN/g on alert fatigue](https://www.nngroup.com/videos/alert-fatigue-user-interfaces/)
- [BIT EAST framework](https://www.bi.team/publications/east-four-simple-ways-to-apply-behavioural-insights/)
- [Trauma-informed content design](https://uxcontent.com/a-guide-to-trauma-informed-content-design/)
- [Material bidirectionality](https://m1.material.io/usability/bidirectionality.html)
- [Spot the Slop](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)
- [Harvey design principles](https://www.harvey.ai) (domain familiarity, visible reasoning and citations)
