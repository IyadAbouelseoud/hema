# Bunyan UX and design plan (v3, 6 Dec 2026)

Mandatory for every screen. Replaces `docs/design-system.md` («المحضر»), which was removed with the pivot.

The old build had one big UX failure: **people got lost across portals and could not tell what a page was for.** This plan fixes that first, then sets the look.

---

## Part A. Who we design for

- **A 23-year-old graduate on a phone**, between other apps, reading for 8 seconds before deciding to stay. Arabic first, comfortable with Najiz, Tawakkalna and Qiwa, impatient with anything that feels like paperwork.
- **A busy supervising lawyer**, on a laptop between hearings, who wants to approve a report in under a minute.
- **An authority reviewer** working a queue for hours, who needs density and no surprises.
- **A field inspector** standing in an office lobby with a phone in one hand.

Design target: every screen answers three questions in under five seconds: **Where am I? What is this for? What do I do next?**

## Part B. What we take from government apps (and what we do better)

| App | What works (we keep the feel) | What hurts (we fix) |
|---|---|---|
| **Najiz** (MoJ) | Services grouped into "packages"; clear request numbers; formal, trusted tone; SMS confirmation for every request. | Long service catalogue, user must know the service name; deep menus; status hidden inside request lists. → Bunyan shows **the next step**, not a catalogue. |
| **Qiwa** (HRSD) | Dashboard cards with a status and one action; "switch establishment" for multi-role users; contract states are explicit. | Many cards of equal weight; jargon labels. → One **primary** card, the rest secondary; plain words. |
| **Mudad** | Payment status per month, clear compliance indicators. | Table-heavy, little guidance. → Month cards with a plain status sentence. |
| **Justice Training Center** | Course catalogue with hours and fees. | Hard to see what counts toward what. → Every module shows **«يُحتسب في: …»**. |
| **Muwathiq / Mu'een** | Single-purpose flows. | Separate logins and places. → One sign-in, one passport that links every source. |
| **DGA Unified Design System** (Platforms Code) | Common Saudi government look: IBM Plex Sans Arabic, green primary, consistent headers. | Verify specifics at design.dga.gov.sa. → We stay in the same family (font, calm green, white surfaces) so the authority could adopt Bunyan, and add one signature of our own. |

**Takeaway:** Bunyan should look like it belongs next to Najiz and Qiwa on a citizen's phone, then beat them on clarity.

## Part C. Navigation: the plan that fixes "I got lost"

1. **One app, one sign-in, one shell.** Every portal uses the same `PortalShell`. Layout never changes between portals; only the content and the portal name change.
2. **"You are here" is always visible.** The header shows the portal plate (for example «بوابة المتدرب») with the account name, and a coloured top rule unique to the portal:
   - Trainee: green `--primary` · Office: ink `--ink` · Authority: brick `--brick` · Inspector: info blue `--info`.
3. **Max five destinations per portal.** Bottom tab bar on mobile (≤ 640 px), right-side rail on desktop. Labels are nouns the user already uses; each has an icon and text (never icon only).

   | Trainee | Office | Authority | Inspector |
   |---|---|---|---|
   | الرئيسية | الرئيسية | نظرة عامة | زيارات اليوم |
   | الفرص | المتدربون | التقارير والتحقق | الزيارات السابقة |
   | التقرير الشهري | البحث في السجل | التأسيس الشامل | |
   | الرخصة | المقاعد والخطط | التصعيد والتفتيش | |
   | ملفي | | المطابقة | |

