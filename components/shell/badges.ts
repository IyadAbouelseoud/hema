"use client";
// Counts shown beside each service in the side panel: what is waiting for this account on that page.
import type { Account } from "@/lib/domain/types";
import type { DataState } from "@/lib/store";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { REPORT_DUE_DAY, addMonths, circularsFor, daysUntil, agreementReady, deadline, escalation, monthKey, trainingYear, yearOneCoverage } from "@/lib/domain/rules";
import { awaiting } from "@/lib/threads";

export interface Badge { n: number; urgent?: boolean }

/** Threads the account can see. */
export function visibleThreads(account: Account, s: DataState) {
  if (account.role === "authority") return s.threads;
  if (account.role === "trainee") return s.threads.filter((t) => t.traineeId === account.refId && t.parties.includes("trainee"));
  if (account.role === "office") {
    const office = SUPERVISORS.find((x) => x.id === account.refId)?.officeId;
    return s.threads.filter((t) => t.officeId === office && t.parties.includes("office"));
  }
  return [];
}

export function navBadges(account: Account, s: DataState, now: Date): Record<string, Badge> {
  const out: Record<string, Badge> = {};
  const put = (href: string, n: number, urgent = false) => { if (n > 0) out[href] = { n, urgent }; };
  const msgs = visibleThreads(account, s).filter((t) => awaiting(t, s.messages, account.role)).length;

  if (account.role === "trainee") {
    const t = s.trainees.find((x) => x.id === account.refId);
    const tasks = s.tasks.filter((k) => k.traineeId === account.refId && (k.status === "assigned" || k.status === "in_progress"));
    put("/trainee/plan", tasks.length, tasks.some((k) => deadline(k, now).state === "overdue"));
    const month = addMonths(monthKey(now), -1);
    const r = s.reports.find((x) => x.traineeId === account.refId && x.month === month);
    if (t?.stage === "training" && (!r || r.status === "draft" || r.status === "returned")) put("/trainee/report", 1, r?.status === "returned" || now.getUTCDate() > REPORT_DUE_DAY - 3);
    put("/trainee/messages", msgs, true);
    const app = s.licenceApps.find((a) => a.traineeId === account.refId);
    if (app && (app.step === "ready" || app.step === "payment")) put("/trainee/licence", 1, true);
  }
  if (account.role === "office") {
    const sup = SUPERVISORS.find((x) => x.id === account.refId);
    const mine = s.trainees.filter((t) => t.supervisorId === account.refId).map((t) => t.id);
    put("/office/trainees", s.reports.filter((r) => r.status === "submitted" && mine.includes(r.traineeId)).length);
    put("/office/tasks", s.tasks.filter((k) => k.status === "done" && mine.includes(k.traineeId)).length);
    put("/office/messages", msgs, true);
    const sign = s.licenceApps.filter((a) => a.step === "supervisor" && mine.includes(a.traineeId)).length
      + s.placements.filter((p) => p.status === "proposed" && ((mine.includes(p.traineeId) && !p.agreement?.home) || (p.hostOfficeId === sup?.officeId && !p.agreement?.host))).length;
    put("/office", sign, true);
  }
  if (account.role === "authority") {
    const groups = new Set(s.reports.filter((r) => r.status !== "draft")
      .flatMap((r) => r.sessions.filter((x) => (x.check === "review" || x.check === "unavailable") && !x.evidenceThreadId).map(() => r.traineeId)));
    put("/authority/reports", groups.size);
    const cases = s.trainees.filter((t) => t.stage === "training").filter((t) => escalation(t, s.reports, s.justifications, s.contacts, now).stage !== "on_track");
    put("/authority/escalations", cases.length, cases.some((t) => escalation(t, s.reports, s.justifications, s.contacts, now).stage === "referred"));
    put("/authority/messages", msgs, true);
    const uncovered = s.trainees.filter((t) => t.stage === "training" && t.planId && t.officeId && trainingYear(t, now) === 1)
      .flatMap((t) => yearOneCoverage(t, PLANS.find((p) => p.id === t.planId)!, OFFICES.find((o) => o.id === t.officeId)!, s.placements).filter((c) => c.by === "none" && !c.placement)).length;
    put("/authority/coverage", uncovered + s.placements.filter((p) => p.status === "proposed" && agreementReady(p)).length);
    put("/authority/licences", s.licenceApps.filter((a) => a.step === "authority").length, true);
  }
  if (account.role !== "authority" && account.role !== "inspector") {
    const base = account.role === "trainee" ? "/trainee" : "/office";
    put(`${base}/circulars`, circularsFor(s.circulars, account.role).filter((c) => !c.readBy[account.id]).length);
    put(`${base}/requests`, s.requests.filter((r) => r.accountId === account.id && r.status === "needs_info").length, true);
  }
  if (account.role === "authority") {
    const open = s.requests.filter((r) => r.status === "open" || r.status === "in_review");
    put("/authority/requests", open.length, open.some((r) => daysUntil(r.dueBy, now) < 0));
  }
  if (account.role === "inspector") put("/inspector", s.inspections.filter((i) => i.status === "scheduled").length);
  return out;
}
