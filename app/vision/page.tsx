import type { Metadata } from "next";
import Image from "next/image";
import { PublicHeader } from "@/components/outputs/public-header";
import { Clause } from "@/components/ui";
import archivePhoto from "@/public/brand/p06-archive.webp";
import { LEGAL_DISCLAIMER_AR } from "@/lib/legal/refs";

export const metadata: Metadata = { title: "رؤية مستقبلية" };

const proposals = [
  {
    title: "المصرفية المفتوحة",
    description: "بموافقة المتدرب، يمكن استيراد حركات الإيداع والإرجاع من حسابه عبر مزوّد خدمات معلومات حسابات مرخّص.",
    agreement: "اتفاقية مع مزوّد مرخّص من البنك المركزي السعودي، وموافقة صريحة من المتدرب.",
  },
  {
    title: "التوقيع عبر «إبرام»",
    description: "توقيع قرارات التدريب وكشوف الساعات إلكترونيًا عبر منصة «إبرام».",
    agreement: "اتفاقية تكامل مع الهيئة السعودية للبيانات والذكاء الاصطناعي.",
  },
  {
    title: <>ختم زمني مستقل <bdi dir="ltr" className="font-mono text-base">RFC 3161</bdi></>,
    description: "ربط بصمة السجل بوقت صادر من جهة مستقلة عن المنصة.",
    agreement: "اتفاقية خدمة مع مزوّد ختم زمني مرخّص وفق المعيار المذكور.",
  },
  {
    title: "دعم «هدف» بتأكيد مشترك للحضور",
    description: "يصرف الصندوق المكافأة مباشرة، ويطّلع المتدرب على سجل الحضور ويصادق عليه إلى جانب جهة التدريب.",
    agreement: "اتفاقية تشغيل ومشاركة بيانات مع صندوق تنمية الموارد البشرية «هدف».",
  },
  {
    title: "متابعة رسوم دورات التدريب",
    description: "جمع إيصالات الدورات في سجل واحد يبيّن ما دفعه المتدرب وما غطّاه الدعم.",
    agreement: "اتفاقية مشاركة بيانات مع وزارة العدل ومركز التدريب العدلي.",
  },
  {
    title: "لوحة مؤشرات عامة ومجمّعة",
    description: "عرض مؤشرات الأجر والإشراف على مستوى المجموعات التي تستوفي حدًا أدنى معتمدًا لحجمها. تُحجب المجموعات الأصغر لأن تجميع البيانات وحده قد يتيح التعرّف على الأفراد في المكاتب الصغيرة.",
    agreement: "اتفاقية حوكمة بيانات ونشر مع وزارة العدل والهيئة السعودية للمحامين، تتضمن اعتماد حد النشر.",
  },
  {
    title: "مقترح حد أدنى لمكافأة متدربي المحاماة",
    description: <>دراسة حد أدنى لمكافأة المتدرب في السعودية. اعتمدت سلطنة عُمان حدًا أدنى في <bdi dir="ltr">2025</bdi>.</>,
    agreement: "تنسيق تشريعي مع وزارة العدل ووزارة الموارد البشرية والتنمية الاجتماعية والهيئة السعودية للمحامين.",
  },
];

export default function VisionPage() {
  return (
    <>
      <PublicHeader current="vision" />
      <main className="page-gutter max-w-5xl py-10 lg:py-14">
        <span className="inline-flex items-center border border-dashed border-ink-3 px-2.5 py-0.5 text-sm text-ink-2">رؤية مستقبلية · غير مبني في النموذج</span>
        <h1 className="display mt-4 text-[clamp(2.4rem,5vw,3.6rem)] text-diwan">رؤية مستقبلية</h1>
        <p className="mt-3 max-w-[40em] text-lg text-ink-2">مقترحات للتطوير تعتمد على اتفاقيات مع الجهات المعنية. لا شيء في هذه الصفحة يعمل في النموذج الحالي.</p>
        <figure className="mt-8">
          <Image src={archivePhoto} alt="" sizes="(min-width: 1024px) 1024px, 100vw" placeholder="blur" className="h-[180px] w-full border border-rule object-cover sm:h-[260px]" />
          <figcaption className="mt-2 text-xs text-ink-3">صورة توضيحية مولّدة · أرشيف ملفات افتراضي</figcaption>
        </figure>
        <div className="mt-10 border-t border-ink">
          {proposals.map(({ title, description, agreement }, i) => (
            <section key={agreement} className="grid gap-3 border-b border-rule py-6 md:grid-cols-[1fr_1.6fr] md:gap-10">
              <Clause index={i + 1} className="text-[1.45rem] leading-snug">{title}</Clause>
              <div>
                <p>{description}</p>
                {title === "مقترح حد أدنى لمكافأة متدربي المحاماة" && (
                  <p className="mt-1 text-sm text-ink-2">{LEGAL_DISCLAIMER_AR} · <a className="text-diwan underline underline-offset-4" href="https://www.atheer.om/2025/04/13/074827/">المصدر — أثير</a></p>
                )}
                <p className="margin-note mt-3 !text-sm">يتطلب: {agreement}</p>
              </div>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
