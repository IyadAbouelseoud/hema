import type { CaseFile, FactEvent } from "@/lib/types";

// «سارة» — FICTIONAL demo case (blueprint §2). نموذج افتراضي. Never replace with real data.
const doc = (type: FactEvent["source"]["type"], note?: string) => ({ type, evidence: "documented" as const, attachmentIds: [], note });
const msg = { type: "message_screenshot" as const, evidence: "message" as const, attachmentIds: [] };
const stmt = (note?: string) => ({ type: "trainee_statement" as const, evidence: "statement" as const, attachmentIds: [], note });

const PLAN = ["صياغة المذكرات", "حضور الجلسات", "البحث القانوني", "استشارات العملاء"];
const OUTSIDE = ["مشاوير خاصة", "توصيل مستندات", "الاستقبال"];

const tasks: FactEvent[] = Array.from({ length: 20 }, (_, i) => {
  const inPlan = i < 8; // 8 in plan, 12 outside → 60%
  const day = String(1 + (i % 28)).padStart(2, "0");
  return {
    id: `t${i + 1}`, kind: "task", date: `2026-${i < 10 ? "10" : "11"}-${day}`,
    task: inPlan ? { title: PLAN[i % 4], inPlan: true, planItem: PLAN[i % 4] } : { title: OUTSIDE[i % 3], inPlan: false },
    source: { type: "task_log", evidence: "statement", attachmentIds: [], note: "سجل مهام موقّع من المتدربة" },
    confirmedByUser: true,
  };
});

export const SARA: CaseFile = {
  id: "sara-demo", traineeAlias: "سارة (افتراضي)",
  registeredWage: 4000, contractWage: 4000,
  contractDate: "2026-09-01", registrationDate: "2026-09-12",
  trainingPlan: PLAN,
  attachments: [],
  createdAt: "2026-12-04T00:00:00.000Z",
  events: [
    { id: "oct-dep", kind: "salary_deposit", date: "2026-10-27", month: "2026-10", amount: 4000, method: "transfer", source: doc("bank_statement"), confirmedByUser: true },
    { id: "oct-req", kind: "return_request", date: "2026-10-27", month: "2026-10", amount: 3000, counterparty: { label: "مدير المكتب", identitySource: "message" }, source: msg, confirmedByUser: true },
    { id: "oct-cash", kind: "return_executed", date: "2026-10-29", month: "2026-10", amount: 3000, method: "cash", linkedRequestId: "oct-req", counterparty: { label: "مدير المكتب", identitySource: "statement" }, source: stmt("إفادة سارة: سلّمت المبلغ نقدًا"), confirmedByUser: true },
    { id: "nov-dep", kind: "salary_deposit", date: "2026-11-27", month: "2026-11", amount: 4000, method: "transfer", source: doc("bank_statement"), confirmedByUser: true },
    { id: "nov-req", kind: "return_request", date: "2026-11-27", month: "2026-11", amount: 3000, counterparty: { label: "مدير المكتب", identitySource: "message" }, source: msg, confirmedByUser: true },
    { id: "nov-trf", kind: "return_executed", date: "2026-11-28", month: "2026-11", amount: 3000, method: "transfer", linkedRequestId: "nov-req", counterparty: { label: "خ. م.", identitySource: "statement" }, source: doc("bank_receipt", "المبلغ والتاريخ من الإيصال؛ هوية المستلم من إفادة سارة"), aiSuggested: true, confirmedByUser: true },
    ...tasks,
    { id: "hrs-1116", kind: "hours", date: "2026-11-16", hours: 55, source: stmt("سجل ساعات"), confirmedByUser: true },
  ],
};

/** Demo start state: the Nov receipt is not yet added (it is uploaded live in the demo, §13 step 2). */
export const SARA_DEMO_START: CaseFile = { ...SARA, events: SARA.events.filter((e) => e.id !== "nov-trf") };
