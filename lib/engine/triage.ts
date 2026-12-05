import type { CaseFile, Complaint, ComplaintCategory, EvidenceLevel, FindingCode, TriageResult } from "@/lib/types";
import { analyzeCase } from "./analyze";
import { RULES } from "./rules";

// Rules-based complaint triage (blueprint-v2 §7). The AI route may improve summaryAr/missingAr,
// but completeness, evidence counts and the recommendation ALWAYS come from these rules.
// The recommendation is never "reject": rejection requires two human reviewers.

const CATEGORY_BY_FINDING: Partial<Record<FindingCode, ComplaintCategory>> = {
  RETAINED_BELOW_REGISTERED: "wage_return", RETURN_OVER_HALF: "wage_return", RETURN_WITHOUT_CONSENT_DOC: "wage_return",
  PAY_LATE: "wage_unpaid_late", PAY_PARTIAL: "wage_unpaid_late", PAY_NOT_RECEIVED: "wage_unpaid_late",
  HOURS_OVER_LIMIT: "hours", SUPERVISION_GAP: "supervision", PLAN_COVERAGE_LOW: "supervision", REPORTS_UNSIGNED: "supervision",
  REGISTRATION_DELAY: "registration",
};

export function triageComplaint(k: Complaint, c?: CaseFile, now: Date = new Date()): TriageResult {
  // A complaint may only cite events from its own explicitly linked case.
  const belongsToCase = !!c && k.caseId === c.id && (!c.officeId || c.officeId === k.officeId);
  const linked = belongsToCase ? c!.events.filter((e) => k.eventIds.includes(e.id) && e.confirmedByUser) : [];
  const evidence: Record<EvidenceLevel, number> = { documented: 0, message: 0, circumstantial: 0, statement: 0 };
  for (const e of linked) evidence[e.source.evidence] += 1;
  const findings = belongsToCase && c
    ? analyzeCase(c, now).findings.filter((f) => f.eventIds.some((id) => linked.some((e) => e.id === id)))
    : [];
  const ORDER: ComplaintCategory[] = ["wage_unpaid_late", "wage_return", "hours", "supervision", "registration"];
  const cats = new Set(findings.map((f) => CATEGORY_BY_FINDING[f.code]).filter(Boolean));
  const suggestedCategory = cats.has(k.category) ? k.category : ORDER.find((x) => cats.has(x)) ?? k.category;

  const missingAr: string[] = [];
  let score = 0;
  const words = k.narrativeAr.trim().split(/\s+/).filter(Boolean).length;
  if (words >= 15) score += 20; else missingAr.push("صف ما حدث بجمل واضحة: متى، وماذا طُلب منك، وماذا فعلت");
  if (linked.length) score += 20; else missingAr.push("اربط الشكوى بواقعة واحدة على الأقل من ملف الوقائع");
  if (evidence.documented > 0) score += 30; else if (evidence.message + evidence.circumstantial > 0) score += 20;
  else missingAr.push("أرفق دليلًا إن وُجد: كشف حساب، إيصال، رسالة، أو سجل حضور");
  if (linked.some((e) => e.date)) score += 10;
  if (findings.length) score += 20; else missingAr.push("لم يظهر في الملف رقم أو واقعة تدعم الشكوى بعد");
  const completeness = Math.min(100, score);

  const high = findings.some((f) => f.severity === "high");
  const priority: TriageResult["priority"] = high && evidence.documented > 0 ? "high" : high ? "normal" : findings.length ? "normal" : "low";
  const summaryAr = findings.length
    ? `الشكوى مرتبطة بـ${linked.length} واقعة، وتدعمها ملاحظات المحرك: ${[...new Set(findings.map((f) => f.message))].slice(0, 2).join(" · ")}`
    : `شكوى من ${words} كلمة دون واقعة داعمة في الملف بعد`;
  return {
    completeness, missingAr, suggestedCategory, evidence, priority, summaryAr,
    recommendation: completeness >= RULES.TRIAGE_FORWARD_MIN ? "forward" : "ask_for_info",
    mode: "rules",
  };
}
