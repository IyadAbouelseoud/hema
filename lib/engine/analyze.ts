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

  findings.push(...dailyLoopFindings(c, ev, now));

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

// ---------------- v2: daily loop (attendance, reports, payday) ----------------

/** ISO week key "2026-W47" for a yyyy-mm-dd date (UTC). */
export function isoWeek(date: string): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;                // Mon=0
  d.setUTCDate(d.getUTCDate() - day + 3);             // Thursday of this week
  const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - firstThu.getTime()) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** Minutes of one attendance record (0 if not checked out). */
export function attendanceMinutes(e: FactEvent): number {
  const a = e.attendance;
  if (!a) return 0;
  if (a.minutes !== undefined) return a.minutes;
  if (!a.checkOut) return 0;
  return Math.max(0, Math.round((Date.parse(a.checkOut) - Date.parse(a.checkIn)) / 60000));
}

/** The contract models one attendance record per working day. Keep one record per
 *  date so duplicates cannot inflate hours; prefer a completed record over an
 *  earlier check-in-only duplicate, and otherwise keep the first record. */
function oneAttendancePerDay(events: FactEvent[]): FactEvent[] {
  const byDate = new Map<string, FactEvent>();
  const isComplete = (e: FactEvent) => Boolean(e.attendance?.checkOut) || e.attendance?.minutes !== undefined;
  for (const e of events.filter((x) => x.kind === "attendance")) {
    const date = e.date.slice(0, 10);
    const existing = byDate.get(date);
    if (!existing || (!isComplete(existing) && isComplete(e))) byDate.set(date, e);
  }
  return [...byDate.values()];
}

/** Weekly hours from attendance (preferred) or legacy weekly "hours" events. */
export function weeklyHours(ev: FactEvent[]): { week: string; hours: number; eventIds: string[]; complete: boolean }[] {
  const byWeek = new Map<string, { mins: number; ids: string[]; days: Set<string> }>();
  for (const e of oneAttendancePerDay(ev)) {
    const k = isoWeek(e.date);
    const w = byWeek.get(k) ?? { mins: 0, ids: [], days: new Set<string>() };
    w.mins += attendanceMinutes(e);
    w.ids.push(e.id);
    // A check-in without a check-out is not a completed attendance day.
    if (e.attendance?.checkOut || e.attendance?.minutes !== undefined) w.days.add(e.date.slice(0, 10));
    byWeek.set(k, w);
  }
  const out = [...byWeek.entries()].map(([week, w]) => ({ week, hours: Math.round((w.mins / 60) * 10) / 10, eventIds: w.ids, complete: w.days.size >= 5 }));
  for (const h of ev.filter((x) => x.kind === "hours" && x.hours !== undefined))
    if (!byWeek.has(isoWeek(h.date))) out.push({ week: isoWeek(h.date), hours: h.hours!, eventIds: [h.id], complete: true });
  return out.sort((a, b) => a.week.localeCompare(b.week));
}


/** Signed hours use only supervisor-approved daily reports. Logged hours come from attendance. */
export function hoursStatement(c: CaseFile, now: Date): import("@/lib/types").HoursStatement {
  const confirmed = c.events.filter((e) => e.confirmedByUser);
  const attendance = oneAttendancePerDay(confirmed);
  const loggedMinutes = attendance.reduce((total, e) => total + attendanceMinutes(e), 0);
  const signedHours = confirmed
    .filter((e) => e.kind === "daily_report" && e.report?.signoff.status === "approved")
    .reduce((total, e) => total + (e.report?.hours ?? 0), 0);
  const planItemsCovered = [...new Set(confirmed
    .filter((e) => e.kind === "daily_report" && e.report?.signoff.status === "approved" && e.report.inPlan && e.report.planItem)
    .map((e) => e.report!.planItem!))];
  return {
    caseId: c.id, fromOfficeId: c.officeId ?? "",
    loggedHours: Math.round((loggedMinutes / 60) * 10) / 10,
    signedHours: Math.round(signedHours * 10) / 10,
    planItemsCovered, generatedAt: now.toISOString(),
  };
}

