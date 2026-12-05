import Image from "next/image";
import Link from "next/link";
import { PublicHeader } from "@/components/outputs/public-header";
import { ButtonLink, Clause, DocketHeader, DualDate, EvidenceChip, Icon, Money, ordinal, SealStamp } from "@/components/ui";
import { analyzeCase } from "@/lib/engine";
import { SARA } from "@/lib/fixtures/sara";
import docketPhoto from "@/public/brand/p01-docket.webp";

const demoMonth = "2026-11";
const ledger = analyzeCase(SARA, new Date(SARA.createdAt)).months.find((month) => month.month === demoMonth)!;
const fmt = (n: number) => n.toLocaleString("ar-SA-u-nu-latn");

const survey = [
  { value: "5/7", label: "من المشاركين بلا خطة تدريب واضحة أو إشراف منتظم." },
  { value: "0–3,000", label: "ريال: مدى الأجر الذي ذكره المشاركون، ومنه أجر بالمهمة." },
  { value: "1/7", label: "تركت التدريب بعد انخفاض أجرها بانتهاء دعم «تمهير»." },
];

const rows = [
  { label: "الأجر المسجّل في التأمينات", value: ledger.registered, source: "بيان التأمينات في ملف سارة الافتراضي" },
  { label: "الأجر المودَع", value: ledger.deposited, source: "كشف الحساب" },
  { label: "المُرجَع بتحويل", value: -ledger.returnedDocumented, source: "إيصال التحويل" },
];

