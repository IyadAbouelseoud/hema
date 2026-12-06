import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Info } from "lucide-react";
import type { EscalationStage, ReportStatus, SessionCheck, SourceKey } from "@/lib/domain/types";
import { SOURCE_LABEL } from "@/lib/domain/rules";

/** The mark: two courses of bricks in running bond; the last brick laid is brick-coloured. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="16" width="8" height="10" rx="1.5" fill="var(--color-primary)" />
      <rect x="10" y="16" width="8" height="10" rx="1.5" fill="var(--color-primary)" />
      <rect x="19" y="16" width="8" height="10" rx="1.5" fill="var(--color-primary)" />
      <rect x="5.5" y="4" width="8" height="10" rx="1.5" fill="var(--color-primary)" />
      <rect x="14.5" y="4" width="8" height="10" rx="1.5" fill="var(--color-brick)" />
    </svg>
  );
}

export function Wordmark({ href = "/", small = false }: { href?: string; small?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-ui" aria-label="بُنيان — الصفحة الرئيسية">
      <Mark size={small ? 24 : 28} />
      <span className={`${small ? "text-lg" : "text-xl"} font-bold tracking-tight text-ink`}>بُنيان</span>
    </Link>
  );
}

export type Tone = "neutral" | "primary" | "ok" | "warn" | "risk" | "info" | "brick";
const TONE: Record<Tone, string> = {
  neutral: "bg-bg text-ink-2 border-line",
  primary: "bg-primary-wash text-primary border-primary/20",
  ok: "bg-ok-wash text-ok border-ok/20",
  warn: "bg-warn-wash text-warn border-warn/25",
  risk: "bg-risk-wash text-risk border-risk/20",
  info: "bg-info-wash text-info border-info/20",
  brick: "bg-brick-wash text-brick border-brick/25",
};

/** One tone per status, used by every portal so a status never changes colour or word between portals. */
export const CHECK_TONE: Record<SessionCheck, Tone> = { confirmed: "ok", review: "warn", unavailable: "neutral" };
export const REPORT_TONE: Record<ReportStatus, Tone> = { draft: "neutral", submitted: "info", approved: "ok", returned: "warn" };
export const STAGE_TONE: Record<EscalationStage, Tone> = { on_track: "ok", late: "warn", justification_requested: "warn", paused: "info", referred: "risk" };

/** One status chip for the whole product. Always carries a word, never colour alone. */
export function Chip({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${TONE[tone]}`}>{children}</span>;
}

export function SourceTag({ source }: { source: SourceKey }) {
  return <span className="text-[13px] text-ink-3">المصدر: {SOURCE_LABEL[source]}</span>;
}

/** «المدماك»: progress shown as bricks laid in courses. */
export function BrickBar({ done, total, label, courses = 1 }: { done: number; total: number; label?: string; courses?: number }) {
  const perRow = Math.ceil(total / courses);
  const rows = Array.from({ length: courses }, (_, r) => Array.from({ length: Math.min(perRow, total - r * perRow) }, (_, i) => r * perRow + i));
  return (
    <div role="img" aria-label={label ?? `${done} من ${total}`} className="flex flex-col-reverse gap-1">
      {rows.map((row, r) => (
        <div key={r} className="flex gap-1" style={{ paddingInlineStart: r % 2 ? 10 : 0 }}>
          {row.map((i) => (
            <span key={i} className={`h-4 flex-1 rounded-[2px] ${i < done ? (i === done - 1 ? "bg-brick brick-new" : "bg-primary") : "border border-dashed border-ink-3/50 bg-transparent"}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function PageHeader({ title, purpose, back, action }: { title: string; purpose: string; back?: { href: string; label: string }; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:underline">
            <ArrowRight size={16} aria-hidden="true" /> {back.label}
          </Link>
        )}
        <h1 className="text-[24px] font-bold sm:text-[28px]">{title}</h1>
        <p className="mt-1 max-w-2xl text-ink-2">{purpose}</p>
      </div>
      {action}
    </header>
  );
}

export function Stat({ label, value, source, tone }: { label: string; value: ReactNode; source: string; tone?: Tone }) {
  return (
    <div className="card p-4">
      <p className="eyebrow">{label}</p>
      <p className={`num mt-1 text-[28px] font-bold leading-none ${tone === "risk" ? "text-risk" : tone === "warn" ? "text-warn" : "text-ink"}`}>{value}</p>
      <p className="mt-2 text-[13px] text-ink-3">{source}</p>
    </div>
  );
}

export function Section({ title, hint, children, action }: { title: string; hint?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold">{title}</h2>
          {hint && <p className="text-[14px] text-ink-2">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Explain({ term, children }: { term: string; children: ReactNode }) {
  return (
    <details className="group inline-block align-middle">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[13px] font-semibold text-info">
        <Info size={14} aria-hidden="true" /> ما معنى «{term}»؟
      </summary>
      <p className="mt-1 max-w-md rounded-ui bg-info-wash p-3 text-[14px] text-ink">{children}</p>
    </details>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-start gap-2 border-dashed p-6">
      <p className="font-bold">{title}</p>
      <p className="text-ink-2">{body}</p>
      {action}
    </div>
  );
}
