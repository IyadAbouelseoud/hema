"use client";
import Link from "next/link";
import { Clause, DualDate, LedgerTable, NumberValue, ZoneBadge } from "@/components/ui";
import { ComplaintsTable } from "@/components/console/complaints-table";
import { OFFICE_STATUS_AR, daysUntil, useNow, useOfficeScores } from "@/components/console/data";
import { ConsoleTitle } from "@/components/console/shell";
import { usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. /admin overview (blueprint-v2 §7, design-system §4): triage table first, offices second, at most 3 counts.

export default function AdminOverview() {
  const now = useNow();
  const complaints = usePlatformStore((s) => s.complaints);
  const offices = usePlatformStore((s) => s.offices);
  const inspections = usePlatformStore((s) => s.inspections);
  const scores = useOfficeScores(now);
  const open = complaints.filter((k) => !["decided", "closed"].includes(k.status));
  const overdue = open.filter((k) => k.slaDueAt && daysUntil(k.slaDueAt, now) < 0).length;
  const flagged = offices.filter((o) => scores.get(o.id)?.score.zone !== "green").length;

  return (
    <>
      <ConsoleTitle
        docket={[{ label: "القائمة", value: "فرز الشكاوى" }, { label: "التاريخ", value: <DualDate date={now} /> }, { label: "المعروض", value: <><NumberValue value={open.length} /> شكوى مفتوحة</> }]}
        title="ما يحتاج قرارًا بشريًا اليوم"
        lede="الفرز الآلي يقيس اكتمال الشكوى ويقترح، ولا يرفض أي شكوى. كل إجراء هنا يُسجَّل في السجل المتسلسل." />

      <dl className="mb-8 grid max-w-3xl grid-cols-3 border-y border-rule">
        {[
          { n: open.length, l: "شكوى مفتوحة" },
          { n: overdue, l: "تجاوزت مهلة المراجعة الأولى", red: overdue > 0 },
          { n: flagged, l: "مكتب يُوصى بتفتيشه أو مراجعته" },
        ].map((x) => (
          <div key={x.l} className="border-e border-rule px-4 py-3 last:border-e-0">
            <dt className="text-sm text-ink-2">{x.l}</dt>
            <dd className={`display text-[2.25rem] ${x.red ? "text-zone-red" : ""}`}><NumberValue value={x.n} /></dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="triage" className="mb-10">
        <Clause index={1} className="mb-3"><span id="triage">الشكاوى بحسب الأولوية ثم الأقدم</span></Clause>
        <ComplaintsTable complaints={open} now={now} caption="الشكاوى المفتوحة مرتبة بالأولوية ثم الأقدم" />
        <p className="mt-2 text-sm text-ink-2">الأسماء محجوبة حتى يفتحها مراجِع بسبب مكتوب. <Link className="control-text" href="/admin/complaints">كل الشكاوى بما فيها المغلقة</Link></p>
      </section>

      <section aria-labelledby="offices">
        <Clause index={2} className="mb-1"><span id="offices">مكاتب التدريب ومؤشر العدالة</span></Clause>
        <p className="mb-3 text-sm text-ink-2">المنطقة توصية محسوبة من وقائع مؤكدة. لا تتغير حالة مكتب إلا بقرار بشري بعد «حق الرد».</p>
        <LedgerTable caption="مكاتب التدريب ومؤشر العدالة">
          <thead><tr><th scope="col">المكتب</th><th scope="col">المدينة</th><th scope="col">المؤشر (توصية)</th><th scope="col">الحالة الرسمية</th><th scope="col">شكاوى مفتوحة</th><th scope="col">زيارة ميدانية</th><th scope="col"><span className="sr-only">فتح</span></th></tr></thead>
          <tbody>
            {[...offices].sort((a, b) => (scores.get(a.id)?.score.score ?? 0) - (scores.get(b.id)?.score.score ?? 0)).map((o) => {
              const s = scores.get(o.id)!;
              const ins = inspections.filter((i) => i.officeId === o.id).at(-1);
              return (
                <tr key={o.id}>
                  <td className="font-medium">{o.nameAr}</td>
                  <td>{o.city}</td>
                  <td><ZoneBadge zone={s.score.zone} score={s.score.score} provisional={s.score.provisional} /></td>
                  <td>{OFFICE_STATUS_AR[o.status]}</td>
                  <td><NumberValue value={s.signals.complaintsOpen} /></td>
                  <td>{ins ? (ins.outcome ? "تمت" : "مجدولة") : "—"}</td>
                  <td><Link className="control control-text min-h-9 px-1" href={`/admin/offices/${o.id}`}>الملف<span className="sr-only"> {o.nameAr}</span></Link></td>
                </tr>
              );
            })}
          </tbody>
        </LedgerTable>
      </section>
    </>
  );
}