4. **Every page starts with the same header:** title as a task or a place («تقرير نوفمبر»), one sentence on what it is for, and at most one primary button. Nested pages show a back link with the parent's name («→ التقرير الشهري»).
5. **Home = next action.** Each portal home opens with one large "next step" card, then status, then everything else. No feature tour.
6. **Switching accounts** lives in the account menu (like Qiwa's "switch establishment"), never in the page body. Switching lands on that portal's home.
7. **Status words are the same everywhere.** One `Chip` per status, same words in every portal. A status never changes name between the trainee and the authority.
8. **Jargon gets a one-line explanation the first time** (info icon with a tooltip / bottom sheet): «المطابقة», «حضور مؤكَّد», «جواز الرخصة», «يُحتسب في الخطة».
9. **Empty states teach:** what will appear here, why it matters, the one action that fills it.
10. **No dead ends:** every success state names what happens next and who acts («أُرسل التقرير إلى المشرف. ستصلك نتيجة الاعتماد هنا.»).

## Part D. Psychology, used honestly

| Principle | Where we use it |
|---|---|
| **Goal-gradient effect** (people speed up near a goal) | Brick bar on the trainee home and passport: "6 of 9 courses laid". |
| **Zeigarnik effect** (unfinished tasks stay in mind) | The next-step card names the one unfinished item, never a list of ten. |
| **Hick's law** (more choices, slower decisions) | One primary action per screen; ≤ 5 nav items. |
| **Chunking** (Miller) | The monthly report is 3 short steps: tasks → sessions → gaps & send. |
| **Recognition over recall** | Plan items are picked from a list; Najiz references are suggested, not typed from memory. |
| **Loss framing, gently** | «تبقّى ٣ أيام لرفع تقرير نوفمبر» rather than alarming red banners. |
| **Social proof, real only** | Seat cards show verified facts («٩٢٪ من تقارير هذا المكتب في وقتها»), never fake reviews. |
| **Peak-end rule** | Submitting a report or completing a passport item ends on a calm, specific confirmation with the brick laid. |

| **Endowed progress** (7 Dec) | Readiness ring and licence stepper start from what the record already proves, so the first step is never zero. |
| **Von Restorff** (7 Dec) | One brick `btn-accent` per screen for the decisive act (run the match, issue the licence certificate); everything else is primary/secondary. |
| **Peak-end** (7 Dec) | The licence journey ends on a deep card with the licence number, dates and QR, not a toast. |
| **Tile-grid cartogram** (7 Dec) | Capacity map: equal tiles per region so small regions stay readable; colour ramp shows seekers per seat or hidden capacity. |

Never: dark patterns, fake urgency, streaks that shame, confetti.

## Part E. The look

**Concept: «المدماك» (the course of bricks).** Bunyan means a building; in the hadith «كالبنيان المرصوص» it is a structure where each part holds the next. The product shows progress as bricks laid in courses: each completed requirement, report or module lays one brick. It is our one signature. Everything else is quiet, crisp and governmental.

### Tokens (implemented in `app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F4F5F3` | App background (cool, not cream) |
| `--surface` | `#FFFFFF` | Cards, sheets |
| `--line` | `#DDE2DE` | Borders, dividers |
| `--ink` | `#101814` | Primary text |
| `--ink-2` | `#4A5550` | Secondary text (≥ 7:1 on white) |
| `--ink-3` | `#6B7570` | Captions only (≥ 4.5:1) |
| `--primary` | `#0A5C45` | Primary actions, trainee portal, links |
| `--primary-wash` | `#E4EFEA` | Selected rows, primary chips |
| `--brick` | `#A6532A` | The signature brick, authority portal rule. Never body text. |
| `--brick-wash` | `#F6E8DE` | Brick backgrounds |
| `--ok` `#1C7C4A` · `--warn` `#8F5B00` · `--risk` `#B42318` · `--info` `#1D4E89` | | Status only, always with a word |

- **Type:** IBM Plex Sans Arabic only (DGA family), weights 400/500/600/700. Scale: 13 caption · 15 body (mobile 16) · 18 lead · 22 section · 28 page title · 40 landing display. Line height 1.7 body, 1.3 headings. Western digits, tabular in tables.
- **Shape:** radius 8 px for controls, 12 px for cards, 999 px for chips. Bricks are 3 px radius.
- **Space:** 4 px grid. Card padding 16 (mobile) / 20 (desktop). Section gap 24 / 32.
- **Elevation:** hairline border plus a soft shadow (`--shadow-1`) on cards; `--shadow-2` on hover for clickable cards; `--shadow-pop` for menus. The deep surface (`--deep` #0B2A21, `.hero-card` / `NextStep`) is used once per page for the next step and carries the one primary action (white `btn-light`). No glows, no glass.
- **Icons:** one set (lucide), 20 px, 1.75 stroke, always with a text label in navigation.
- **Motion:** easing `--ease-out` cubic-bezier(0.22,1,0.36,1). Press: buttons scale 0.97, clickable cards 0.99, tabs 0.9 on the icon. Pages rise in (520 ms, children staggered 50 ms). Sections reveal on scroll (`data-reveal`, armed by `RevealRoot`, never hidden without JS). Bricks lay one by one (45 ms apart), progress bars grow from the start edge, stats count up. Nav has one indicator that glides to the active item. Skeletons, not spinners. Everything is off under `prefers-reduced-motion`.
- **Touch targets:** ≥ 44 px. Focus ring 2 px `--primary`, offset 2.

- **Added 7 Dec:** `sand`, `gold`, `mint` tokens; `.panel-deep` (deep surface with the star lattice), `.card-sand`, `.card-edge` (status edge via `--edge`); buttons `.btn-lg`, `.btn-accent`, `.btn-soft`, `.btn-icon`; `.seg` segmented control, `.tabs`, `.pick` selectable chips. Components: `IconBadge`, `Toggle`, `Avatar`, `Ring`, `Stepper` (components/ui), `DeadlineChip`, `TimeBar`, `WeekStrip` (components/deadlines), `Hero` (landing constellation of sources), `CapacityMap`, `Dossier`.

### Anti-slop rules (any one of these fails review)
1. No gradient blobs, glass cards, glows, or decorative 3D.
2. No hero with three equal feature cards and generic icons.
3. No emoji in UI. No exclamation marks in UI copy.
4. No invented stats on the landing page. Every number comes from the research brief or the live data.
5. No "AI sparkle" icon; AI help is labelled in words («اقتراح آلي — يحتاج تأكيدك»).
6. No lorem ipsum, no "John Doe" names, no "demo" wording, no persona labels.
7. Not everything centred. Right-aligned (RTL start) layouts with a clear reading line.
8. Same component for the same job everywhere (one Chip, one Card, one PageHeader).

### Voice
Arabic, short, direct, respectful. Verbs first on buttons («ارفع التقرير», «ادعُ للمقابلة»). Second person for the trainee. Never accusatory: the authority sees «تحتاج مراجعة», not «مخالفة». Legal references say «وفق المادة ٣٤ من اللائحة التنفيذية لنظام المحاماة» in small text under the fact.

## Part F. Key screens (wire descriptions)

1. **Landing:** header (wordmark, «الدخول»). Hero: one sentence «من التخرّج إلى الرخصة، في مكان واحد», sub-line naming the هيئة, the brick motif as the visual. Then three numbered stages (فرصة → تدريب → رخصة) as a horizontal course, each with what Bunyan does there. Then «مصادر مرتبطة» as a plain text row of entity names (no logos). Then the four portals, then one closing call to action. No future-plan section: future ideas are pitch-only. Footer.
2. **Sign-in:** a single card «الدخول عبر النفاذ الوطني الموحد», then an account chooser listing the user's accounts by role with portal plates.
3. **Trainee home:** next-step card → brick bar (licence progress, 8 courses) → this month (report status, sessions verified) → opportunities strip (if graduate) or plan progress (if training).
4. **Monthly report:** 3-step stepper; sessions show the Najiz check badge inline after entry; gaps step shows recommended modules with «يُحتسب في: بند ٤ — القضايا العمالية».
5. **Licence passport:** list of requirements, each row: title, source tag, status chip, action. Sticky bottom bar «قدّم طلب الرخصة» disabled with reason until complete.
6. **Office registry search:** filters as chips at top; result cards: name, city, readiness bricks, courses, availability, «ادعُ للمقابلة».
7. **Authority overview:** 4 stat tiles (with source line), escalation list, verification mix bar, scheduled inspections. Dense tables on desktop, stacked cards on mobile.
8. **Inspector visit:** full-width mobile; office card, reason for visit, checklist with yes/no/note, «أرسل النتيجة».

## Part G. Review checklist (run before each PR)
- [ ] Portal plate and coloured top rule visible; I know where I am.
- [ ] Page header has a title, one-line purpose, ≤ 1 primary action.
- [ ] Works at 375 px with no horizontal scroll; tab bar ≤ 5 items.
- [ ] Every status uses the shared `Chip` and wording.
- [ ] Every number has a source line or tooltip.
- [ ] No banned words or anti-slop patterns.
- [ ] Contrast ≥ 4.5:1 for text; targets ≥ 44 px; focus visible.
