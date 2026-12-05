import Link from "next/link";
import { PublicHeader } from "@/components/outputs/public-header";
import { ButtonLink, EvidenceChip, Icon, Money } from "@/components/ui";
import { analyzeCase } from "@/lib/engine";
import { SARA } from "@/lib/fixtures/sara";

const demoMonth = "2026-11";
const ledger = analyzeCase(SARA, new Date(SARA.createdAt)).months.find((month) => month.month === demoMonth)!;
const survey = [
  { value: "5/7", label: "من المشاركين دون خطة واضحة أو إشراف منتظم" },
  { value: "0–3,000", label: "ريالًا في الإفادات عن الأجر، ومنها أجر بالمهمة" },
  { value: "1/7", label: "من المشاركين تركت التدريب بعد انخفاض أجرها بانتهاء تمهير" },
];

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main>
        <section className="page-gutter grid items-center gap-8 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="lg:col-span-7">
            <p className="mb-4 flex items-center gap-2 font-semibold text-green-ink"><Icon name="shield" /> تدريب المحاماة</p>
            <h1 className="max-w-[14em] text-[clamp(2.2rem,4.55vw,4.35rem)] font-bold leading-[1.23]">
              سارة مسجّلة <span className="whitespace-nowrap">بـ<bdi dir="ltr">{ledger.registered.toLocaleString("ar-SA-u-nu-latn")}</bdi> ريال.</span>{" "}
              <span className="block text-green-ink">كم بقي معها؟</span>{" "}
              <span>وكم ساعة تدرّبت فعلًا؟</span>
            </h1>
            <p className="mt-4 text-lg text-ink-2 lg:text-xl">سجلّ يملكه المتدرب، يحمي حقه ويحمي الرخصة</p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <ButtonLink href="/login" variant="primary">ابدأ كمتدربة (سارة)<Icon name="arrow" /></ButtonLink>
              <ButtonLink href="/verify">جرّب التحقق</ButtonLink>
            </div>
          </div>
          <aside aria-labelledby="demo-file-title" className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-t-control border border-b-0 border-rule bg-green-wash px-4 py-1 text-sm font-semibold text-green-ink">
              <Icon name="file" className="size-4" /> نموذج افتراضي
            </div>
            <div className="rounded-e-sheet rounded-es-sheet border border-rule bg-sheet p-4 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-3">
                <h2 id="demo-file-title" className="text-xl font-bold">ملف سارة</h2>
                <span className="text-sm text-ink-2">نوفمبر <bdi dir="ltr" className="font-mono">{demoMonth.slice(0, 4)}</bdi></span>
              </div>
              <dl>
                {[
                  { label: "الأجر المسجّل", value: ledger.registered, source: "بيان التأمينات في ملف سارة الافتراضي" },
                  { label: "الأجر المودَع", value: ledger.deposited, source: "كشف الحساب" },
                  { label: "المبلغ المُرجَع", value: ledger.returnedDocumented, source: "إيصال التحويل" },
                ].map(({ label, value, source }) => (
                  <div key={label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-2 border-b border-rule py-2">
                    <dt>{label}<small className="block text-sm text-ink-2">مصدر الرقم — {source}</small></dt>
                    <dd><Money amount={value} currency /></dd>
                  </div>
                ))}
                <div className="my-3 grid grid-cols-[1fr_auto] items-center gap-2 rounded-control bg-green-wash p-3 text-green-ink">
                  <dt className="font-semibold">المتبقي الموثّق<span className="block text-sm font-normal">مصدر الرقم — الكشف والإيصال</span></dt>
                  <dd className="text-lg font-semibold"><Money amount={ledger.retainedDocumented} currency /></dd>
                </div>
              </dl>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <EvidenceChip level="documented" />
                <ButtonLink href="/case/sara-demo/file?sample=complete" className="px-0">افتح ملف سارة<Icon name="arrow" className="size-4" /></ButtonLink>
              </div>
            </div>
          </aside>
        </section>

        <section aria-labelledby="survey-title" className="border-y border-rule bg-sheet">
          <div className="page-gutter py-6">
            <h2 id="survey-title" className="mb-4 text-base font-semibold text-ink-2">من استطلاع فريق بنيان</h2>
            <dl className="grid gap-4 md:grid-cols-3">
              {survey.map(({ value, label }) => (
                <div key={value} className="border-t border-rule pt-3 md:border-s md:border-t-0 md:ps-4 md:pt-0">
                  <dt className="flex flex-wrap items-baseline gap-x-3">
                    <bdi dir="ltr" className="font-mono text-2xl font-medium text-green-ink">{value}</bdi>
                    <span className="text-sm text-ink-2"><bdi dir="ltr">n=7</bdi> — إشارة أولية</span>
                  </dt>
                  <dd className="mt-1">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="page-gutter grid gap-8 py-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            <h2 className="mb-4 text-2xl font-bold">من السجل اليومي إلى ملف الوقائع</h2>
            <ol className="divide-y divide-rule border-y border-rule">
              <li className="grid gap-1 py-3 sm:grid-cols-[12em_1fr]"><strong>سجّل حضورك وعملك</strong><span className="text-ink-2">اربط مهامك بخطة التدريب واعرضها على المشرف للاعتماد.</span></li>
              <li className="grid gap-1 py-3 sm:grid-cols-[12em_1fr]"><strong>أكّد ما وصلك</strong><span className="text-ink-2">سجّل ما استلمته من الأجر وأرفق دليل كل واقعة.</span></li>
              <li className="grid gap-1 py-3 sm:grid-cols-[12em_1fr]"><strong>راجع وصدّر الملف</strong><span className="text-ink-2">راجع الأرقام ومصادرها واختر الجهة التي تريد التوجّه إليها.</span></li>
            </ol>
          </div>
          <div className="lg:col-span-4">
            <h2 className="mb-4 text-xl font-bold">عن النموذج</h2>
            <div className="grid gap-3">
              <Link className="flex min-h-11 items-center gap-2 text-green-ink underline underline-offset-4" href="/tests">نتائج السيناريوهات التجريبية<Icon name="arrow" className="size-4" /></Link>
              <Link className="flex min-h-11 items-center gap-2 text-green-ink underline underline-offset-4" href="/vision">رؤية مستقبلية<Icon name="arrow" className="size-4" /></Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-rule"><p className="page-gutter py-4 text-sm text-ink-2">إنصاف · فريق بنيان</p></footer>
    </>
  );
}
