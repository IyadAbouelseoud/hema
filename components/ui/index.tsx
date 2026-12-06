import Link from "next/link";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { ArrowRight, Info } from "lucide-react";
import type { EscalationStage, ReportStatus, SessionCheck, SourceKey } from "@/lib/domain/types";
import { SOURCE_LABEL } from "@/lib/domain/rules";
import { CountUp } from "@/components/motion";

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
              className={`h-4 flex-1 rounded-[3px] ${i < done ? (i === done - 1 ? "bg-brick brick-new" : "bg-primary brick shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]") : "border border-dashed border-ink-3/40 bg-transparent"}`} />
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
          <Link href={back.href} className="group mb-2 inline-flex items-center gap-1 text-[14px] font-semibold text-primary">
            <span className="sr-only">رجوع: </span>
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" /> {back.label}
          </Link>
        )}
        <h1 className="text-[26px] font-bold tracking-tight sm:text-[30px]">{title}</h1>
        <p className="mt-1 max-w-2xl text-ink-2">{purpose}</p>
      </div>
      {action}
    </header>
  );
}

export function Stat({ label, value, source, tone }: { label: string; value: ReactNode; source: string; tone?: Tone }) {
  return (
    <div className="card p-4 sm:p-5">
      <p className="eyebrow">{label}</p>
      <p className={`num mt-2 text-[32px] font-bold leading-none tracking-tight ${tone === "risk" ? "text-risk" : tone === "warn" ? "text-warn" : "text-ink"}`}>
        {typeof value === "number" ? <CountUp value={value} /> : value}
      </p>
      <p className="mt-3 border-t border-line-soft pt-2 text-[13px] text-ink-3">{source}</p>
    </div>
  );
}

export function Section({ title, hint, children, action }: { title: string; hint?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-10" data-reveal>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold tracking-tight">{title}</h2>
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
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-1 text-[13px] font-semibold text-info transition-colors hover:bg-info-wash">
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

/**
 * The page's «next step»: a deep surface that carries the one primary action.
 * Used at the top of each portal home and wherever a flow ends.
 */
export function NextStep({ status, title, body, action, children }: { status?: ReactNode; title: ReactNode; body?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="hero-card mt-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0 max-w-2xl">
          {status && <p className="mb-2 inline-flex items-center gap-2 text-[13px] font-semibold text-white/75"><span className="size-1.5 rounded-full bg-brick-wash" aria-hidden="true" />{status}</p>}
          <p className="text-[20px] font-bold leading-snug tracking-tight sm:text-[22px]">{title}</p>
          {body && <p className="mt-1.5 text-white/75">{body}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

/** A card whose top edge carries the brick accent: for the result of a flow. */
export function AccentCard({ children, className = "", ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLElement>) {
  return <section {...rest} className={`card relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-brick ${className}`}>{children}</section>;
}
