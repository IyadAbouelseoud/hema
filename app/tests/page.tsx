import type { Metadata } from "next";
import { PublicHeader } from "@/components/outputs/public-header";
import { Clause, DocketHeader, DualDate, Icon, LedgerTable, Money, NumberValue, Sheet } from "@/components/ui";
import { analyzeCase, ENGINE_VERSION } from "@/lib/engine";
import { SCENARIOS } from "@/lib/fixtures/scenarios";

export const metadata: Metadata = { title: "لوحة التحقق" };

function run() {
  return SCENARIOS.map((s) => {
    const analysis = analyzeCase(s.input, new Date("2026-12-04T00:00:00Z"));
    const month = analysis.months.find((m) => m.month === s.expect.month);
    const codes = analysis.findings.map((f) => f.code);
    const ok = (s.expect.retainedDocumented === undefined || month?.retainedDocumented === s.expect.retainedDocumented)
      && (s.expect.retainedPerStatement === undefined || month?.retainedPerStatement === s.expect.retainedPerStatement)
      && (s.expect.supervisionGapPct === undefined || analysis.supervisionGapPct === s.expect.supervisionGapPct)
      && s.expect.mustInclude.every((c) => codes.includes(c))
      && (s.expect.mustExclude ?? []).every((c) => !codes.includes(c));
    return { s, month, codes, analysis, ok };
  });
}

function Codes({ codes }: { codes: string[] }) {
  return codes.length ? (
    <ul className="grid gap-1">{[...new Set(codes)].map((code) => <li key={code}><bdi dir="ltr" className="break-all font-mono">{code}</bdi></li>)}</ul>
  ) : <span aria-label="لا توجد ملاحظات">—</span>;
}

export default function TestsPage() {
  const rows = run();
  const passed = rows.filter((row) => row.ok).length;
  const allPassed = passed === rows.length;
  return (
    <>
      <PublicHeader current="tests" />
      <main className="page-gutter max-w-5xl py-10 lg:py-14">
        <DocketHeader
          items={[
            { label: "المحرك", value: ENGINE_VERSION, mono: true },
            { label: "تاريخ التشغيل", value: <DualDate date="2026-12-04" /> },
            { label: "السيناريوهات", value: <bdi dir="ltr">{rows.length}</bdi> },
          ]}
        />
        <p className="mt-8 font-medium text-ink-2">لوحة التحقق</p>
        <h1 className={`display mt-1 flex flex-wrap items-baseline gap-4 text-[clamp(2.4rem,5vw,3.6rem)] ${allPassed ? "text-diwan" : "text-zone-red"}`}>
          <bdi dir="ltr" className="font-mono text-[0.8em] font-medium">{passed}/{rows.length}</bdi>
          <span>{allPassed ? "ناجحة كلّها" : "ناجحة"}</span>
        </h1>
        <p className="mt-3 max-w-[40em] text-ink-2">مصدر النتيجة — تشغيل السيناريوهات الافتراضية بمحرك إنصاف عند تحميل هذه الصفحة. كل صف يقارن القيمة المتوقعة بما أخرجه المحرك فعلًا.</p>
        <Sheet className="mt-10">
          <Clause index={1} className="mb-4 text-[1.5rem]">سجل السيناريوهات</Clause>
          <div className="divide-y divide-rule border-y border-ink">
            {rows.map(({ s, month, codes, analysis, ok }) => {
              const figures = [
                { label: "المتبقي الموثّق", expected: s.expect.retainedDocumented, actual: month?.retainedDocumented, money: true },
                { label: "المتبقي حسب الإفادة", expected: s.expect.retainedPerStatement, actual: month?.retainedPerStatement, money: true },
                { label: "نسبة المهام خارج الخطة", expected: s.expect.supervisionGapPct, actual: analysis.supervisionGapPct, money: false },
              ];
              return (
                <details key={s.id} className="group">
                  <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[2.5em_1fr_auto_auto] items-center gap-2 rounded-control py-3 text-sm sm:gap-4 sm:text-base [&::-webkit-details-marker]:hidden">
                    <bdi dir="ltr" className="font-mono text-ink-2">{s.id}</bdi>
                    <span className="font-medium">{s.titleAr}</span>
                    <span className={`flex items-center gap-1 text-sm font-medium ${ok ? "text-diwan" : "text-zone-red"}`}><Icon name={ok ? "check" : "close"} className="size-4" />{ok ? "ناجح" : "تعذّر التطابق"}</span>
                    <Icon name="chevron" className="size-4 group-open:rotate-180" />
                  </summary>
                  <div className="mb-4 border-s-[3px] border-double border-[#D9C79C] bg-paper p-2 sm:p-4">
                    <LedgerTable caption={`المتوقع والفعلي — ${s.titleAr}`}>
                      <thead><tr><th scope="col">الفحص</th><th scope="col">المتوقع</th><th scope="col">الفعلي</th></tr></thead>
                      <tbody>
                        {figures.filter(({ expected }) => expected !== undefined).map(({ label, expected, actual, money }) => (
                          <tr key={label}>
                            <th scope="row">{label}</th>
                            <td>{money ? <Money amount={expected!} currency /> : <><NumberValue value={expected!} />٪</>}</td>
                            <td>{actual == null ? "—" : money ? <Money amount={actual} currency /> : <><NumberValue value={actual} />٪</>}</td>
                          </tr>
                        ))}
                        <tr><th scope="row">الملاحظات</th><td><Codes codes={s.expect.mustInclude} /></td><td><Codes codes={codes} /></td></tr>
                        {!!s.expect.mustExclude?.length && <tr><th scope="row">ملاحظات يُفترض غيابها</th><td><Codes codes={s.expect.mustExclude} /></td><td><Codes codes={s.expect.mustExclude.filter((code) => codes.includes(code))} /></td></tr>}
                      </tbody>
                    </LedgerTable>
                    <p className="mt-2 text-sm text-ink-2">مصدر الرقم — القيم المتوقعة من السيناريو الافتراضي، والقيم الفعلية من محرك إنصاف.</p>
                  </div>
                </details>
              );
            })}
          </div>
        </Sheet>
      </main>
    </>
  );
}
