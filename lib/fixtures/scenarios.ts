import type { CaseFile, FactEvent, FindingCode } from "@/lib/types";
import { SARA } from "./sara";

// S1–S8 (blueprint §8). Shared by Vitest (tests/engine.test.ts) and the /tests page.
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
export const SCENARIOS: Scenario[] = [
  { id: "S1", titleAr: "شهر سليم", input: base([D(4000)]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["NO_ISSUE"] } },
  { id: "S2", titleAr: "طلب إرجاع لم يُنفَّذ", input: base([D(4000), R(3000)]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["REQUEST_NOT_EXECUTED"], mustExclude: ["RETAINED_BELOW_REGISTERED"] } },
  { id: "S3", titleAr: "إرجاع جزئي بتحويل", input: base([D(4000), X(2500, "documented")]), expect: { month: M, retainedDocumented: 1500, mustInclude: ["RETAINED_BELOW_REGISTERED", "RETURN_OVER_HALF"] } },
  { id: "S4", titleAr: "إرجاع نقدي بإفادة فقط", input: base([D(4000), X(3000, "statement")]), expect: { month: M, retainedDocumented: 4000, retainedPerStatement: 1000, mustInclude: ["STATEMENT_ONLY_RETURN"], mustExclude: ["RETURN_OVER_HALF"] } },
  { id: "S5", titleAr: "تحويل مجهول السبب", input: base([D(4000), T(3000)]), expect: { month: M, retainedDocumented: 4000, mustInclude: ["UNKNOWN_TRANSFER"], mustExclude: ["RETAINED_BELOW_REGISTERED"] } },
  { id: "S6", titleAr: "إرجاع كامل", input: base([D(4000), X(4000, "documented")]), expect: { month: M, retainedDocumented: 0, mustInclude: ["RETURN_OVER_HALF", "RETAINED_BELOW_REGISTERED"] } },
  { id: "S7", titleAr: "ملف سارة الكامل", input: SARA, expect: { month: M, retainedDocumented: 1000, supervisionGapPct: 60, mustInclude: ["SUPERVISION_GAP", "HOURS_OVER_LIMIT", "REGISTRATION_DELAY", "RETAINED_BELOW_REGISTERED"] } },
  { id: "S8", titleAr: "إرجاع نقدي مدعوم بقرينة (سحب صراف)", input: base([D(4000), R(3000), A(3000), CASH(3000)]), expect: { month: M, retainedDocumented: 4000, retainedPerStatement: 1000, mustInclude: ["CIRCUMSTANTIAL_RETURN"], mustExclude: ["STATEMENT_ONLY_RETURN", "RETURN_OVER_HALF", "REQUEST_NOT_EXECUTED"] } },
];
