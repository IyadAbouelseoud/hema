import Link from "next/link";
import {
  ArrowLeft, BadgeCheck, Briefcase, Building2, ClipboardCheck, FileText, Gavel, GraduationCap, Landmark,
  MapPinned, Search, ShieldCheck, Shuffle, type LucideIcon,
} from "lucide-react";
import { Mark } from "@/components/ui";
import { LandingHeader } from "@/components/landing-header";

const PORTALS: { who: string; icon: LucideIcon; href: string }[] = [
  { who: "متدرب أو خريج", icon: GraduationCap, href: "/login?next=/trainee" },
  { who: "مكتب ومشرف", icon: Building2, href: "/login?next=/office" },
  { who: "موظف الهيئة", icon: Landmark, href: "/login?next=/authority" },
  { who: "مفتش ميداني", icon: ShieldCheck, href: "/login?next=/inspector" },
];

const SERVICES: { name: string; who: string; icon: LucideIcon; href: string }[] = [
  { name: "البحث عن مقعد تدريب", who: "الخريج", icon: Briefcase, href: "/login?next=/trainee/opportunities" },
  { name: "ترتيب المقاعد في دورة المطابقة", who: "الخريج", icon: Shuffle, href: "/login?next=/trainee/opportunities" },
  { name: "رفع التقرير الشهري", who: "المتدرب", icon: FileText, href: "/login?next=/trainee/report" },
  { name: "جواز الرخصة", who: "المتدرب", icon: BadgeCheck, href: "/login?next=/trainee/licence" },
  { name: "البحث في سجل المتدربين", who: "المكتب", icon: Search, href: "/login?next=/office/registry" },
  { name: "اعتماد تقارير المتدربين", who: "المشرف", icon: ClipboardCheck, href: "/login?next=/office/trainees" },
  { name: "التحقق من الجلسات عبر ناجز", who: "الهيئة", icon: Gavel, href: "/login?next=/authority/reports" },
  { name: "الزيارات الميدانية", who: "المفتش", icon: MapPinned, href: "/login?next=/inspector" },
];

const STAGES = [
  { n: 1, title: "فرصة", line: "مقعد بشروط معلنة قبل المقابلة" },
  { n: 2, title: "تدريب", line: "سنة شاملة ثم سنة تخصص" },
  { n: 3, title: "رخصة", line: "كل المتطلبات في قائمة واحدة" },
];

const SOURCES = ["ناجز", "وزارة العدل", "الهيئة السعودية للمحامين", "مركز التدريب العدلي", "قوى", "التأمينات الاجتماعية", "مُدد", "موثّق"];

export default function Landing() {
  return (
    <div className="min-h-screen bg-bg">
      <LandingHeader />

      <main>
        <section className="bg-deep text-white">
          <div className="gutter grid items-center gap-8 py-10 md:grid-cols-[1.2fr_1fr] md:py-14">
            <div>
              <p className="text-[13px] font-semibold text-brick-wash">بإشراف الهيئة السعودية للمحامين</p>
              <h1 className="mt-2 text-[32px] font-bold leading-tight sm:text-[42px]">من التخرّج إلى الرخصة، في مكان واحد.</h1>
              <ol className="mt-6 grid max-w-lg grid-cols-3 gap-2" aria-label="مراحل الرحلة">
                {STAGES.map((s) => (
                  <li key={s.n} className="rounded-ui border border-white/15 bg-white/5 p-3">
                    <span className="num text-[12px] text-white/60">0{s.n}</span>
                    <span className="block text-[16px] font-bold">{s.title}</span>
                    <span className="block text-[12px] leading-snug text-white/70">{s.line}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-card bg-surface p-5 text-ink shadow-[var(--shadow-pop)]">
              <p className="text-[15px] font-bold">تسجيل الدخول</p>
              <p className="text-[12px] text-ink-3">عبر النفاذ الوطني الموحد</p>
              <ul className="mt-4 grid grid-cols-2 gap-2">
                {PORTALS.map((p) => (
                  <li key={p.who}>
                    <Link href={p.href} className="flex min-h-11 items-center gap-2 rounded-ui border border-line px-3 text-[13px] font-semibold transition-colors hover:border-primary hover:bg-primary-wash">
                      <p.icon size={16} className="shrink-0 text-primary" aria-hidden="true" /> {p.who}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/login" className="btn btn-primary mt-4 w-full">الدخول عبر النفاذ الوطني <ArrowLeft size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>

        <section id="services" className="gutter scroll-mt-20 py-10">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-[20px] font-bold">الخدمات الإلكترونية</h2>
            <span className="num text-[13px] text-ink-3">{SERVICES.length} خدمات</span>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <li key={s.name}>
                <Link href={s.href} className="card group flex h-full flex-col gap-3 p-4">
                  <span className="grid size-10 place-items-center rounded-ui bg-primary-wash text-primary"><s.icon size={20} aria-hidden="true" /></span>
                  <span className="text-[15px] font-bold leading-snug">{s.name}</span>
                  <span className="mt-auto flex items-center justify-between text-[12px] text-ink-3">
                    <span className="rounded-full bg-line-soft px-2 py-0.5 font-semibold text-ink-2">{s.who}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">ابدأ الخدمة <ArrowLeft size={14} aria-hidden="true" /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="sources" className="border-y border-line bg-surface">
          <div className="gutter flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
            <span className="text-[13px] font-semibold text-ink-3">الجهات المرتبطة</span>
            <ul className="flex flex-wrap gap-2">
              {SOURCES.map((s) => <li key={s} className="rounded-ui border border-line bg-bg px-3 py-1 text-[13px] font-semibold text-ink-2">{s}</li>)}
            </ul>
          </div>
        </section>
      </main>

      <footer className="bg-deep text-white/70">
        <div className="gutter flex flex-wrap items-center justify-between gap-4 py-6 text-[13px]">
          <span className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-ui bg-white"><Mark size={18} /></span> بُنيان · منصة مقترحة بإشراف الهيئة السعودية للمحامين</span>
          <span>كالبنيان المرصوص يشدّ بعضه بعضًا</span>
        </div>
      </footer>
    </div>
  );
}
