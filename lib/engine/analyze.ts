import type { Analysis, CaseFile, FactEvent, Figure, Finding, FindingCode, LinkSuggestion, MonthLedger } from "@/lib/types";
import { FINDING_MAP } from "@/lib/legal/map";
import { daysBetween, isDocumented, monthOf, sum } from "./money";
import { ENGINE_VERSION, RULES } from "./rules";

const fmt = (n: number) => n.toLocaleString("en-US");

function finding(code: FindingCode, severity: Finding["severity"], message: string, eventIds: string[], month?: string): Finding {
  const { legalRefIds, routeIds } = FINDING_MAP[code];
  return { code, severity, month, message, eventIds, legalRefIds, routeIds };
}

const srcs = (xs: FactEvent[]): Figure["sources"] => xs.map((e) => ({ eventId: e.id, evidence: e.source.evidence }));

/** S8: a non-documented cash return is «مدعوم بقرينة» if an ATM withdrawal of ~the same amount
 *  happened 0–3 days after the linked request or the month's payday. Never becomes "documented". */
export function isCorroborated(ret: FactEvent, ev: FactEvent[]): boolean {
  if (isDocumented(ret) || ret.method !== "cash") return false;
  const anchors = ev.filter((e) => e.id === ret.linkedRequestId || (e.kind === "salary_deposit" && monthOf(e) === monthOf(ret)));
  return ev.some((w) => w.kind === "atm_withdrawal"
    && Math.abs((w.amount ?? 0) - (ret.amount ?? 0)) <= (ret.amount ?? 0) * RULES.ATM_AMOUNT_TOLERANCE
    && anchors.some((a) => { const d = daysBetween(a.date, w.date); return d >= 0 && d <= RULES.ATM_WINDOW_DAYS; }));
}

function ledgerFor(month: string, c: CaseFile, ev: FactEvent[]): MonthLedger {
  const inMonth = ev.filter((e) => monthOf(e) === month);
  const deposits = inMonth.filter((e) => e.kind === "salary_deposit");
  const executed = inMonth.filter((e) => e.kind === "return_executed");
  const execDoc = executed.filter(isDocumented);
  const execWeak = executed.filter((e) => !isDocumented(e)); // statement, message or circumstantial
  const execCirc = execWeak.filter((e) => isCorroborated(e, ev));
  const linked = new Set(ev.filter((e) => e.kind === "return_executed" && e.linkedRequestId).map((e) => e.linkedRequestId));
  const openReqs = inMonth.filter((e) => e.kind === "return_request" && !linked.has(e.id));

  const deposited = sum(deposits);
  const returnedDocumented = sum(execDoc);
  const returnedStatementOnly = sum(execWeak);
  const retainedDocumented = deposited - returnedDocumented;
  const retainedPerStatement = retainedDocumented - returnedStatementOnly;

  const figures: Figure[] = [
    { label: "الأجر المسجّل في التأمينات", value: c.registeredWage, sources: [] },
    { label: "المودَع", value: deposited, sources: srcs(deposits) },
    { label: "المُرجَع (موثّق)", value: returnedDocumented, sources: srcs(execDoc) },
    { label: "المُرجَع (بإفادة فقط)", value: returnedStatementOnly, sources: srcs(execWeak) },
    { label: "منه مدعوم بقرينة (سحب صراف)", value: sum(execCirc), sources: srcs(execCirc) },
    { label: "طلبات إرجاع لم تُنفَّذ", value: sum(openReqs), sources: srcs(openReqs) },
    { label: "المتبقي (موثّق)", value: retainedDocumented, sources: srcs([...deposits, ...execDoc]) },
    { label: "المتبقي (حسب الإفادة)", value: retainedPerStatement, sources: srcs([...deposits, ...execDoc, ...execWeak]) },
  ];
  return { month, registered: c.registeredWage, deposited, returnedDocumented, returnedStatementOnly,
    requestedNotExecuted: sum(openReqs), returnedCircumstantial: sum(execCirc), retainedDocumented, retainedPerStatement, figures };
}

