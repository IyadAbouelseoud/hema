"use client";
// Year-one coverage list: one row per case type, showing who covers it practically. Same component in every portal.
import { Building2, CircleDashed, Repeat } from "lucide-react";
import type { Office, Placement, Plan, Trainee } from "@/lib/domain/types";
import { OFFICES } from "@/lib/data/seed";
import { dateLabel, hostName, planProgress, yearOneCoverage } from "@/lib/domain/rules";
import type { MonthlyReport, Task } from "@/lib/domain/types";
import { Chip } from "@/components/ui";

const PLACEMENT_WORD: Record<Placement["status"], string> = { proposed: "اتفاقية قيد التوقيع", scheduled: "مجدول", active: "جارٍ الآن", done: "مكتمل" };

export function CoverageList({ t, plan, office, placements, tasks, reports, compact = false }: {
  t: Trainee; plan: Plan; office: Office; placements: Placement[]; tasks: Task[]; reports: MonthlyReport[]; compact?: boolean;
}) {
  const rows = yearOneCoverage(t, plan, office, placements);
  const prog = planProgress(plan, tasks.filter((k) => k.traineeId === t.id), reports.filter((r) => r.traineeId === t.id));
  return (
    <ul className={compact ? "space-y-2" : "card divide-y divide-line"}>
      {rows.map(({ item, by, placement }) => {
        const p = prog.find((x) => x.item.id === item.id)!;
        const host = placement && hostName(placement, OFFICES);
        const Icon = by === "office" ? Building2 : by === "placement" ? Repeat : CircleDashed;
        return (
          <li key={item.id} className={compact ? "flex flex-wrap items-center justify-between gap-2 text-[14px]" : "grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center"}>
            <span className="flex items-start gap-3">
              <Icon size={18} className={`mt-1 shrink-0 ${by === "none" ? "text-risk" : "text-primary"}`} aria-hidden="true" />
              <span>
                <span className="block font-semibold">{item.title} <span className="num text-[13px] font-normal text-ink-3">{p.done} / {item.requiredCount} {item.unit}</span></span>
                <span className="text-[13px] text-ink-2">
                  {by === "office" && `لدى ${office.name}`}
                  {by === "placement" && host && placement && <>تدريب تكميلي لدى {host}{placement.hostSupervisor ? ` بإشراف ${placement.hostSupervisor}` : ""} · {dateLabel(placement.from)} إلى {dateLabel(placement.to)}</>}
                  {by === "none" && (placement ? `اتفاقية تدريب تكميلي لدى ${host} بانتظار اكتمال التوقيعات.` : "لا يتعامل معها المكتب. بانتظار اتفاقية تدريب تكميلي تعتمدها الهيئة.")}
                </span>
              </span>
            </span>
            {by === "office" && <Chip tone="ok">يغطيه المكتب</Chip>}
            {by === "placement" && placement && <Chip tone={placement.status === "done" ? "ok" : placement.status === "active" ? "info" : "neutral"}>تكميلي · {PLACEMENT_WORD[placement.status]}</Chip>}
            {by === "none" && (placement ? <Chip tone="warn">{PLACEMENT_WORD.proposed}</Chip> : <Chip tone="risk">غير مغطّى</Chip>)}
          </li>
        );
      })}
    </ul>
  );
}
