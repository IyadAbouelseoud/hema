import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft, Building2, Check, GraduationCap, Landmark, ShieldCheck } from "lucide-react";
import { BrickBar, Chip, Mark } from "@/components/ui";
import { LandingHeader } from "@/components/landing-header";

const STAGES = [
  {
    n: "01", title: "فرصة", lead: "مقعد تدريب بشروط معلنة قبل المقابلة.",
    points: ["سجل مهني موحّد تبحث فيه المكاتب دون إعلان وظيفة", "دورة مطابقة كل ربع سنة بقائمة ترتيب سرية", "إكمال التدريب النظري المطلوب للرخصة أثناء البحث"],
  },
  {
    n: "02", title: "تدريب", lead: "سنة أولى في كل أنواع القضايا، وسنة ثانية في تخصص يختاره المتدرب.",
    points: ["ما لا يتعامل معه المكتب يحضره المتدرب لدى مكتب مضيف باتفاقية ثلاثية تعتمدها الهيئة", "تقرير شهري يعتمده المشرف", "مطابقة الجلسات مع سجلات ناجز"],
  },
  {
    n: "03", title: "رخصة", lead: "كل متطلبات الرخصة في قائمة واحدة.",
    points: ["حالة كل متطلب ومصدره", "ملف جاهز لطلب الرخصة عبر ناجز", "متابعة الاعتماد والإصدار من المكان نفسه"],
  },
];

const ROLES = [
  { who: "المتدرب", icon: GraduationCap, rule: "bg-primary", what: "يعرف خطوته التالية دائمًا: مقعد يناسبه، مهمة في خطته، تقرير هذا الشهر، وما تبقّى للرخصة." },
  { who: "المكتب والمشرف", icon: Building2, rule: "bg-ink", what: "يجد متدربًا جاهزًا من السجل دون إعلان، ويسند المهام من الخطة، ويعتمد التقرير في دقيقة." },
  { who: "الهيئة", icon: Landmark, rule: "bg-brick", what: "ترى التدريب كما يحدث: تقارير متحقق منها، وتصعيد بقاعدة واضحة، ودورة مطابقة تشرف عليها." },
  { who: "المفتش الميداني", icon: ShieldCheck, rule: "bg-info", what: "يزور المكاتب بحسب المخاطر، ويعبّئ قائمة التحقق من هاتفه، ويُحدَّث سجل المكتب فور الحفظ." },
];

const SOURCES = ["ناجز", "وزارة العدل", "الهيئة السعودية للمحامين", "مركز التدريب العدلي", "قوى", "التأمينات الاجتماعية", "مُدد", "موثّق"];

const PASSPORT = [
  { t: "تسجيل المتدرب لدى المشرف", s: "ناجز", done: true },
  { t: "خطة تدريب معتمدة", s: "الهيئة", done: true },
  { t: "التقارير الشهرية المعتمدة", s: "بُنيان", done: true },
  { t: "التأسيس الشامل في السنة الأولى", s: "الهيئة", done: false },
];

const d = (n: number) => ({ "--d": n }) as CSSProperties;

