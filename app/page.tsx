import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { BrickBar, Chip, Mark, Wordmark } from "@/components/ui";

const STAGES = [
  {
    n: "1", title: "فرصة", lead: "مقعد تدريب بشروط معلنة قبل المقابلة.",
    points: ["سجل مهني موحّد تبحث فيه المكاتب دون إعلان وظيفة", "دورة مطابقة كل ربع سنة بقائمة ترتيب سرية", "إكمال التدريب النظري المطلوب للرخصة أثناء البحث"],
  },
  {
    n: "2", title: "تدريب", lead: "سنة أولى في كل أنواع القضايا، وسنة ثانية في تخصص يختاره المتدرب.",
    points: ["ما لا يتعامل معه المكتب تسنده الهيئة لمكتب آخر بتدريب تكميلي", "تقرير شهري يعتمده المشرف", "مطابقة الجلسات مع سجلات ناجز"],
  },
  {
    n: "3", title: "رخصة", lead: "كل متطلبات الرخصة في قائمة واحدة.",
    points: ["حالة كل متطلب ومصدره", "ملف جاهز لطلب الرخصة عبر ناجز", "متابعة الاعتماد والإصدار من المكان نفسه"],
  },
];

const ROLES = [
  { who: "المتدرب", what: "يعرف خطوته التالية دائمًا: مقعد يناسبه، مهمة في خطته، تقرير هذا الشهر، وما تبقّى للرخصة." },
  { who: "المكتب والمشرف", what: "يجد متدربًا جاهزًا من السجل دون إعلان، ويسند المهام من الخطة، ويعتمد التقرير في دقيقة." },
  { who: "الهيئة", what: "ترى التدريب كما يحدث: تقارير متحقق منها، وتصعيد بقاعدة واضحة، وزيارات ميدانية بحسب المخاطر، ودورة مطابقة تشرف عليها." },
];

const SOURCES = ["ناجز", "وزارة العدل", "الهيئة السعودية للمحامين", "مركز التدريب العدلي", "قوى", "التأمينات الاجتماعية", "مُدد", "موثّق"];

