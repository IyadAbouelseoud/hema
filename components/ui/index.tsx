import Link from "next/link";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { ArrowLeft, ArrowRight, Info, type LucideIcon } from "lucide-react";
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
  neutral: "bg-line-soft text-ink-2",
  primary: "bg-primary-wash text-primary",
  ok: "bg-ok-wash text-ok",
  warn: "bg-warn-wash text-warn",
  risk: "bg-risk-wash text-risk",
  info: "bg-info-wash text-info",
  brick: "bg-brick-wash text-brick",
};
const DOT: Record<Tone, string> = {
  neutral: "bg-ink-3", primary: "bg-primary", ok: "bg-ok", warn: "bg-warn", risk: "bg-risk", info: "bg-info", brick: "bg-brick",
};

/** One tone per status, used by every portal so a status never changes colour or word between portals. */
export const CHECK_TONE: Record<SessionCheck, Tone> = { confirmed: "ok", review: "warn", unavailable: "neutral" };
export const REPORT_TONE: Record<ReportStatus, Tone> = { draft: "neutral", submitted: "info", approved: "ok", returned: "warn" };
export const STAGE_TONE: Record<EscalationStage, Tone> = { on_track: "ok", late: "warn", justification_requested: "warn", paused: "info", referred: "risk" };

/** One status chip for the whole product. Always carries a word, never colour alone. */
export function Chip({ tone = "neutral", children, dot = true }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold ring-1 ring-inset ring-current/10 ${TONE[tone]}`}>
      {dot && <span className={`size-1.5 shrink-0 rounded-full ${DOT[tone]}`} aria-hidden="true" />}
      {children}
    </span>
  );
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
            <span key={i} style={{ "--i": i } as CSSProperties}
              className={`h-2.5 flex-1 rounded-[2px] ${i < done ? (i === done - 1 ? "bg-brick" : "bg-primary") : "border border-dashed border-ink-3/40 bg-transparent"}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function PageHeader({ title, purpose, back, action, meta }: { title: string; purpose?: string; back?: { href: string; label: string }; action?: ReactNode; meta?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-1 inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
            <span className="sr-only">رجوع: </span>
            <ArrowRight size={14} aria-hidden="true" /> {back.label}
          </Link>
        )}
        <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
        {purpose && <p className="mt-0.5 text-[13px] text-ink-3">{purpose}</p>}
        {meta && <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}

/** KPI tile: icon, number, label, and the source in one compact block. */
export function Stat({ label, value, source, tone, icon: Icon, href }: { label: string; value: ReactNode; source: string; tone?: Tone; icon?: LucideIcon; href?: string }) {
  const color = tone === "risk" ? "text-risk" : tone === "warn" ? "text-warn" : tone === "ok" ? "text-ok" : "text-ink";
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink-2">{label}</p>
        {Icon && <span className={`grid size-8 shrink-0 place-items-center rounded-ui ${tone ? TONE[tone] : "bg-primary-wash text-primary"}`}><Icon size={16} aria-hidden="true" /></span>}
      </div>
      <p className={`num mt-1 text-[28px] font-bold leading-none tracking-tight ${color}`}>{value}</p>
      <p className="mt-2 truncate text-[11.5px] text-ink-3" title={source}>{source}</p>
    </>
  );
  return href ? <Link href={href} className="card block p-4">{body}</Link> : <div className="card p-4">{body}</div>;
}

