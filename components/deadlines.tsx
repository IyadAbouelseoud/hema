"use client";
// Deadlines: the same chip, time bar and two-week strip in every portal that shows a task.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarClock, Gavel } from "lucide-react";
import type { Task } from "@/lib/domain/types";
import type { NajizHearing } from "@/lib/data/seed";
import { dateLabel, dayName, deadline, isoDay, taskDeadline } from "@/lib/domain/rules";

const CHIP = {
  overdue: "bg-risk text-white",
  soon: "bg-warn-wash text-warn ring-1 ring-warn/25",
  later: "bg-line-soft text-ink-2",
  closed: "bg-ok-wash text-ok",
};

export function DeadlineChip({ task, now }: { task: Task; now: Date }) {
  const d = deadline(task, now);
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-semibold ${CHIP[d.state]}`}>
      <CalendarClock size={12} aria-hidden="true" /> <span className="num">{d.label}</span>
    </span>
  );
}

/** How much of the time the supervisor gave has been used. Fills toward the deadline; red once past it. */
export function TimeBar({ task, now }: { task: Task; now: Date }) {
  const start = new Date(task.assignedAt ?? `${task.month}-01T08:00:00+03:00`).getTime();
  const end = taskDeadline(task).getTime();
  const d = deadline(task, now);
  const pct = d.state === "closed" ? 100 : Math.max(2, Math.min(100, ((now.getTime() - start) / Math.max(1, end - start)) * 100));
  const color = d.state === "overdue" ? "bg-risk" : d.state === "soon" ? "bg-warn" : d.state === "closed" ? "bg-ok" : "bg-primary";
  return (
    <span className="block h-1 overflow-hidden rounded-full bg-line-soft" role="img" aria-label={`استُهلك ${Math.round(pct)}% من المدة`}>
      <span className={`block h-full rounded-full ${color} bar-grow`} style={{ width: `${pct}%` }} />
    </span>
  );
}

export const dueText = (t: Task) => `${dayName(t.due)} ${dateLabel(t.due)} · ${t.dueTime ?? "23:59"}`;

/** Two weeks from today: task deadlines and Najiz hearings. Hover or focus a day for its details; select it for the agenda with links. */
export function WeekStrip({ tasks, hearings, now, dark = false }: { tasks: Task[]; hearings: NajizHearing[]; now: Date; dark?: boolean }) {
  const days = Array.from({ length: 14 }, (_, i) => isoDay(new Date(now.getTime() + i * 864e5)));
  const open = tasks.filter((t) => t.status === "assigned" || t.status === "in_progress");
  const overdue = open.filter((t) => deadline(t, now).state === "overdue");
  const shown = tasks.filter((t) => days.includes(t.due));
  const itemsOn = (d: string) => [
    ...hearings.filter((h) => h.date === d).map((h) => ({ kind: "hearing" as const, at: h.time, h })),
    ...shown.filter((t) => t.due === d).map((t) => ({ kind: "task" as const, at: t.dueTime ?? "23:59", t })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const firstBusy = days.find((d) => itemsOn(d).length) ?? days[0];
  const [sel, setSel] = useState(firstBusy);
  const [peek, setPeek] = useState<string | null>(null);
  useEffect(() => {
    if (!peek) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPeek(null); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [peek]);
  const muted = dark ? "text-white/60" : "text-ink-3";
  const agenda = itemsOn(sel);

  return (
    <div>
      <div className="-mx-1 overflow-x-auto px-1 pb-1 sm:mx-0 sm:overflow-visible sm:px-0">
        <ol className="grid min-w-[640px] grid-cols-14 gap-1.5 sm:min-w-0" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
          {days.map((d, i) => {
            const items = itemsOn(d);
            const weekend = [5, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay());
            const today = i === 0;
            const on = sel === d;
            const base = today ? (dark ? "bg-white text-deep" : "bg-deep text-white") : dark ? "bg-white/[0.06] hover:bg-white/[0.12]" : "bg-bg hover:bg-line-soft";
            return (
              <li key={d} className="relative min-w-0" onMouseEnter={() => setPeek(d)} onMouseLeave={() => setPeek(null)}>
                <button type="button" aria-pressed={on} onClick={() => setSel(d)} onFocus={() => setPeek(d)} onBlur={() => setPeek(null)}
                  aria-label={`${dayName(d)} ${dateLabel(d)}: ${items.length ? `${items.length} مواعيد` : "لا مواعيد"}`}
                  className={`flex w-full flex-col items-center rounded-[8px] px-1 pb-1.5 pt-2 text-center transition-colors ${base} ${weekend && !today && !items.length ? "opacity-60" : ""} ${on ? (dark ? "ring-2 ring-[#E9B48F] ring-offset-2 ring-offset-deep" : "ring-2 ring-brick ring-offset-2") : ""}`}>
                  <span className={`block text-[10.5px] ${today ? "" : muted}`}>{today ? "اليوم" : dayName(d).replace("ال", "")}</span>
                  <span className="num block text-[16px] font-bold leading-tight">{Number(d.slice(8))}</span>
                  <span className="mt-1.5 flex h-[14px] w-full flex-col justify-end gap-[3px] px-1.5" aria-hidden="true">
                    {items.slice(0, 3).map((x, k) => {
                      const st = x.kind === "task" ? deadline(x.t, now).state : null;
                      const color = x.kind === "hearing" ? (dark ? "bg-[#7FD1AE]" : "bg-primary") : st === "overdue" ? "bg-risk" : st === "soon" ? "bg-warn" : st === "closed" ? (dark ? "bg-white/40" : "bg-ink-3/50") : "bg-[#D9875C]";
                      return <span key={k} className={`block h-[3px] rounded-full ${color}`} />;
                    })}
                  </span>
                </button>
                {peek === d && items.length > 0 && (
                  <div role="tooltip" className={`absolute top-[calc(100%+8px)] z-20 hidden w-64 rounded-card border border-line bg-surface p-3 text-start text-ink shadow-[var(--shadow-pop)] sm:block ${i < 3 ? "start-0" : i > 10 ? "end-0" : "start-1/2 translate-x-1/2"}`}>
                    <p className="mb-1.5 text-[12px] font-semibold text-ink-3">{dayName(d)} {dateLabel(d)}</p>
                    <ul className="space-y-2">
                      {items.map((x) => (
                        <li key={x.kind === "task" ? x.t.id : x.h.ref} className="flex gap-2 text-[12.5px]">
                          <span className="num w-10 shrink-0 font-semibold text-ink-2">{x.at}</span>
                          {x.kind === "task" ? <span className="min-w-0"><span className="block font-semibold leading-snug">{x.t.title}</span><span className="text-ink-3">موعد تسليم · {deadline(x.t, now).label}</span></span>
                            : <span className="min-w-0"><span className="block font-semibold leading-snug">جلسة في {x.h.court}</span><span className="text-ink-3">{x.h.circuit} · {x.h.role === "pleading" ? "مترافع" : "مساعد"}</span></span>}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 border-t border-line-soft pt-1.5 text-[11.5px] text-ink-3">اختر اليوم لتفتح مواعيده</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <p className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] ${muted}`}>
        <span className="flex items-center gap-1.5"><span className="h-[3px] w-3 rounded-full bg-[#D9875C]" aria-hidden="true" /> موعد تسليم</span>
        <span className="flex items-center gap-1.5"><span className="h-[3px] w-3 rounded-full bg-warn" aria-hidden="true" /> خلال 48 ساعة</span>
        <span className="flex items-center gap-1.5"><span className={`h-[3px] w-3 rounded-full ${dark ? "bg-[#7FD1AE]" : "bg-primary"}`} aria-hidden="true" /> جلسة في ناجز</span>
        {overdue.length > 0 && <span className={`font-semibold ${dark ? "text-[#F3A79F]" : "text-risk"}`}><span className="num">{overdue.length}</span> {overdue.length === 1 ? "مهمة متأخرة" : "مهام متأخرة"}: {overdue.map((t) => t.title).join("، ")}</span>}
      </p>

      <div className={`mt-3 rounded-card ${dark ? "bg-white/[0.06]" : "border border-line bg-surface"} p-3`} aria-live="polite">
        <p className={`mb-2 flex items-center justify-between text-[13px] font-bold ${dark ? "text-white" : ""}`}>
          <span>{sel === days[0] ? "اليوم" : dayName(sel)} · <span className="num">{dateLabel(sel)}</span></span>
          <span className={`text-[12px] font-normal ${muted}`}>{agenda.length ? `${agenda.length} ${agenda.length === 1 ? "موعد" : "مواعيد"}` : "لا مواعيد"}</span>
        </p>
        {agenda.length === 0 ? <p className={`text-[13px] ${muted}`}>لا تسليم ولا جلسات في هذا اليوم. اختر يومًا عليه علامة.</p> : (
          <ul className={`divide-y ${dark ? "divide-white/10" : "divide-line-soft"}`}>
            {agenda.map((x) => {
              const linked = x.kind === "hearing" ? tasks.find((t) => t.najizRef === x.h.ref) : undefined;
              const href = x.kind === "task" ? `/trainee/plan?task=${x.t.id}` : linked ? `/trainee/plan?task=${linked.id}` : "/trainee/report";
              const cta = x.kind === "task" ? (x.t.status === "assigned" ? "ابدأ المهمة" : x.t.status === "in_progress" ? "سلّم المهمة" : "اعرض التسليم") : linked ? "مهمة الجلسة" : "سجّلها في التقرير";
              return (
                <li key={x.kind === "task" ? x.t.id : x.h.ref} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-[8px] ${x.kind === "hearing" ? (dark ? "bg-[#7FD1AE]/15 text-[#7FD1AE]" : "bg-primary-wash text-primary") : (dark ? "bg-[#D9875C]/15 text-[#E9B48F]" : "bg-brick-wash text-brick")}`} aria-hidden="true">
                    {x.kind === "hearing" ? <Gavel size={17} /> : <CalendarClock size={17} />}
                  </span>
                  <span className="min-w-0 flex-1 basis-48">
                    <span className={`block text-[14px] font-semibold ${dark ? "text-white" : ""}`}>{x.kind === "task" ? x.t.title : `جلسة في ${x.h.court}`}</span>
                    <span className={`block text-[12px] ${muted}`}><span className="num">{x.at}</span> · {x.kind === "task" ? `${TASK_WORD[x.t.status]} · ${deadline(x.t, now).label}` : <>{x.h.circuit} · <span className="num" dir="ltr">{x.h.ref}</span></>}</span>
                  </span>
                  <Link href={href} className={`btn btn-sm ${dark ? "btn-ghost-light" : "btn-secondary"}`}>{cta} <ArrowLeft size={14} aria-hidden="true" /></Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
const TASK_WORD: Record<Task["status"], string> = { assigned: "مسندة", in_progress: "قيد العمل", done: "سُلّمت", approved: "معتمدة" };