const steps = [
  { title: "سجّل حضورك وعملك", body: "اربط مهامك اليومية بخطة التدريب واعرضها على المشرف للاعتماد." },
  { title: "أكّد ما وصلك", body: "سجّل ما استلمته من الأجر وأرفق دليل كل واقعة. ما لم تؤكّده يبقى «لم يُؤكَّد»." },
  { title: "راجع وصدّر الملف", body: "راجع الأرقام ومصادرها، ثم اختر بنفسك الجهة التي تتوجّه إليها. لا يُرسل شيء تلقائيًا." },
];

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main>
        <section className="page-gutter relative grid gap-12 pb-12 pt-10 lg:grid-cols-12 lg:gap-16 lg:pb-16 lg:pt-14">
          <div className="lg:col-span-7">
            <DocketHeader
              items={[
                { label: "الملف", value: "INS-2026-0007", mono: true },
                { label: "التاريخ", value: <DualDate date="2026-12-05" /> },
                { label: "المرفقات", value: <bdi dir="ltr">3</bdi> },
              ]}
            />
            <h1 className="display mt-8 text-[clamp(2.1rem,6vw,4.9rem)] leading-[1.08]">
              <span className="block">سارة مسجّلة بأجر <bdi dir="ltr" className="whitespace-nowrap">{fmt(ledger.registered)}</bdi> ريال.</span>
              <span className="block text-diwan">كم بقي معها فعلًا؟</span>
            </h1>
            <p className="mt-6 max-w-[34em] text-lg text-ink-2 lg:text-xl">
              سجلٌّ يومي يملكه المتدرب: حضورٌ ومهامٌ وأجرٌ مؤكَّد بمصدره. يتحوّل عند الحاجة إلى ملف وقائع مختوم ببصمة، يختار هو وحده لمن يُقدَّم.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <ButtonLink href="/login" variant="primary">ابدأ كمتدربة (سارة)<Icon name="arrow" /></ButtonLink>
              <ButtonLink href="/verify" variant="secondary">تحقّق من ملف مختوم</ButtonLink>
              <span className="text-sm text-ink-2">لن يُرسل شيء لأي جهة دون قرارك.</span>
            </div>
          </div>

          <aside aria-labelledby="demo-file-title" className="relative lg:col-span-5 lg:mt-6">
            <div aria-hidden="true" className="absolute inset-0 translate-x-2 translate-y-3 rotate-[1.1deg] border border-rule bg-[#F4F2EB]" />
            <div aria-hidden="true" className="absolute inset-0 -translate-x-1.5 translate-y-2 -rotate-[1.6deg] border border-rule bg-[#F7F5EF]" />
            <div className="relative border border-rule bg-sheet p-5 sm:p-7">
              <div className="absolute -top-[27px] end-6 flex gap-1 text-xs" aria-hidden="true">
                <span className="rounded-t-[2px] bg-diwan px-3 pb-1.5 pt-1 text-white">الأجر</span>
                <span className="rounded-t-[2px] bg-[#D9D3C2] px-3 pb-1.5 pt-1 text-ink">الساعات</span>
                <span className="rounded-t-[2px] bg-[#D9D3C2] px-3 pb-1.5 pt-1 text-ink">الوقائع</span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-2.5">
                <h2 id="demo-file-title" className="display text-[1.9rem]">ملف سارة</h2>
                <span className="text-sm text-ink-2">نوفمبر <bdi dir="ltr" className="font-mono">{demoMonth.slice(0, 4)}</bdi> · نموذج افتراضي</span>
              </div>
              <table className="ledger w-full border-collapse text-[0.95rem]">
                <caption className="sr-only">أجر سارة لشهر نوفمبر ومصدر كل رقم</caption>
                <thead>
                  <tr className="border-b border-ink text-sm text-ink-2">
                    <th scope="col" className="py-2 font-medium">البيان</th>
                    <th scope="col" className="py-2 text-end font-medium">ريال</th>
                    <th scope="col" className="hidden w-[9.5rem] py-2 ps-4 font-medium sm:table-cell">الهامش</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ label, value, source }) => (
                    <tr key={label} className="border-b border-rule-soft">
                      <th scope="row" className="py-2.5 font-normal">{label}<small className="block text-xs text-ink-2 sm:hidden">مصدر الرقم — {source}</small></th>
                      <td className="py-2.5 text-end"><bdi dir="ltr" className="font-mono">{fmt(value).replace("-", "−")}</bdi></td>
                      <td className="hidden border-s border-rule py-2.5 ps-4 text-xs text-ink-2 sm:table-cell">مصدر الرقم — {source}</td>
                    </tr>
                  ))}
                  <tr className="ledger-total">
                    <th scope="row" className="py-2.5 font-semibold">المتبقي الموثّق</th>
                    <td className="py-2.5 text-end"><Money amount={ledger.retainedDocumented} /></td>
                    <td className="hidden border-s border-rule py-2.5 ps-4 sm:table-cell"><EvidenceChip level="documented" /></td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-4 max-w-[26em] text-sm text-ink-2">
                المتبقي الموثّق أقل من المسجّل بـ <bdi dir="ltr" className="font-mono">{fmt(ledger.registered - ledger.retainedDocumented)}</bdi> ريال. وقائع ومصادر، لا أحكام.
              </p>
              <ButtonLink href="/case/sara-demo/file?sample=complete" className="mt-2 px-0">افتح ملف سارة<Icon name="arrow" className="size-4" /></ButtonLink>
              <SealStamp animate={false} label="مختوم" ring="ملف وقائع · نموذج افتراضي · بصمة رقمية · ملف وقائع ·" aria-hidden="true" className="pointer-events-none absolute -bottom-12 -end-6 hidden sm:block lg:-end-10" />
            </div>
          </aside>
        </section>

        <section aria-labelledby="survey-title" className="page-gutter">
          <h2 id="survey-title" className="sr-only">من استطلاع فريق بنيان</h2>
          <dl className="grid border-t border-ink md:grid-cols-3">
            {survey.map(({ value, label }, i) => (
              <div key={value} className="border-b border-rule py-5 md:border-b-0 md:border-e md:pe-7 md:[&:not(:first-child)]:ps-7 md:last:border-e-0">
                <dt className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="display text-xl text-seal">{ordinal(i + 1)}</span>
                  <span className="text-ink-3">استطلاع فريق بنيان · <bdi dir="ltr">n=7</bdi> · إشارة أولية</span>
                </dt>
                <dd>
                  <bdi dir="ltr" className="mt-1 block font-mono text-[1.9rem] text-ink">{value}</bdi>
                  <span className="text-ink-2">{label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <figure className="page-gutter mt-14">
          <div className="relative overflow-hidden border border-rule">
            <Image src={docketPhoto} alt="" priority={false} sizes="(min-width: 1440px) 1344px, 100vw" className="h-[220px] w-full object-cover sm:h-[300px] lg:h-[360px]" placeholder="blur" />
          </div>
          <figcaption className="mt-2 text-xs text-ink-3">صورة توضيحية مولّدة · ملف ورقي ومستندات افتراضية</figcaption>
        </figure>

        <section className="page-gutter grid gap-10 py-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-8">
            <Clause index={1}>من السجل اليومي إلى ملف الوقائع</Clause>
            <ol className="mt-5 border-t border-ink">
              {steps.map(({ title, body }, i) => (
                <li key={title} className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[3rem_13em_1fr] sm:gap-4">
                  <bdi dir="ltr" className="font-mono text-sm text-ink-3">{String(i + 1).padStart(2, "0")}</bdi>
                  <strong className="font-semibold">{title}</strong>
                  <span className="text-ink-2">{body}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-4">
            <Clause index={2} as="h2" className="text-[1.5rem]">عن النموذج</Clause>
            <div className="mt-5 grid border-t border-ink">
              <Link className="flex min-h-12 items-center justify-between gap-2 border-b border-rule text-diwan hover:underline hover:underline-offset-4" href="/tests">نتائج السيناريوهات التجريبية<Icon name="arrow" className="size-4" /></Link>
              <Link className="flex min-h-12 items-center justify-between gap-2 border-b border-rule text-diwan hover:underline hover:underline-offset-4" href="/vision">رؤية مستقبلية<Icon name="arrow" className="size-4" /></Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-ink">
        <p className="page-gutter flex flex-wrap justify-between gap-2 py-4 text-sm text-ink-2"><span>إنصاف · فريق بنيان</span><span>نموذج افتراضي لهاكاثون قانوني · لا يمثّل أي جهة حكومية</span></p>
      </footer>
    </>
  );
}