/** Neutral supervisor alerts: exactly one row per trainee per week, combining hours and returned reports. */
export function integrityAlerts(cases: CaseFile[], now: Date): {
  caseId: string; traineeAlias: string; week: string;
  type: "hours_below_min" | "report_returned" | "hours_and_reports";
  messageAr: string; eventIds: string[];
}[] {
  const alerts: {
    caseId: string; traineeAlias: string; week: string;
    type: "hours_below_min" | "report_returned" | "hours_and_reports";
    messageAr: string; eventIds: string[];
  }[] = [];
  const today = now.toISOString().slice(0, 10);
  for (const c of cases) {
    const confirmed = c.events.filter((e) => e.confirmedByUser && e.date.slice(0, 10) <= today);
    const byWeek = new Map<string, { hours?: number; hourIds: string[]; returnedIds: string[] }>();
    for (const w of weeklyHours(confirmed)) {
      if (w.complete && w.hours < RULES.WEEKLY_HOURS_MIN) {
        const entry = byWeek.get(w.week) ?? { hourIds: [], returnedIds: [] };
        entry.hours = w.hours;
        entry.hourIds = w.eventIds;
        byWeek.set(w.week, entry);
      }
    }
    for (const e of confirmed.filter((x) => x.kind === "daily_report" && x.report?.signoff.status === "returned")) {
      const week = isoWeek(e.date);
      const entry = byWeek.get(week) ?? { hourIds: [], returnedIds: [] };
      entry.returnedIds.push(e.id);
      byWeek.set(week, entry);
    }
    for (const [week, entry] of byWeek) {
      const hasHours = entry.hours !== undefined;
      const hasReturned = entry.returnedIds.length > 0;
      const type = hasHours && hasReturned ? "hours_and_reports" : hasHours ? "hours_below_min" : "report_returned";
      const parts = [
        hasHours ? `سُجّلت ${entry.hours} ساعة، دون الحد التدريبي البالغ ${RULES.WEEKLY_HOURS_MIN} ساعة` : "",
        hasReturned ? `أُعيد ${entry.returnedIds.length} تقرير يومي للمراجعة` : "",
      ].filter(Boolean);
      alerts.push({
        caseId: c.id, traineeAlias: c.traineeAlias, week, type,
        messageAr: `${parts.join("؛ ")} في الأسبوع ${week}. يُرجى مراجعة السجل مع المتدرب والاطلاع على ملاحظات المشرف.`,
        eventIds: [...entry.hourIds, ...entry.returnedIds],
      });
    }
  }
  return alerts.sort((a, b) => a.week.localeCompare(b.week) || a.caseId.localeCompare(b.caseId));
}

function dailyLoopFindings(c: CaseFile, ev: FactEvent[], now: Date): Finding[] {
  const out: Finding[] = [];

  // Hours below the training minimum — only for complete weeks (5 attendance days) or weekly "hours" logs.
  for (const w of weeklyHours(ev).filter((w) => w.complete && w.hours < RULES.WEEKLY_HOURS_MIN))
    out.push(finding("HOURS_BELOW_MIN", "warn", `${w.hours} ساعة مسجّلة في الأسبوع ${w.week} (الحد الأدنى للتدريب ${RULES.WEEKLY_HOURS_MIN})`, w.eventIds));

  // Over the weekly limit, from attendance (legacy weekly "hours" events are handled above).
  for (const w of weeklyHours(ev).filter((w) => w.hours > RULES.WEEKLY_HOURS_LIMIT && ev.find((e) => e.id === w.eventIds[0])?.kind === "attendance"))
    out.push(finding("HOURS_OVER_LIMIT", "warn", `${w.hours} ساعة في الأسبوع ${w.week} (الحد ${RULES.WEEKLY_HOURS_LIMIT})`, w.eventIds));

  // Payday declarations («إقرار استلام الراتب»). Silence is NEVER treated as "received".
  for (const p of ev.filter((e) => e.kind === "payday_confirmation" && e.payday)) {
    const d = p.payday!;
    if (d.status === "late") out.push(finding("PAY_LATE", "warn", `أفاد المتدرب بتأخر أجر ${d.month}${d.daysLate ? ` ${d.daysLate} يومًا` : ""}${c.expectedPayday ? ` (موعد الاستحقاق يوم ${c.expectedPayday})` : ""}`, [p.id], d.month));
    if (d.status === "partial") {
      const expected = d.expectedAmount ?? c.contractWage;
      const message = d.receivedAmount === undefined
        ? `أفاد المتدرب باستلام جزء من أجر ${d.month}، لكن المبلغ المستلم لم يُحدَّد (المتوقع ${fmt(expected)})`
        : `أفاد المتدرب باستلام ${fmt(d.receivedAmount)} من ${fmt(expected)} عن ${d.month}`;
      out.push(finding("PAY_PARTIAL", "high", message, [p.id], d.month));
    }
    if (d.status === "not_received") out.push(finding("PAY_NOT_RECEIVED", "high", `أفاد المتدرب بعدم استلام أجر ${d.month}`, [p.id], d.month));
  }

  // Reports waiting for the supervisor's sign-off.
  const stale = ev.filter((e) => e.kind === "daily_report" && e.report?.signoff.status === "pending" && daysBetween(e.date, now.toISOString().slice(0, 10)) > RULES.SIGNOFF_PENDING_DAYS);
  if (stale.length) out.push(finding("REPORTS_UNSIGNED", "info", `${stale.length} تقرير يومي بانتظار اعتماد المشرف أكثر من ${RULES.SIGNOFF_PENDING_DAYS} أيام`, stale.map((e) => e.id)));

  // Plan coverage: are the plan items actually being trained?
  const inPlan = ev.filter((e) => (e.kind === "daily_report" && e.report?.inPlan) || (e.kind === "task" && e.task?.inPlan));
  if (c.trainingPlan.length && inPlan.length >= RULES.PLAN_COVERAGE_MIN_REPORTS) {
    const covered = new Set(inPlan.map((e) => e.report?.planItem ?? e.task?.planItem).filter(Boolean));
    const pct = Math.round((c.trainingPlan.filter((p) => covered.has(p)).length / c.trainingPlan.length) * 100);
    if (pct < RULES.PLAN_COVERAGE_MIN_PCT)
      out.push(finding("PLAN_COVERAGE_LOW", "warn", `${pct}% فقط من بنود خطة التدريب ظهرت في السجل`, inPlan.map((e) => e.id)));
  }
  return out;
}
