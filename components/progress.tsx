"use client";
// Interactive progress: one segment per counted unit. Hover, focus or tap a segment to see what it was and when.
// Used for every plan item and coverage row, so a bar is never just a percentage.
import { useState } from "react";
import { BookOpen, ChevronDown, FileCheck2, Gavel } from "lucide-react";
import type { MonthlyReport, PlanItem, Task } from "@/lib/domain/types";
import { dateLabel, planItemEvidence, type EvidenceUnit } from "@/lib/domain/rules";

export const KIND = {
  task: { icon: FileCheck2, word: "مهمة", fill: "bg-primary", before: "before:bg-primary", text: "text-primary", wash: "bg-primary-wash" },
  session: { icon: Gavel, word: "جلسة", fill: "bg-info", before: "before:bg-info", text: "text-info", wash: "bg-info-wash" },
  study: { icon: BookOpen, word: "دراسة", fill: "bg-gold", before: "before:bg-gold", text: "text-gold", wash: "bg-gold-wash" },
} as const;

type Tone = "primary" | "ok" | "warn" | "risk";

/** Segmented track. Above 24 units the segments merge into one bar with the same tap-to-explain caption. */
export function UnitTrack({ units, total, tone = "primary", label }: { units: EvidenceUnit[]; total: number; tone?: Tone; label: string }) {
  const [active, setActive] = useState<number | null>(null);
  const shown = active !== null ? units[active] : null;
  const many = total > 24;
  const missing = Math.max(0, total - units.length);
  const gap = { primary: "border-ink-3/40", ok: "border-ink-3/40", warn: "border-warn/70 bg-warn-wash", risk: "border-risk/60 bg-risk-wash" }[tone];

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      {many ? (
        <button type="button" className="group block w-full py-1.5" aria-label={`${label}: ${units.length} من ${total}`} onClick={() => setActive(active === null && units.length ? units.length - 1 : null)}>
          <span className="flex h-2 overflow-hidden rounded-full bg-line-soft">
            {(["task", "session", "study"] as const).map((k) => {
              const n = units.filter((u) => u.kind === k).length;
              return n ? <span key={k} className={`${KIND[k].fill} bar-grow h-full transition-opacity group-hover:opacity-90`} style={{ width: `${(n / total) * 100}%` }} /> : null;
            })}
          </span>
        </button>
      ) : (
        <div role="group" aria-label={`${label}: ${units.length} من ${total}`} className="flex items-center gap-[3px]">
          {Array.from({ length: total }, (_, i) => {
            const u = units[i];
            const on = active === i;
            return u ? (
              <button key={i} type="button" aria-label={`${KIND[u.kind].word}: ${u.title}${u.date ? `، ${dateLabel(u.date)}` : ""}`} aria-pressed={on}
                onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(on ? null : i)}
                className={`relative h-6 min-w-0 flex-1 rounded-[2px] before:absolute before:inset-x-0 before:top-1/2 before:h-2.5 before:-translate-y-1/2 before:rounded-[2px] before:content-[''] ${KIND[u.kind].before} ${on ? "before:scale-y-150" : "hover:before:scale-y-125"} before:transition-transform`}
              />
            ) : (
              <span key={i} className={`h-2.5 min-w-0 flex-1 self-center rounded-[2px] border border-dashed ${gap}`} aria-hidden="true" />
            );
          })}
        </div>
      )}
      {(shown || units.length > 0) && <p className="mt-1 min-h-[18px] text-[12px] text-ink-3" aria-live="polite">
        {shown ? (
          <span className="inline-flex max-w-full items-center gap-1.5">
            <Kind k={shown.kind} />
            <span className="truncate font-semibold text-ink">{shown.title}</span>
            {shown.date && <span className="num shrink-0">{dateLabel(shown.date)}</span>}
            {shown.detail && <span className="shrink-0">· {shown.detail}</span>}
          </span>
        ) : missing > 0 ? (
          <span>المتبقي <b className="num text-ink">{missing}</b> · المس أي جزء لترى تفاصيله</span>
        ) : (
          <span className="text-ok">اكتمل العدد المطلوب</span>
        )}
      </p>}
    </div>
  );
}

