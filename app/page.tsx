import Link from "next/link";
import {
  BadgeCheck, Briefcase, ClipboardCheck, FileText, Gavel,
  MapPinned, Search, Shuffle, type LucideIcon,
} from "lucide-react";
import { IconBadge, Logotype } from "@/components/ui";

const WHO_TONE: Record<string, "primary" | "brick" | "info" | "gold" | "ok"> = { "الخريج": "brick", "المتدرب": "primary", "المكتب": "gold", "المشرف": "gold", "الهيئة": "info", "المفتش": "ok" };
import { LandingHeader } from "@/components/landing-header";
import { Hero } from "@/components/hero";
import { REGIONS } from "@/lib/data/seed";

function Figures() {
  const sum = (k: "seekers" | "seats" | "freeSlots" | "offices") => REGIONS.reduce((a, r) => a + r[k], 0);
  const items = [
    { v: sum("seats"), l: "مقعد تدريب منشور", s: "دورة الربع الأول 2027" },
    { v: sum("seekers"), l: "خريج في سجل المتدربين", s: "ملفات ظاهرة للمكاتب" },
    { v: sum("freeSlots"), l: "مكان شاغر لدى المشرفين", s: "وفق حد المادة 30" },
    { v: sum("offices"), l: "مكتب مرخّص للتدريب", s: "في 13 منطقة" },
  ];
  return (
    <section aria-label="أرقام المنصة" className="border-b border-line bg-surface">
      <dl className="gutter grid grid-cols-2 lg:grid-cols-4">
        {items.map((x, k) => (
          <div key={x.l} className={`py-5 ${k ? "lg:border-s lg:border-line lg:ps-6" : ""} ${k % 2 ? "border-s border-line ps-4 lg:ps-6" : ""}`}>
            <dt className="text-[13px] font-semibold text-ink-2">{x.l}</dt>
            <dd className="num mt-1 text-[30px] font-bold leading-none tracking-tight text-deep">{x.v.toLocaleString("en")}</dd>
            <dd className="mt-1.5 text-[12px] text-ink-3">{x.s} · المصدر: مِراس</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const SERVICES: { name: string; who: string; icon: LucideIcon; href: string }[] = [
  { name: "البحث عن مقعد تدريب", who: "الخريج", icon: Briefcase, href: "/login?next=/trainee/opportunities" },
  { name: "ترتيب المقاعد في دورة المطابقة", who: "الخريج", icon: Shuffle, href: "/login?next=/trainee/opportunities" },
  { name: "رفع التقرير الشهري", who: "المتدرب", icon: FileText, href: "/login?next=/trainee/report" },
  { name: "طلب الرخصة", who: "المتدرب", icon: BadgeCheck, href: "/login?next=/trainee/licence" },
  { name: "البحث في سجل المتدربين", who: "المكتب", icon: Search, href: "/login?next=/office/registry" },
  { name: "اعتماد تقارير المتدربين", who: "المشرف", icon: ClipboardCheck, href: "/login?next=/office/trainees" },
  { name: "التحقق من الجلسات عبر ناجز", who: "الهيئة", icon: Gavel, href: "/login?next=/authority/reports" },
  { name: "الزيارات الميدانية", who: "المفتش", icon: MapPinned, href: "/login?next=/inspector" },
];


const SOURCES = ["ناجز", "وزارة العدل", "الهيئة السعودية للمحامين", "مركز التدريب العدلي", "قوى", "التأمينات الاجتماعية", "مُدد", "موثّق"];

export default function Landing() {
  return (
    <div className="min-h-screen bg-bg">
      <LandingHeader />

      <main>
        <Hero />
        <Figures />

        <section id="services" className="gutter scroll-mt-20 py-10">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-[20px] font-bold">الخدمات الإلكترونية</h2>
            <span className="num text-[13px] text-ink-3">{SERVICES.length} خدمات</span>
          </div>
          <ul className="grid overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2" style={{ gap: 1 }}>
            {SERVICES.map((s) => (
              <li key={s.name}>
                <Link href={s.href} className="group flex h-full items-center gap-3 bg-surface px-4 py-3.5 hover:bg-bg">
                  <IconBadge icon={s.icon} tone={WHO_TONE[s.who]} />
                  <span className="min-w-0 flex-1 text-[15px] font-semibold text-primary group-hover:underline">{s.name}</span>
                  <span className="shrink-0 rounded-full bg-bg px-2.5 py-0.5 text-[12px] font-semibold text-ink-2">{s.who}</span>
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
          <span className="flex items-center gap-2"><Logotype height={18} light /> منصة مقترحة بإشراف الهيئة السعودية للمحامين</span>
        </div>
      </footer>
    </div>
  );
}
