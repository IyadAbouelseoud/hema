"use client";
// Deadlines: the same chip, time bar and two-week strip in every portal that shows a task.
import { CalendarClock, Gavel } from "lucide-react";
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

/** Two weeks from today: task deadlines and Najiz hearings on one line. */
export function WeekStrip({ tasks, hearings, now, dark = false }: { tasks: Task[]; hearings: NajizHearing[]; now: Date; dark?: boolean }) {
  const days = Array.from({ length: 14 }, (_, i) => isoDay(new Date(now.getTime() + i * 864e5)));
  const open = tasks.filter((t) => t.status === "assigned" || t.status === "in_progress");
  const overdue = open.filter((t) => deadline(t, now).state === "overdue");
  return (
    <div>
      <ol className="grid grid-cols-7 gap-1.5 sm:grid-cols-14" style={{ gridTemplateColumns: undefined }}>
        {days.map((d, i) => {
          const due = open.filter((t) => t.due === d);
          const hear = hearings.filter((h) => h.date === d);
          const weekend = [5, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay());
          return (
            <li key={d} className={`${i >= 7 ? "hidden sm:block" : ""} min-w-0 rounded-[8px] px-1 py-2 text-center ${i === 0 ? (dark ? "bg-white text-deep" : "bg-deep text-white") : dark ? "bg-white/[0.06]" : "bg-bg"} ${weekend && i ? "opacity-60" : ""}`}>
              <span className={`block text-[10.5px] ${i === 0 ? "" : dark ? "text-white/60" : "text-ink-3"}`}>{i === 0 ? "اليوم" : dayName(d).replace("ال", "")}</span>
              <span className="num block text-[16px] font-bold leading-tight">{Number(d.slice(8))}</span>
              <span className="mt-1 flex min-h-3 justify-center gap-1">
                {due.map((t) => <span key={t.id} title={t.title} className={`size-2 rounded-full ${deadline(t, now).state === "soon" ? "bg-warn" : i === 0 ? "bg-brick" : "bg-[#D9875C]"}`} />)}
                {hear.map((h) => <Gavel key={h.ref} size={11} className={i === 0 ? "" : dark ? "text-[#7FD1AE]" : "text-primary"} aria-label={`جلسة ${h.court}`} />)}
              </span>
            </li>
          );
        })}
      </ol>
      <p className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] ${dark ? "text-white/60" : "text-ink-3"}`}>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#D9875C]" aria-hidden="true" /> موعد تسليم مهمة</span>
        <span className="flex items-center gap-1.5"><Gavel size={11} aria-hidden="true" /> جلسة في ناجز</span>
        {overdue.length > 0 && <span className={`font-semibold ${dark ? "text-[#F3A79F]" : "text-risk"}`}><span className="num">{overdue.length}</span> متأخرة</span>}
      </p>
    </div>
  );
}