/** A section: title, an optional count, optional rule behind an info icon, and one action. */
export function Section({ title, hint, children, action, count, className = "" }: { title: string; hint?: string; children: ReactNode; action?: ReactNode; count?: number; className?: string }) {
  return (
    <section className={`mt-6 ${className}`}>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[15px] font-bold">
          {title}
          {count !== undefined && <span className="num rounded-full bg-line-soft px-2 text-[12px] font-semibold text-ink-2">{count}</span>}
          {hint && <span className="text-ink-3" title={hint}><Info size={14} aria-hidden="true" /><span className="sr-only">{hint}</span></span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Service tile, as on government service portals: icon, name, and a live count or state. */
export function ServiceTile({ href, icon: Icon, label, meta, tone = "primary", badge }: { href: string; icon: LucideIcon; label: string; meta?: ReactNode; tone?: Tone; badge?: number }) {
  return (
    <Link href={href} className="card group relative flex items-center gap-3 p-3">
      <span className={`grid size-10 shrink-0 place-items-center rounded-ui ${TONE[tone]}`}><Icon size={20} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-bold">{label}</span>
        {meta && <span className="block truncate text-[12px] text-ink-3">{meta}</span>}
      </span>
      {badge ? <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-risk px-1.5 text-[11px] font-bold text-white">{badge}</span>
        : <ArrowLeft size={16} className="shrink-0 text-ink-3 group-hover:text-primary" aria-hidden="true" />}
    </Link>
  );
}

/** Circular progress for a count out of a total. */
export function Ring({ done, total, size = 64, label }: { done: number; total: number; size?: number; label?: string }) {
  const r = 15.5, c = 2 * Math.PI * r, pct = total ? done / total : 0;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${done} من ${total}`}>
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="var(--color-line-soft)" strokeWidth="3.5" />
        <circle cx="18" cy="18" r={r} fill="none" stroke="var(--color-primary)" strokeWidth="3.5" strokeDasharray={`${c * pct} ${c}`} strokeLinecap="round" className="bar-grow" />
      </svg>
      <span className="num text-[14px] font-bold" dir="ltr">{done}/{total}</span>
    </span>
  );
}

/** Thin labelled meter. */
export function Meter({ pct, tone = "primary" }: { pct: number; tone?: "primary" | "warn" | "risk" | "ok" }) {
  const bg = { primary: "bg-primary", warn: "bg-warn", risk: "bg-risk", ok: "bg-ok" }[tone];
  return <span className="block h-1.5 overflow-hidden rounded-full bg-line-soft"><span className={`block h-full rounded-full ${bg} bar-grow`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></span>;
}

export function Explain({ term, children }: { term: string; children: ReactNode }) {
  return (
    <details className="group inline-block align-middle">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-1 text-[13px] font-semibold text-info transition-colors hover:bg-info-wash">
        <Info size={14} aria-hidden="true" /> «{term}»
      </summary>
      <p className="mt-1 max-w-md rounded-ui bg-info-wash p-3 text-[14px] text-ink">{children}</p>
    </details>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-start gap-1 border-dashed p-5">
      <p className="font-bold">{title}</p>
      <p className="text-[13px] text-ink-3">{body}</p>
      {action}
    </div>
  );
}

/**
 * The page's next required action, as a task banner: status, the action, a due figure and one button.
 */
export function NextStep({ status, title, body, action, children, figure }: { status?: ReactNode; title: ReactNode; body?: ReactNode; action?: ReactNode; children?: ReactNode; figure?: { value: ReactNode; label: string } }) {
  return (
    <div className="hero-card mt-4">
      <div className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap sm:p-5">
        {figure && (
          <div className="grid size-16 shrink-0 place-items-center rounded-ui bg-white/10 text-center leading-none">
            <span><span className="num block text-[24px] font-bold">{figure.value}</span><span className="mt-1 block text-[11px] text-white/70">{figure.label}</span></span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          {status && <p className="mb-1 text-[12px] font-semibold text-brick-wash">{status}</p>}
          <p className="text-[17px] font-bold leading-snug">{title}</p>
          {body && <p className="mt-0.5 text-[13px] text-white/70">{body}</p>}
        </div>
        {action && <div className="flex w-full shrink-0 flex-wrap gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{action}</div>}
      </div>
      {children && <div className="px-4 pb-4 sm:px-5">{children}</div>}
    </div>
  );
}

/** A card whose top edge carries the brick accent: for the result of a flow. */
export function AccentCard({ children, className = "", ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLElement>) {
  return <section {...rest} className={`card relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-brick ${className}`}>{children}</section>;
}
