import { DocRef, EvidenceChip } from "@/components/ui";
import type { CaseFile, EventKind, FactEvent, PayStatus, SourceType } from "@/lib/types";

export const eventLabels: Record<EventKind, string> = {
  salary_deposit: "إيداع راتب", return_request: "طلب إرجاع", return_executed: "إرجاع منفّذ",
  outgoing_transfer: "تحويل صادر", task: "مهمة تدريب", hours: "ساعات أسبوعية", atm_withdrawal: "سحب من الصراف",
  attendance: "حضور وانصراف", daily_report: "تقرير يومي", payday_confirmation: "إقرار استلام الراتب", course_fee: "رسوم دورة",
};

export const sourceLabels: Record<SourceType, string> = {
  bank_statement: "كشف حساب", bank_receipt: "إيصال تحويل", message_screenshot: "لقطة رسالة",
  contract: "عقد", gosi_certificate: "بيان التأمينات", trainee_statement: "إفادة المتدرب", task_log: "سجل المهام",
  attendance_log: "سجل الحضور", supervisor_signoff: "اعتماد المشرف", payday_declaration: "إقرار المتدرب", course_receipt: "إيصال دورة",
};

export const payLabels: Record<PayStatus, string> = { received: "استلمته كاملًا", late: "تأخر", partial: "وصل جزء منه", not_received: "لم يصل" };
export const geoLabels = { inside: "داخل نطاق المكتب", outside: "خارج نطاق المكتب", unavailable: "تعذّر التحقق من النطاق", manual: "تسجيل يدوي" };
export const signoffLabels = { approved: "معتمد", pending: "بانتظار اعتماد المشرف", returned: "أُعيد للمراجعة" };

export const statement = (type: SourceType = "trainee_statement"): FactEvent["source"] => ({ type, evidence: "statement", attachmentIds: [] });
export const confirmed = (c: CaseFile) => c.events.filter((e) => e.confirmedByUser);
export const ordered = (c: CaseFile) => confirmed(c).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

export function FactSource({ c, id, evidence, link = true }: {
  c: CaseFile; id: string; evidence?: FactEvent["source"]["evidence"]; link?: boolean;
}) {
  const e = c.events.find((event) => event.id === id);
  if (!e) return null;
  const ref = <DocRef index={id} />;
  return <span className="flex flex-wrap items-center gap-2">
    {link ? <a className="text-diwan underline underline-offset-4" href={`/case/${encodeURIComponent(c.id)}#${encodeURIComponent(id)}`}>{ref}</a> : ref}
    <span>{eventLabels[e.kind]}</span> <EvidenceChip level={evidence ?? e.source.evidence} />
  </span>;
}

export function LtrText({ text }: { text: string }) {
  return text.split(/([0-9][0-9,.:/%-]*(?:W[0-9]+)?)/g).map((part, index) =>
    index % 2 ? <bdi dir="ltr" key={index} className="tabular-nums">{part}</bdi> : part);
}
