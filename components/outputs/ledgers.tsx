import { Icon, LedgerTable, Money, NumberValue, SeverityTag } from "@/components/ui";
import { RULES, weeklyHours } from "@/lib/engine";
import { LEGAL_DISCLAIMER_AR } from "@/lib/legal/refs";
import type { Analysis, CaseFile, FactEvent, Finding, PayStatus } from "@/lib/types";
import { FactRefs, type FactIndex } from "./facts";

export function WageLedger({ analysis, caseFile, index }: { analysis: Analysis; caseFile: CaseFile; index: FactIndex }) {
  return (
    <section aria-labelledby="wage-title" className="dossier-section">
      <h2 id="wage-title">سجل الأجر <span className="text-ink-2">(بالريال)</span></h2>
      <p className="dossier-source">الأجر التعاقدي <Money amount={caseFile.contractWage} /> · مصدر الرقم — العقد في بيانات الملف</p>
      {analysis.months.length ? (
        <LedgerTable caption="سجل الأجر حسب الشهر ومصادر الأرقام">
          <thead><tr><th scope="col">البيان</th>{analysis.months.map((month) => <th key={month.month} scope="col"><bdi dir="ltr">{month.month}</bdi></th>)}</tr></thead>
          <tbody>
            {analysis.months[0].figures.map(({ label }, position) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {analysis.months.map((month) => {
                  const figure = month.figures[position];
                  return (
                    <td key={month.month}>
                      <Money amount={figure.value} />
                      <span className="dossier-source">مصدر الرقم — {figure.sources.length ? <FactRefs ids={figure.sources.map((source) => source.eventId)} index={index} /> : position === 0 ? "بيان التأمينات في بيانات الملف" : "سجل الشهر"}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </LedgerTable>
      ) : <p>لا توجد حركات أجر مؤكّدة للفترة.</p>}
    </section>
  );
}

export function HoursLedger({ events, findings, index }: { events: FactEvent[]; findings: Finding[]; index: FactIndex }) {
  const weeks = weeklyHours(events);
  return (
    <section aria-labelledby="hours-title" className="dossier-section">
      <h2 id="hours-title">الساعات الأسبوعية</h2>
      <p className="dossier-source">الحدّان <NumberValue value={RULES.WEEKLY_HOURS_MIN} /> و<NumberValue value={RULES.WEEKLY_HOURS_LIMIT} /> ساعة · مصدر الرقم — مراجع الساعات · {LEGAL_DISCLAIMER_AR}</p>
      {weeks.length ? (
        <LedgerTable caption="الساعات المسجّلة أسبوعيًا">
          <thead><tr><th scope="col">الأسبوع</th><th scope="col">الساعات</th><th scope="col">الحالة</th></tr></thead>
          <tbody>{weeks.map((week) => {
            const finding = findings.find((f) => ["HOURS_BELOW_MIN", "HOURS_OVER_LIMIT"].includes(f.code) && f.eventIds.some((id) => week.eventIds.includes(id)));
            const status = finding?.code === "HOURS_BELOW_MIN" ? "دون الحد الأدنى" : "فوق الحد الأعلى";
            return (
              <tr key={week.eventIds[0]}>
                <th scope="row"><bdi dir="ltr" className="font-mono">{week.week}</bdi></th>
                <td><NumberValue value={week.hours} /><span className="dossier-source">مصدر الرقم — <FactRefs ids={week.eventIds} index={index} /></span></td>
                <td>{finding ? <span className="dossier-status text-ev-statement"><Icon name="alert" />{status}</span> : week.complete ? <span className="dossier-status text-green-ink"><Icon name="check" />ضمن النطاق</span> : <span className="dossier-status text-ink-2"><Icon name="info" />أسبوع غير مكتمل</span>}</td>
              </tr>
            );
          })}</tbody>
        </LedgerTable>
      ) : <p>لا توجد ساعات مؤكّدة للفترة.</p>}
    </section>
  );
}

const payStatus: Record<PayStatus, { label: string; icon: "check" | "alert" | "close"; color: string }> = {
  received: { label: "استُلم كاملًا", icon: "check", color: "text-green-ink" },
  late: { label: "تأخّر", icon: "alert", color: "text-ev-statement" },
  partial: { label: "استُلم جزء منه", icon: "alert", color: "text-ev-statement" },
  not_received: { label: "لم يصل", icon: "close", color: "text-zone-red" },
};

export function PaydayLedger({ caseFile, events, index }: { caseFile: CaseFile; events: FactEvent[]; index: FactIndex }) {
  const byMonth = new Map(events.filter((event) => event.kind === "payday_confirmation" && event.payday)
    .map((event) => [event.payday!.month, event] as const));
  const months = new Set(byMonth.keys());
  const last = events.map((event) => event.date).sort().at(-1);
  const start = new Date(`${caseFile.contractDate.slice(0, 7)}-01T00:00:00Z`);
  if (last && Number.isFinite(start.getTime())) {
    for (const date = start; date.toISOString().slice(0, 10) <= last; date.setUTCMonth(date.getUTCMonth() + 1)) {
      months.add(date.toISOString().slice(0, 7));
    }
  }

  return (
    <section aria-labelledby="payday-title" className="dossier-section">
      <h2 id="payday-title">إقرارات استلام الأجر</h2>
      {!months.size ? <p>لا توجد إقرارات مؤكّدة بعد.</p> : (
        <LedgerTable caption="إقرارات استلام الأجر للفترة">
          <thead><tr><th scope="col">الشهر</th><th scope="col">الإقرار</th><th scope="col">المستلم / المتوقع</th></tr></thead>
          <tbody>{[...months].sort().map((month) => {
            const event = byMonth.get(month);
            const declaration = event?.payday;
            const status = declaration && payStatus[declaration.status];
            return (
              <tr key={month}>
                <th scope="row"><bdi dir="ltr" className="font-mono">{month}</bdi></th>
                <td>{status ? <span className={`dossier-status ${status.color}`}><Icon name={status.icon} />{status.label}</span> : <span className="dossier-status text-ink-2"><Icon name="info" />لم يُؤكَّد</span>}</td>
                <td>{declaration ? <><span className="whitespace-nowrap">{declaration.receivedAmount === undefined ? "—" : <Money amount={declaration.receivedAmount} />} / {declaration.expectedAmount === undefined ? "—" : <Money amount={declaration.expectedAmount} />}</span><span className="dossier-source">مصدر الرقم — <FactRefs ids={[event.id]} index={index} /></span></> : "—"}</td>
              </tr>
            );
          })}</tbody>
        </LedgerTable>
      )}
    </section>
  );
}

export function Findings({ findings, index }: { findings: Finding[]; index: FactIndex }) {
  return (
    <section aria-labelledby="findings-title" className="dossier-section">
      <h2 id="findings-title">الوقائع محل المطالبة وملاحظات التدريب</h2>
      <ul className="dossier-findings grid gap-1.5">
        {findings.map((finding, position) => (
          <li key={position}>
            <SeverityTag severity={finding.severity} /> {finding.message.split(/([0-9]+(?:[,.][0-9]+)*%?)/).map((part, i) => /[0-9]/.test(part) ? <bdi key={i} dir="ltr">{part}</bdi> : part)}
            {(finding.eventIds.length > 0 || finding.code === "REGISTRATION_DELAY") && <span className="dossier-source">مصدر الملاحظة — {finding.eventIds.length ? <FactRefs ids={finding.eventIds} index={index} /> : "تاريخا التعاقد والقيد في الملف"}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