/** Pure: same input → same output (except generatedAt). Only confirmed events count. */
export function analyzeCase(c: CaseFile, now: Date = new Date()): Analysis {
  const ev = c.events.filter((e) => e.confirmedByUser);
  const moneyKinds = new Set(["salary_deposit", "return_request", "return_executed", "outgoing_transfer"]);
  const months = [...new Set(ev.filter((e) => moneyKinds.has(e.kind)).map(monthOf))].sort();
  const ledgers = months.map((m) => ledgerFor(m, c, ev));
  const findings: Finding[] = [];

  for (const L of ledgers) {
    const inM = ev.filter((e) => monthOf(e) === L.month);
    const ids = (k: string) => inM.filter((e) => e.kind === k).map((e) => e.id);
    if (L.deposited > 0 && L.retainedDocumented < L.registered)
      findings.push(finding("RETAINED_BELOW_REGISTERED", "high",
        `المتبقي الموثّق ${fmt(L.retainedDocumented)} أقل من المسجّل ${fmt(L.registered)}`, [...ids("salary_deposit"), ...ids("return_executed")], L.month));
    else if (L.deposited > 0 && L.retainedPerStatement < L.registered)
      findings.push(finding("RETAINED_BELOW_REGISTERED", "warn",
        `حسب إفادة المتدرب: المتبقي ${fmt(L.retainedPerStatement)} أقل من المسجّل ${fmt(L.registered)} (درجة إثبات: إفادة)`, [...ids("salary_deposit"), ...ids("return_executed")], L.month));
    if (L.deposited > 0 && L.returnedDocumented / L.deposited > RULES.RETURN_OVER_HALF_RATIO)
      findings.push(finding("RETURN_OVER_HALF", "high",
        `المُرجَع الموثّق ${Math.round((L.returnedDocumented / L.deposited) * 1000) / 10}% من الأجر المودَع`, ids("return_executed"), L.month));
    if (L.returnedDocumented + L.returnedStatementOnly > 0)
      findings.push(finding("RETURN_WITHOUT_CONSENT_DOC", "warn", "إرجاع منفَّذ دون مستند موافقة كتابية مرفق", ids("return_executed"), L.month));
    if (L.requestedNotExecuted > 0)
      findings.push(finding("REQUEST_NOT_EXECUTED", "info",
        `طلب إرجاع ${fmt(L.requestedNotExecuted)} محفوظ في السجل — لم يُخفِّض أي رقم`, inM.filter((e) => e.kind === "return_request" && !ev.some((x) => x.linkedRequestId === e.id)).map((e) => e.id), L.month));
    const weak = inM.filter((e) => e.kind === "return_executed" && !isDocumented(e));
    const circ = weak.filter((e) => isCorroborated(e, ev));
    const bare = weak.filter((e) => !circ.includes(e));
    if (circ.length)
      findings.push(finding("CIRCUMSTANTIAL_RETURN", "info", "إرجاع نقدي مدعوم بقرينة (سحب من الصراف بنفس المبلغ) — يبقى خارج الرقم الموثّق", [...circ.map((e) => e.id), ...ev.filter((e) => e.kind === "atm_withdrawal").map((e) => e.id)], L.month));
    if (bare.length)
      findings.push(finding("STATEMENT_ONLY_RETURN", "info", "إرجاع مدعوم بإفادة فقط — يُنصح بإضافة دليل", bare.map((e) => e.id), L.month));
    const unknown = inM.filter((e) => e.kind === "outgoing_transfer");
    if (unknown.length)
      findings.push(finding("UNKNOWN_TRANSFER", "info", "تحويل يحتاج توضيح — لا يُحتسب إرجاعًا", unknown.map((e) => e.id), L.month));
  }

  const tasks = ev.filter((e) => e.kind === "task" && e.task);
  let supervisionGapPct: number | null = null;
  if (tasks.length >= RULES.SUPERVISION_MIN_TASKS) {
    const outside = tasks.filter((e) => !e.task!.inPlan);
    supervisionGapPct = Math.round((outside.length / tasks.length) * 100);
    if (supervisionGapPct >= RULES.SUPERVISION_GAP_PCT)
      findings.push(finding("SUPERVISION_GAP", "warn", `${supervisionGapPct}% من المهام خارج خطة التدريب`, outside.map((e) => e.id)));
  }

  for (const h of ev.filter((e) => e.kind === "hours" && (e.hours ?? 0) > RULES.WEEKLY_HOURS_LIMIT))
    findings.push(finding("HOURS_OVER_LIMIT", "warn", `${h.hours} ساعة في الأسبوع (الحد ${RULES.WEEKLY_HOURS_LIMIT})`, [h.id]));

  if (c.registrationDate) {
    const d = daysBetween(c.contractDate, c.registrationDate);
    if (d > RULES.REGISTRATION_DEADLINE_DAYS)
      findings.push(finding("REGISTRATION_DELAY", "info", `القيد بعد ${d} يومًا من التعاقد (المهلة ${RULES.REGISTRATION_DEADLINE_DAYS} أيام)`, []));
  }

  if (!findings.length) findings.push(finding("NO_ISSUE", "info", "لا توجد ملاحظات", []));
  return { months: ledgers, supervisionGapPct, findings, generatedAt: now.toISOString(), engineVersion: ENGINE_VERSION };
}

/** Candidate links: outgoing transfer 0–7 days after a deposit, amount ±10% of an open request (or ≥40% of deposit). Trainee must confirm. */
export function suggestLinks(c: CaseFile): LinkSuggestion[] {
  const ev = c.events.filter((e) => e.confirmedByUser);
  const linked = new Set(ev.map((e) => e.linkedRequestId).filter(Boolean));
  const open = ev.filter((e) => e.kind === "return_request" && !linked.has(e.id));
  const deposits = ev.filter((e) => e.kind === "salary_deposit");
  const out: LinkSuggestion[] = [];
  for (const t of ev.filter((e) => e.kind === "outgoing_transfer")) {
    const dep = deposits.find((d) => { const n = daysBetween(d.date, t.date); return n >= 0 && n <= RULES.LINK_WINDOW_DAYS; });
    if (!dep) continue;
    const req = open.find((r) => Math.abs((t.amount ?? 0) - (r.amount ?? 0)) <= (r.amount ?? 0) * RULES.LINK_AMOUNT_TOLERANCE)
      ?? ((t.amount ?? 0) >= (dep.amount ?? 0) * RULES.LINK_SHARE_OF_DEPOSIT ? open[0] : undefined);
    if (req) out.push({ transferId: t.id, requestId: req.id, promptAr: `هل هذا التحويل تنفيذ لطلب الإرجاع بتاريخ ${req.date}؟` });
  }
  return out;
}

/** Applies a trainee-confirmed link: outgoing_transfer → return_executed. */
export function confirmLink(c: CaseFile, s: LinkSuggestion): CaseFile {
  return { ...c, events: c.events.map((e) => e.id === s.transferId
    ? { ...e, kind: "return_executed", linkedRequestId: s.requestId, confirmedByUser: true } : e) };
}
