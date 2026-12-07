"use client";
// Year-one coverage list: one row per case type, showing who covers it practically. Same component in every portal.
// Each row reads left to right as one sentence: case type, its status beside it, then who covers it and the count.
import { AlertTriangle, Check, Clock, FilePen } from "lucide-react";
import type { Office, Placement, Plan, Trainee } from "@/lib/domain/types";
import { OFFICES } from "@/lib/data/seed";
import { hostName, planProgress, yearOneCoverage } from "@/lib/domain/rules";
import type { MonthlyReport, Task } from "@/lib/domain/types";
import { Chip, type Tone } from "@/components/ui";
import { PeriodStrip, PlanTrack, Ring } from "@/components/progress";
import { appNow } from "@/lib/session";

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
  const mine = tasks.filter((k) => k.traineeId === t.id);
  const myReports = reports.filter((r) => r.traineeId === t.id);
  const now = appNow();
  const complete = rows.filter((r) => r.pct >= 100).length;
  const covered = rows.filter((r) => r.state !== "none" && r.state !== "proposed").length;
  const open = rows.filter((r) => r.state === "none" || r.state === "short").length;
  return (
    <div className={compact ? "" : "card overflow-hidden"}>
      <div className={`flex flex-wrap items-center gap-3 border-b border-line-soft ${compact ? "pb-3" : "bg-bg/60 px-4 py-3"}`}>
        <Ring value={complete} total={rows.length} tone={complete === rows.length ? "ok" : "primary"} />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-bold">أنواع القضايا المكتملة</p>
          <p className="text-[12px] text-ink-3">مغطّاة <b className="num text-ink-2">{covered}</b> من <span className="num">{rows.length}</span>{open > 0 && <> · تحتاج قرارًا <b className="num text-warn">{open}</b></>}</p>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-3" aria-label="مفتاح الألوان">
          <li className="inline-flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-primary" aria-hidden="true" />مهمة</li>
          <li className="inline-flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-info" aria-hidden="true" />جلسة مؤكدة</li>
          <li className="inline-flex items-center gap-1"><span className="size-2.5 rounded-[2px] border border-dashed border-ink-3/60" aria-hidden="true" />متبقٍ</li>
        </ul>
      </div>
      <ul className="divide-y divide-line-soft">
      {rows.map(({ item, state, placement, done, missing }) => {
        const host = placement && hostName(placement, OFFICES);
        const M = MARK[state];
        return (
          <li key={item.id} className={`flex gap-3 ${compact ? "py-3" : "px-4 py-3.5"} ${state === "none" ? "bg-risk-wash/30" : state === "short" ? "bg-warn-wash/30" : ""}`}>
            <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-[8px] ${M.cls}`} aria-hidden="true"><M.icon size={16} strokeWidth={2} /></span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[14px] font-semibold">{item.title}</span>
                <Chip tone={TONE[state]}>{state === "short" ? `انتهت الفترة · ينقص ${missing}` : COVERAGE_WORD[state]}</Chip>
                <span className="num ms-auto text-[12.5px] text-ink-3"><span className="text-[15px] font-bold text-ink">{done}</span> / {item.requiredCount} {item.unit}</span>
              </p>
              <p className="mt-0.5 text-[12.5px] text-ink-2">
                {state === "office" && `لدى ${office.name}`}
                {(state === "active" || state === "scheduled" || state === "complete" || state === "short") && placement && <>لدى {host}{placement.hostSupervisor ? ` بإشراف ${placement.hostSupervisor}` : ""}</>}
                {state === "proposed" && `لدى ${host} · بانتظار اكتمال التوقيعات`}
                {state === "none" && "لا يتعامل معها المكتب. تقترح الهيئة مكتبًا مضيفًا."}
              </p>
              {placement && state !== "office" && state !== "none" && <PeriodStrip from={placement.from} to={placement.to} now={now} />}
              {state === "short" && <p className="mt-1 text-[12.5px] text-warn">انتهت الفترة بـ<span className="num">{done}</span> من <span className="num">{item.requiredCount}</span>. تحتاج فترة إضافية تقترحها الهيئة قبل نهاية السنة الأولى.</p>}
              <div className="mt-2 max-w-md"><PlanTrack item={item} tasks={mine} reports={myReports} tone={state === "short" ? "warn" : state === "none" ? "risk" : "primary"} /></div>
            </div>
          </li>
        );
      })}
      </ul>
    </div>
  );
}
