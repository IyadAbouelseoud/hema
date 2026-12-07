"use client";
// Year-one coverage list: one row per case type, showing who covers it practically. Same component in every portal.
// Each row reads left to right as one sentence: case type, its status beside it, then who covers it and the count.
import { AlertTriangle, Check, Clock, FilePen } from "lucide-react";
import type { Office, Placement, Plan, Trainee } from "@/lib/domain/types";
import { OFFICES } from "@/lib/data/seed";
import { dateLabel, hostName, planProgress, yearOneCoverage } from "@/lib/domain/rules";
import type { MonthlyReport, Task } from "@/lib/domain/types";
import { Chip, Meter, type Tone } from "@/components/ui";

export type CoverageState = "office" | "active" | "scheduled" | "complete" | "short" | "proposed" | "none";
export const COVERAGE_WORD: Record<CoverageState, string> = {
  office: "يغطيه المكتب", active: "تكميلي · جارٍ الآن", scheduled: "تكميلي · مجدول", complete: "تكميلي · اكتمل العدد",
  short: "انتهت الفترة قبل اكتمال العدد", proposed: "اتفاقية قيد التوقيع", none: "غير مغطّى",
};
const TONE: Record<CoverageState, Tone> = { office: "ok", active: "info", scheduled: "neutral", complete: "ok", short: "warn", proposed: "warn", none: "risk" };
const MARK: Record<CoverageState, { icon: typeof Check; cls: string }> = {
  office: { icon: Check, cls: "bg-ok-wash text-ok" }, complete: { icon: Check, cls: "bg-ok-wash text-ok" },
  active: { icon: Clock, cls: "bg-info-wash text-info" }, scheduled: { icon: Clock, cls: "bg-line-soft text-ink-2" },
  short: { icon: AlertTriangle, cls: "bg-warn-wash text-warn" }, proposed: { icon: FilePen, cls: "bg-warn-wash text-warn" },
  none: { icon: AlertTriangle, cls: "bg-risk-wash text-risk" },
};

/** Coverage rows with progress, and the single status each row shows everywhere. */
export function coverageRows(t: Trainee, plan: Plan, office: Office, placements: Placement[], tasks: Task[], reports: MonthlyReport[]) {
  const prog = planProgress(plan, tasks.filter((k) => k.traineeId === t.id), reports.filter((r) => r.traineeId === t.id));
  const done = Object.fromEntries(prog.map((p) => [p.item.id, p.done]));
  return yearOneCoverage(t, plan, office, placements, done).map((row) => {
    const p = prog.find((x) => x.item.id === row.item.id)!;
    const state: CoverageState = row.by === "office" ? "office"
      : row.by === "none" ? (row.placement ? "proposed" : "none")
      : row.short ? "short"
      : row.placement!.status === "done" ? "complete" : row.placement!.status === "active" ? "active" : "scheduled";
    return { ...row, state, done: p.done, pct: p.pct, missing: Math.max(0, row.item.requiredCount - p.done) };
  });
}

export function CoverageList({ t, plan, office, placements, tasks, reports, compact = false }: {
  t: Trainee; plan: Plan; office: Office; placements: Placement[]; tasks: Task[]; reports: MonthlyReport[]; compact?: boolean;
}) {
  const rows = coverageRows(t, plan, office, placements, tasks, reports);
  return (
    <ul className={compact ? "divide-y divide-line-soft" : "card divide-y divide-line-soft"}>
      {rows.map(({ item, state, placement, done, pct, missing }) => {
        const host = placement && hostName(placement, OFFICES);
        const M = MARK[state];
        return (
          <li key={item.id} className={`flex gap-3 ${compact ? "py-2.5" : "px-4 py-3"}`}>
            <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-[6px] ${M.cls}`} aria-hidden="true"><M.icon size={15} strokeWidth={2} /></span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[14px] font-semibold">{item.title}</span>
                <Chip tone={TONE[state]}>{state === "short" ? `انتهت الفترة · ينقص ${missing}` : COVERAGE_WORD[state]}</Chip>
                <span className="num ms-auto text-[12.5px] text-ink-3"><span className="font-semibold text-ink">{done}</span> / {item.requiredCount} {item.unit}</span>
              </p>
              <p className="mt-0.5 text-[12.5px] text-ink-2">
                {state === "office" && `لدى ${office.name}`}
                {(state === "active" || state === "scheduled" || state === "complete" || state === "short") && placement && <>لدى {host}{placement.hostSupervisor ? ` بإشراف ${placement.hostSupervisor}` : ""} · <span className="num">{dateLabel(placement.from)}</span> إلى <span className="num">{dateLabel(placement.to)}</span></>}
                {state === "short" && <span className="block text-warn">انتهت الفترة بـ<span className="num">{done}</span> من <span className="num">{item.requiredCount}</span>. تحتاج فترة إضافية تقترحها الهيئة قبل نهاية السنة الأولى.</span>}
                {state === "proposed" && `لدى ${host} · بانتظار اكتمال التوقيعات`}
                {state === "none" && "لا يتعامل معها المكتب. تقترح الهيئة مكتبًا مضيفًا."}
              </p>
              <div className="mt-1.5 max-w-56"><Meter pct={pct} tone={pct >= 100 ? "ok" : state === "short" ? "warn" : "primary"} /></div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
