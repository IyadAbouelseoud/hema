import type { CaseFile, FactEvent, FindingCode } from "@/lib/types";
import { SARA } from "./sara";

// S1–S8 (blueprint §8) + S9–S13 (blueprint-v2 §6). Shared by Vitest (tests/engine.test.ts) and the /tests page.
export interface Scenario {
  id: string; titleAr: string; input: CaseFile;
  expect: { month?: string; retainedDocumented?: number; retainedPerStatement?: number; mustInclude: FindingCode[]; mustExclude?: FindingCode[]; supervisionGapPct?: number };
}

const base = (events: FactEvent[]): CaseFile => ({
  id: "s", traineeAlias: "متدرب افتراضي", registeredWage: 4000, contractWage: 4000,
  contractDate: "2026-11-01", registrationDate: "2026-11-03", trainingPlan: [], attachments: [], createdAt: "2026-12-04T00:00:00.000Z", events,
});
const D = (amount: number): FactEvent => ({ id: "dep", kind: "salary_deposit", date: "2026-11-27", amount, source: { type: "bank_statement", evidence: "documented", attachmentIds: [] }, confirmedByUser: true });
const R = (amount: number): FactEvent => ({ id: "req", kind: "return_request", date: "2026-11-27", amount, source: { type: "message_screenshot", evidence: "message", attachmentIds: [] }, confirmedByUser: true });
const X = (amount: number, evidence: "documented" | "statement"): FactEvent => ({ id: "ret", kind: "return_executed", date: "2026-11-28", amount, method: evidence === "documented" ? "transfer" : "cash", source: { type: evidence === "documented" ? "bank_receipt" : "trainee_statement", evidence, attachmentIds: [] }, confirmedByUser: true });
const T = (amount: number): FactEvent => ({ id: "out", kind: "outgoing_transfer", date: "2026-11-28", amount, source: { type: "bank_receipt", evidence: "documented", attachmentIds: [] }, confirmedByUser: true });

const A = (amount: number, date = "2026-11-28"): FactEvent => ({ id: "atm", kind: "atm_withdrawal", date, amount, source: { type: "bank_statement", evidence: "documented", attachmentIds: [] }, confirmedByUser: true });
const CASH = (amount: number): FactEvent => ({ ...X(amount, "statement"), linkedRequestId: "req" });

const M = "2026-11";
// v2 helpers
const ATT = (date: string, hours: number): FactEvent => ({ id: `att-${date}`, kind: "attendance", date, attendance: { checkIn: `${date}T09:00:00+03:00`, checkOut: `${date}T${String(9 + hours).padStart(2, "0")}:00:00+03:00`, geo: "inside" }, source: { type: "attendance_log", evidence: "documented", attachmentIds: [] }, confirmedByUser: true });
const PAY = (status: "late" | "partial" | "not_received", received?: number): FactEvent => ({ id: "pay", kind: "payday_confirmation", date: "2026-11-27", month: M, payday: { month: M, status, expectedAmount: 4000, receivedAmount: received, daysLate: status === "late" ? 6 : undefined }, source: { type: "payday_declaration", evidence: "statement", attachmentIds: [] }, confirmedByUser: true });
const REP = (date: string): FactEvent => ({ id: `rep-${date}`, kind: "daily_report", date, report: { summaryAr: "بحث قانوني", inPlan: false, signoff: { status: "pending" } }, source: { type: "supervisor_signoff", evidence: "statement", attachmentIds: [] }, confirmedByUser: true });
const WEEK = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"];
export const SCENARIOS: Scenario[] = [
  { id: "S1", titleAr: "شهر سليم", input: base([D(4000)]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["NO_ISSUE"] } },
  { id: "S2", titleAr: "طلب إرجاع لم يُنفَّذ", input: base([D(4000), R(3000)]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["REQUEST_NOT_EXECUTED"], mustExclude: ["RETAINED_BELOW_REGISTERED"] } },
  { id: "S3", titleAr: "إرجاع جزئي بتحويل", input: base([D(4000), X(2500, "documented")]), expect: { month: M, retainedDocumented: 1500, mustInclude: ["RETAINED_BELOW_REGISTERED", "RETURN_OVER_HALF"] } },
  { id: "S4", titleAr: "إرجاع نقدي بإفادة فقط", input: base([D(4000), X(3000, "statement")]), expect: { month: M, retainedDocumented: 4000, retainedPerStatement: 1000, mustInclude: ["STATEMENT_ONLY_RETURN"], mustExclude: ["RETURN_OVER_HALF"] } },
  { id: "S5", titleAr: "تحويل مجهول السبب", input: base([D(4000), T(3000)]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["UNKNOWN_TRANSFER"], mustExclude: ["RETAINED_BELOW_REGISTERED"] } },
  { id: "S6", titleAr: "إرجاع كامل", input: base([D(4000), X(4000, "documented")]), expect: { month: M, retainedDocumented: 0, mustInclude: ["RETURN_OVER_HALF", "RETAINED_BELOW_REGISTERED"] } },
  { id: "S7", titleAr: "ملف سارة الكامل", input: SARA, expect: { month: M, retainedDocumented: 1000, supervisionGapPct: 60, mustInclude: ["SUPERVISION_GAP", "HOURS_OVER_LIMIT", "REGISTRATION_DELAY", "RETAINED_BELOW_REGISTERED"] } },
  { id: "S8", titleAr: "إرجاع نقدي مدعوم بقرينة (سحب صراف)", input: base([D(4000), R(3000), A(3000), CASH(3000)]), expect: { month: M, retainedDocumented: 4000, retainedPerStatement: 1000, mustInclude: ["CIRCUMSTANTIAL_RETURN"], mustExclude: ["STATEMENT_ONLY_RETURN", "RETURN_OVER_HALF", "REQUEST_NOT_EXECUTED"] } },
  // ---- v2 (blueprint-v2 §6) ----
  { id: "S9", titleAr: "أسبوع دون الحد الأدنى لساعات التدريب (نزاهة التدريب)", input: base([D(4000), ...WEEK.map((d) => ATT(d, 4))]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["HOURS_BELOW_MIN"], mustExclude: ["HOURS_OVER_LIMIT", "NO_ISSUE"] } },
  { id: "S10", titleAr: "إقرار: لم أستلم الراتب", input: base([PAY("not_received")]), expect: { mustInclude: ["PAY_NOT_RECEIVED"], mustExclude: ["NO_ISSUE"] } },
  { id: "S11", titleAr: "إقرار: استلام جزئي للراتب", input: base([D(2000), PAY("partial", 2000)]), expect: { month: M, retainedDocumented: 2000, mustInclude: ["PAY_PARTIAL", "RETAINED_BELOW_REGISTERED"] } },
  { id: "S12", titleAr: "تقارير يومية بانتظار اعتماد المشرف", input: base([D(4000), REP("2026-11-02"), REP("2026-11-03")]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["REPORTS_UNSIGNED"], mustExclude: ["NO_ISSUE"] } },
  { id: "S13", titleAr: "إقرار: تأخر الراتب", input: base([D(4000), PAY("late")]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["PAY_LATE"], mustExclude: ["RETAINED_BELOW_REGISTERED"] } },
];