export function Kind({ k }: { k: EvidenceUnit["kind"] }) {
  const K = KIND[k];
  return <span className={`grid size-[18px] shrink-0 place-items-center rounded-[4px] ${K.wash} ${K.text}`} aria-hidden="true"><K.icon size={11} strokeWidth={2.2} /></span>;
}

/** Track plus an expandable ledger of every unit that counted. */
export function PlanTrack({ item, tasks, reports, tone, expandable = true }: { item: PlanItem; tasks: Task[]; reports: MonthlyReport[]; tone?: Tone; expandable?: boolean }) {
  const units = planItemEvidence(item, tasks, reports);
  const [open, setOpen] = useState(false);
  const counts = (["task", "session", "study"] as const).map((k) => [k, units.filter((u) => u.kind === k).length] as const).filter(([, n]) => n > 0);
  return (
    <div>
      <UnitTrack units={units} total={item.requiredCount} tone={tone} label={item.title} />
      {expandable && units.length > 0 && (
        <>
          <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="mt-0.5 inline-flex items-center gap-2 rounded-[4px] text-[12px] font-semibold text-ink-2 hover:text-primary">
            {counts.map(([k, n]) => <span key={k} className="inline-flex items-center gap-1"><Kind k={k} /><span className="num">{n}</span> {KIND[k].word}</span>)}
            <span className="inline-flex items-center gap-0.5 text-primary">السجل <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" /></span>
          </button>
          {open && (
            <ol className="mt-2 space-y-1 border-s-2 border-line ps-3">
              {units.map((u, i) => (
                <li key={i} className="flex items-center gap-2 text-[12.5px]">
                  <span className="num w-5 shrink-0 text-ink-3">{i + 1}</span>
                  <Kind k={u.kind} />
                  <span className="min-w-0 flex-1 truncate">{u.title}</span>
                  {u.date && <span className="num shrink-0 text-ink-3">{dateLabel(u.date)}</span>}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}

/** Period strip for a placement: start, end, and where today falls. */
export function PeriodStrip({ from, to, now }: { from: string; to: string; now: Date }) {
  const a = new Date(from).getTime(), b = new Date(to).getTime(), n = now.getTime();
  const pct = Math.max(0, Math.min(100, ((n - a) / (b - a)) * 100));
  const days = Math.max(0, Math.ceil((b - n) / 86_400_000));
  return (
    <div className="mt-1.5 max-w-72">
      <div className="relative h-1 rounded-full bg-line-soft">
        <span className="absolute inset-y-0 start-0 rounded-full bg-ink-3/50" style={{ width: `${pct}%` }} />
        {pct > 0 && pct < 100 && <span className="absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full border-2 border-surface bg-ink shadow" style={{ insetInlineStart: `calc(${pct}% - 5px)` }} aria-hidden="true" />}
      </div>
      <p className="mt-1 flex justify-between text-[11.5px] text-ink-3">
        <span className="num">{dateLabel(from)}</span>
        <span>{pct >= 100 ? "انتهت الفترة" : pct <= 0 ? "لم تبدأ" : <>متبقٍ <b className="num text-ink-2">{days}</b> يومًا</>}</span>
        <span className="num">{dateLabel(to)}</span>
      </p>
    </div>
  );
}

/** Small ring for a summary count ("4 of 5 case types"). */
export function Ring({ value, total, size = 44, tone = "primary" }: { value: number; total: number; size?: number; tone?: Tone }) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r, pct = total ? value / total : 0;
  const stroke = { primary: "var(--color-primary)", ok: "var(--color-ok)", warn: "var(--color-warn)", risk: "var(--color-risk)" }[tone];
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line-soft)" strokeWidth={5} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stroke} strokeWidth={5} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="num absolute text-[12px] font-bold">{value}/{total}</span>
    </span>
  );
}
