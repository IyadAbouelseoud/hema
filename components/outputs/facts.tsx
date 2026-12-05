import { EvidenceChip, Money, NumberValue } from "@/components/ui";
import { isCorroborated } from "@/lib/engine";
import type { CaseFile, EvidenceLevel, FactEvent, SourceType } from "@/lib/types";

const sourceLabel: Record<SourceType, string> = {
  bank_statement: "كشف حساب",
  bank_receipt: "إيصال تحويل",
  message_screenshot: "صورة رسالة",
  contract: "عقد",
  gosi_certificate: "بيان التأمينات",
  trainee_statement: "إفادة المتدرب",
  task_log: "سجل المهام",
  attendance_log: "سجل الحضور",
  supervisor_signoff: "سجل التقارير والاعتماد",
  payday_declaration: "إقرار الراتب",
  course_receipt: "إيصال دورة",
};

const factLabel: Record<FactEvent["kind"], string> = {
  salary_deposit: "إيداع الأجر",
  return_request: "طلب إرجاع",
  return_executed: "إرجاع منفّذ",
  outgoing_transfer: "تحويل بحاجة إلى توضيح",
  task: "مهمة تدريب",
  hours: "ساعات أسبوعية",
  atm_withdrawal: "سحب من الصراف",
  attendance: "حضور",
  daily_report: "تقرير يومي",
  payday_confirmation: "إقرار الراتب",
  course_fee: "رسوم دورة",
};

export type FactIndex = ReturnType<typeof indexFacts>;

export function indexFacts(events: FactEvent[]) {
  // Keep the store's sequence so references survive new events and match the snapshot order.
  return new Map(events.map((event, index) => [event.id, { ref: String(index + 1).padStart(2, "0"), event }]));
}

export function FactRefs({ ids, index }: { ids: string[]; index: FactIndex }) {
  const refs = [...new Set(ids)].map((id) => index.get(id)?.ref).filter(Boolean);
  if (!refs.length) return null;
  return <span className="whitespace-normal">وقائع <bdi className="font-mono" dir="ltr">{refs.join(", ")}</bdi></span>;
}

export function FactEvidence({ caseFile, events, index }: { caseFile: CaseFile; events: FactEvent[]; index: FactIndex }) {
  const groupedKinds = new Set<FactEvent["kind"]>(["task", "attendance", "daily_report", "payday_confirmation"]);
  const currencyOrHours = (event: FactEvent) =>
    event.amount !== undefined ? <Money amount={event.amount} currency /> : event.hours !== undefined ? <><NumberValue value={event.hours} /> ساعة</> : null;

  function level(event: FactEvent): EvidenceLevel {
    return event.kind === "return_executed" && isCorroborated(event, events) ? "circumstantial" : event.source.evidence;
  }

  return (
    <section aria-labelledby="evidence-title" className="dossier-section">
      <h2 id="evidence-title">الوقائع والأدلة</h2>
      {!events.length ? <p>لا توجد وقائع مؤكّدة بعد.</p> : (
        <>
          <ol className="grid gap-1.5">
            {events.filter((event) => !groupedKinds.has(event.kind)).map((event) => (
              <li key={event.id} className="dossier-evidence-row">
                <span className="whitespace-nowrap"><FactRefs ids={[event.id]} index={index} /></span>
                <span>{factLabel[event.kind]}{event.method === "cash" ? " نقدًا" : ""} · {currencyOrHours(event)} <bdi dir="ltr">{event.date}</bdi></span>
                <span className="dossier-evidence-source"><EvidenceChip level={level(event)} /> {sourceLabel[event.source.type]}</span>
              </li>
            ))}
            {[...groupedKinds].map((kind) => {
              const group = events.filter((event) => event.kind === kind);
              if (!group.length) return null;
              const levels = [...new Set(group.map(level))];
              return <li className="dossier-evidence-row" key={kind}><span>{factLabel[kind]}</span><FactRefs ids={group.map((event) => event.id)} index={index} /><span className="dossier-evidence-source">{levels.map((evidence) => <EvidenceChip key={evidence} level={evidence} />)}</span></li>;
            })}
          </ol>
          <details className="no-print mt-3">
            <summary className="min-h-11 cursor-pointer py-2 font-medium text-green-ink">تفاصيل الوقائع ومصادرها</summary>
            <ol className="divide-y divide-rule">
              {[...events].sort((a, b) => a.date.localeCompare(b.date)).map((event) => (
                <li key={event.id} className="py-2">
                  <p><FactRefs ids={[event.id]} index={index} /> · <bdi dir="ltr">{event.date}</bdi> · {factLabel[event.kind]} {currencyOrHours(event)}</p>
                  <p className="text-sm text-ink-2">
                    {sourceLabel[event.source.type]} · <EvidenceChip level={level(event)} /> {event.task?.title ?? event.report?.summaryAr ?? event.source.note}
                    {event.linkedRequestId && <> · الطلب المرتبط <FactRefs ids={[event.linkedRequestId]} index={index} /></>}
                    {event.counterparty && <> · هوية الطرف في السجل {event.counterparty.label} <EvidenceChip level={event.counterparty.identitySource} /></>}
                    {event.source.attachmentIds.length > 0 && <> · المرفقات {event.source.attachmentIds.map((id) => caseFile.attachments.find((item) => item.id === id)?.name ?? id).join("، ")}</>}
                  </p>
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
      {!!caseFile.attachments.length && (
        <ul className="mt-2 grid gap-1" aria-label="المرفقات">
          {caseFile.attachments.map((attachment) => (
            <li key={attachment.id} className="break-words">{attachment.name} <bdi dir="ltr" className="break-all font-mono">{attachment.sha256}</bdi></li>
          ))}
        </ul>
      )}
    </section>
  );
}
