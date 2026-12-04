import type { Metadata } from "next";
import { PublicHeader } from "@/components/outputs/public-header";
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
      <main className="page-gutter max-w-5xl py-12">
        <h1 className="text-4xl font-bold text-green-ink">رؤية مستقبلية</h1>
        <p className="mt-3 text-lg text-ink-2">مقترحات للتطوير تعتمد على اتفاقيات مع الجهات المعنية.</p>
        <div className="mt-8 divide-y divide-rule border-y border-rule">
          {proposals.map(({ title, description, agreement }) => (
            <section key={agreement} className="grid gap-2 py-5 sm:grid-cols-[1fr_2fr] sm:gap-6">
              <h2 className="text-xl font-semibold">{title}</h2>
              <div>
                <p>{description}</p>
                {title === "مقترح حد أدنى لمكافأة متدربي المحاماة" && (
                  <p className="text-sm text-ink-2">{LEGAL_DISCLAIMER_AR} · <a className="text-green-ink underline underline-offset-4" href="https://www.atheer.om/2025/04/13/074827/">المصدر — أثير</a></p>
                )}
                <p className="mt-2 text-ink-2">{agreement}</p>
              </div>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