export default function Landing() {
  return (
    <div className="min-h-screen bg-surface">
      <div className="h-[3px] bg-primary" />
      <LandingHeader />

      <main>
        <section className="relative overflow-hidden">
          <div className="brick-pattern absolute inset-0 -z-0 [mask-image:linear-gradient(to_bottom,#000_20%,transparent_85%)]" aria-hidden="true" />
          <div className="gutter relative grid items-center gap-12 pb-16 pt-12 md:grid-cols-[1.1fr_1fr] md:pb-24 md:pt-20">
            <div className="page-enter">
              <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-[13px] font-semibold text-primary shadow-[var(--shadow-1)] ring-1 ring-line">
                <span className="size-1.5 rounded-full bg-brick" aria-hidden="true" /> بإشراف الهيئة السعودية للمحامين
              </p>
              <h1 className="mt-5 text-[38px] font-bold leading-[1.15] tracking-tight sm:text-[54px]">
                من التخرّج إلى الرخصة،<br /><span className="text-primary">في مكان واحد.</span>
              </h1>
              <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-ink-2">
                ابحث عن مقعد تدريب بشروط معلنة، وتدرّب وفق خطة معتمدة، وارفع تقريرك الشهري، وتابع رخصتك مع ناجز ووزارة العدل من حساب واحد.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/login" className="btn btn-primary h-12 px-5">الدخول عبر النفاذ الوطني <ArrowLeft size={18} aria-hidden="true" /></Link>
                <a href="#how" className="btn btn-secondary h-12 px-5">كيف يعمل بُنيان</a>
              </div>
            </div>

            <figure className="relative fade-in md:mb-8" aria-label="صفحة الرخصة كما يراها المتدرب">
              <div className="absolute -bottom-3 inset-x-6 h-full rounded-[14px] border border-line bg-surface/70 shadow-[var(--shadow-1)]" aria-hidden="true" />
              <div className="card relative p-5 shadow-[var(--shadow-pop)] sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[13px] font-semibold text-ink-3">بوابة المتدرب</p>
                    <p className="text-[18px] font-bold tracking-tight">جواز الرخصة</p>
                  </div>
                  <Chip tone="primary"><span className="num">6</span> من <span className="num">9</span></Chip>
                </div>
                <div className="mt-5"><BrickBar done={6} total={9} courses={2} label="6 من 9 متطلبات مكتملة" /></div>
                <ul className="mt-5 divide-y divide-line-soft overflow-hidden rounded-[10px] border border-line">
                  {PASSPORT.map((p, i) => (
                    <li key={p.t} className="flex items-center justify-between gap-3 bg-surface px-4 py-3 [animation:rise_520ms_var(--ease-out)_both]" style={{ animationDelay: `${500 + i * 90}ms` }}>
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold">{p.t}</span>
                        <span className="text-[13px] text-ink-3">المصدر: {p.s}</span>
                      </span>
                      {p.done ? <Chip tone="ok" dot={false}><Check size={14} aria-hidden="true" /> مكتمل</Chip> : <Chip tone="warn"><span className="num">4</span> من <span className="num">5</span> أنواع</Chip>}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="absolute -bottom-12 -start-4 hidden rounded-[12px] border border-line bg-surface px-4 py-3 shadow-[var(--shadow-pop)] [animation:rise_600ms_var(--ease-out)_1000ms_both] sm:block">
                <p className="text-[12px] font-semibold text-ink-3">تحقق ناجز · جلسة عمالية</p>
                <p className="mt-0.5 flex items-center gap-2 text-[14px] font-bold"><span className="num" dir="ltr">JD-4471-21310</span><Chip tone="ok">حضور مؤكَّد</Chip></p>
              </div>
            </figure>
          </div>
        </section>

        <section id="sources" className="border-y border-line bg-bg py-6" aria-labelledby="sources-h">
          <div className="gutter flex flex-col gap-4 md:flex-row md:items-center md:gap-8">
            <h2 id="sources-h" className="shrink-0 text-[14px] font-semibold text-ink-2">مرتبط بالجهات التي تمسّ رحلة الرخصة</h2>
            <div className="marquee-wrap relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_left,transparent,#000_10%,#000_90%,transparent)]">
              <ul className="marquee flex w-max gap-10 text-[16px] font-semibold text-ink-2">
                {[...SOURCES, ...SOURCES].map((s, i) => (
                  <li key={i} aria-hidden={i >= SOURCES.length || undefined} className="flex items-center gap-2 whitespace-nowrap">
                    <span className="size-2 rounded-[2px] bg-brick/70" aria-hidden="true" />{s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="how" className="py-16 md:py-24">
          <div className="gutter">
            <div className="max-w-2xl" data-reveal>
              <p className="eyebrow text-brick">المسار</p>
              <h2 className="mt-2 text-[30px] font-bold tracking-tight sm:text-[36px]">ثلاث مراحل، مسار واحد</h2>
              <p className="mt-3 text-[17px] text-ink-2">المتدرب لا يتنازل عن حقه لأن النظام ضعيف، بل لأنه لا يملك بديلًا. بُنيان يوسّع الفرص، ويسرّع التأهيل، ويجعل الإشراف حقيقيًا.</p>
            </div>
            <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              <span className="absolute inset-x-0 top-[22px] hidden h-px bg-line md:block" aria-hidden="true" />
              {STAGES.map((s, i) => (
                <li key={s.n} className="relative" data-reveal style={d(i)}>
                  <span className="num relative grid size-11 place-items-center rounded-[6px] bg-brick text-[15px] font-bold text-white shadow-[0_0_0_6px_var(--color-surface)]">{s.n}</span>
                  <h3 className="mt-5 text-[22px] font-bold tracking-tight">{s.title}</h3>
                  <p className="mt-2 font-semibold">{s.lead}</p>
                  <ul className="mt-4 space-y-2.5 text-ink-2">
                    {s.points.map((p) => <li key={p} className="flex gap-2"><Check size={18} className="mt-1 shrink-0 text-primary" aria-hidden="true" />{p}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="who" className="border-t border-line bg-bg py-16 md:py-24">
          <div className="gutter">
            <div className="max-w-2xl" data-reveal>
              <p className="eyebrow text-brick">بوابات بُنيان</p>
              <h2 className="mt-2 text-[30px] font-bold tracking-tight sm:text-[36px]">لكل طرف ما يحتاجه، من البيانات نفسها</h2>
            </div>
            <ul className="mt-10 grid gap-3 sm:grid-cols-2">
              {ROLES.map((r, i) => (
                <li key={r.who} className="card relative overflow-hidden p-6" data-reveal style={d(i)}>
                  <span className={`absolute inset-y-0 start-0 w-[3px] ${r.rule}`} aria-hidden="true" />
                  <r.icon size={22} strokeWidth={1.75} className="text-ink-2" aria-hidden="true" />
                  <p className="mt-4 text-[19px] font-bold tracking-tight">{r.who}</p>
                  <p className="mt-1.5 text-[16px] text-ink-2">{r.what}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="py-16 md:py-20">
          <div className="gutter">
            <div className="hero-card flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10" data-reveal>
              <div>
                <p className="text-[26px] font-bold tracking-tight sm:text-[30px]">ابدأ رحلتك إلى الرخصة</p>
                <p className="mt-2 max-w-xl text-white/75">حساب واحد بالنفاذ الوطني يجمع مقعدك، وخطتك، وتقاريرك، ومتطلبات رخصتك.</p>
              </div>
              <Link href="/login" className="btn btn-light h-12 px-5">الدخول عبر النفاذ الوطني <ArrowLeft size={18} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-bg">
        <div className="gutter flex flex-wrap items-center justify-between gap-4 py-8 text-[14px] text-ink-2">
          <span className="flex items-center gap-2"><Mark size={20} /> بُنيان — منصة مقترحة بإشراف الهيئة السعودية للمحامين</span>
          <span>كالبنيان المرصوص يشدّ بعضه بعضًا</span>
        </div>
      </footer>
    </div>
  );
}