const PASSPORT = [
  { t: "تسجيل المتدرب لدى المشرف", s: "ناجز", done: true },
  { t: "خطة تدريب معتمدة", s: "الهيئة", done: true },
  { t: "التقارير الشهرية المعتمدة", s: "بُنيان", done: true },
  { t: "التأسيس الشامل في السنة الأولى", s: "الهيئة", done: false },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-surface">
      <div className="h-1 bg-primary" />
      <header className="border-b border-line">
        <div className="gutter flex h-16 items-center justify-between gap-4">
          <Wordmark />
          <nav aria-label="الصفحة الرئيسية" className="hidden items-center gap-6 text-[15px] font-semibold text-ink-2 md:flex">
            <a href="#how" className="hover:text-ink">كيف يعمل</a>
            <a href="#who" className="hover:text-ink">لمن</a>
            <a href="#sources" className="hover:text-ink">الجهات المرتبطة</a>
            <a href="#next" className="hover:text-ink">الخطة المستقبلية</a>
          </nav>
          <Link href="/login" className="btn btn-primary">الدخول</Link>
        </div>
      </header>

      <main>
        <section className="gutter grid items-center gap-10 py-12 md:grid-cols-[1.15fr_1fr] md:py-20">
          <div>
            <p className="eyebrow text-primary">بإشراف الهيئة السعودية للمحامين</p>
            <h1 className="mt-3 text-[34px] font-bold leading-[1.2] sm:text-[44px]">من التخرّج إلى الرخصة،<br />في مكان واحد.</h1>
            <p className="mt-4 max-w-xl text-[18px] text-ink-2">
              ابحث عن مقعد تدريب بشروط معلنة، وتدرّب وفق خطة معتمدة، وارفع تقريرك الشهري، وتابع رخصتك مع ناجز ووزارة العدل من حساب واحد.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/login" className="btn btn-primary">الدخول عبر النفاذ الوطني <ArrowLeft size={18} aria-hidden="true" /></Link>
              <a href="#how" className="btn btn-secondary">كيف يعمل بُنيان</a>
            </div>
          </div>

          <figure className="card bg-bg p-5 sm:p-6" aria-label="مثال على صفحة الرخصة">
            <div className="flex items-center justify-between">
              <p className="font-bold">جواز الرخصة</p>
              <Chip tone="primary">6 من 9</Chip>
            </div>
            <div className="mt-4"><BrickBar done={6} total={9} courses={2} label="6 من 9 متطلبات مكتملة" /></div>
            <ul className="mt-5 divide-y divide-line rounded-ui border border-line bg-surface">
              {PASSPORT.map((p) => (
                <li key={p.t} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span>
                    <span className="block text-[15px] font-semibold">{p.t}</span>
                    <span className="text-[13px] text-ink-3">المصدر: {p.s}</span>
                  </span>
                  {p.done ? <Chip tone="ok"><Check size={14} aria-hidden="true" /> مكتمل</Chip> : <Chip tone="warn">4 من 5 أنواع</Chip>}
                </li>
              ))}
            </ul>
          </figure>
        </section>

        <section id="how" className="border-y border-line bg-bg py-14">
          <div className="gutter">
            <h2 className="text-[26px] font-bold">ثلاث مراحل، مسار واحد</h2>
            <p className="mt-1 max-w-2xl text-ink-2">المتدرب لا يتنازل عن حقه لأن النظام ضعيف، بل لأنه لا يملك بديلًا. بُنيان يوسّع الفرص، ويسرّع التأهيل، ويجعل الإشراف حقيقيًا.</p>
            <ol className="mt-8 grid gap-px overflow-hidden rounded-ui border border-line bg-line md:grid-cols-3">
              {STAGES.map((s) => (
                <li key={s.n} className="bg-surface p-6">
                  <div className="flex items-center gap-3">
                    <span className="num grid size-9 place-items-center rounded-[3px] bg-brick text-[15px] font-bold text-white">{s.n}</span>
                    <h3 className="text-[20px] font-bold">{s.title}</h3>
                  </div>
                  <p className="mt-3 font-semibold">{s.lead}</p>
                  <ul className="mt-3 space-y-2 text-ink-2">
                    {s.points.map((p) => <li key={p} className="flex gap-2"><Check size={18} className="mt-1 shrink-0 text-primary" aria-hidden="true" />{p}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="who" className="gutter py-14">
          <h2 className="text-[26px] font-bold">لكل طرف ما يحتاجه</h2>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {ROLES.map((r) => (
              <div key={r.who} className="grid gap-1 py-5 md:grid-cols-[200px_1fr] md:gap-8">
                <dt className="text-[18px] font-bold">{r.who}</dt>
                <dd className="text-[17px] text-ink-2">{r.what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="sources" className="bg-primary py-12 text-white">
          <div className="gutter">
            <h2 className="text-[22px] font-bold">الجهات المرتبطة</h2>
            <p className="mt-1 text-white/80">كل جهة تمسّ رحلة الرخصة، بأقل قدر من البيانات اللازم.</p>
            <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[17px] font-semibold">
              {SOURCES.map((s) => <li key={s} className="flex items-center gap-2"><span className="size-2 rounded-[1px] bg-brick-wash" aria-hidden="true" />{s}</li>)}
            </ul>
          </div>
        </section>

        <section id="next" className="gutter py-14">
          <h2 className="text-[26px] font-bold">الخطة المستقبلية</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            <li className="card p-5 md:row-span-2">
              <p className="eyebrow text-brick">المكافأة التدريبية</p>
              <p className="mt-2 text-[18px] font-bold">صرف المكافأة من الهيئة مباشرة إلى المتدرب عبر مُدد</p>
              <p className="mt-2 text-ink-2">حين لا يمرّ أجر المتدرب عبر المكتب، لا يملك أحد ورقة ضغط عليه. نقترح نموذجًا مشابهًا لبرامج الدعم الوطنية للتدريب.</p>
            </li>
            <li className="card p-5"><p className="font-bold">برامج التعاون الجامعي ضمن دورة المطابقة</p><p className="mt-1 text-ink-2">مسار واحد من مقاعد الجامعة إلى الرخصة.</p></li>
            <li className="card p-5"><p className="font-bold">شارة «جهة تدريب معتمدة»</p><p className="mt-1 text-ink-2">مبنية على بيانات متحقق منها، مع أولوية في المطابقة.</p></li>
          </ul>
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
