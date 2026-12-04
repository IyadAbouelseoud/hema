import { analyzeCase } from "@/lib/engine";
import { SCENARIOS } from "@/lib/fixtures/scenarios";

// Owner: M2 (styling) — logic is live already: runs S1–S7 through the real engine.
function run() {
  return SCENARIOS.map((s) => {
    const a = analyzeCase(s.input, new Date("2026-12-04T00:00:00Z")); // fixed time: keeps the page static
    const L = a.months.find((m) => m.month === s.expect.month);
    const codes = a.findings.map((f) => f.code);
    const ok = (s.expect.retainedDocumented === undefined || L?.retainedDocumented === s.expect.retainedDocumented)
      && (s.expect.retainedPerStatement === undefined || L?.retainedPerStatement === s.expect.retainedPerStatement)
      && (s.expect.supervisionGapPct === undefined || a.supervisionGapPct === s.expect.supervisionGapPct)
      && s.expect.mustInclude.every((c) => codes.includes(c))
      && (s.expect.mustExclude ?? []).every((c) => !codes.includes(c));
    return { s, L, codes, ok };
  });
}

export default function TestsPage() {
  const rows = run();
  const passed = rows.filter((r) => r.ok).length;
  return (
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="text-2xl font-bold">لوحة التحقق</h1>
      <p className="mt-1 text-lg">{passed}/{rows.length} ناجحة</p>
      <table className="mt-6 w-full border-collapse bg-white text-sm">
        <thead><tr className="bg-stone-100"><th className="p-2 text-start">السيناريو</th><th className="p-2 text-start">المتوقع</th><th className="p-2 text-start">الفعلي</th><th className="p-2">النتيجة</th></tr></thead>
        <tbody>{rows.map(({ s, L, codes, ok }) => (
          <tr key={s.id} className="border-t align-top">
            <td className="p-2">{s.id} · {s.titleAr}</td>
            <td className="p-2" dir="ltr">retained {s.expect.retainedDocumented ?? "—"} · {s.expect.mustInclude.join(", ")}</td>
            <td className="p-2" dir="ltr">retained {L?.retainedDocumented ?? "—"} · {codes.join(", ")}</td>
            <td className="p-2 text-center text-lg">{ok ? "✓" : "✗"}</td>
          </tr>))}</tbody>
      </table>
    </main>
  );
}
