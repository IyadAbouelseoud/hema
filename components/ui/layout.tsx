import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./icon";

const numberFormat = new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 2 });

export function NumberValue({ value, className = "" }: { value: number; className?: string }) {
  return <bdi dir="ltr" className={`tabular-nums ${className}`}>{numberFormat.format(value)}</bdi>;
}

export function Money({ amount, currency = false }: { amount: number; currency?: boolean }) {
  return <span className="whitespace-nowrap"><NumberValue value={amount} className="font-mono" />{currency && " ريال"}</span>;
}

export function DocRef({ index, label = "واقعة" }: { index: number | string; label?: string }) {
  const value = typeof index === "number" ? String(index).padStart(2, "0") : index;
  return <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap text-ink-2">{label} <bdi dir="ltr" className="font-mono">{value}</bdi></span>;
}

export function Sheet({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`rounded-sheet border border-rule bg-sheet p-4 sm:p-6 ${className}`} {...props} />;
}

export function LedgerTable({ caption, children, className = "", ...props }: Omit<ComponentProps<"table">, "caption"> & { caption: ReactNode }) {
  return (
    <div className="ledger-scroll w-full overflow-x-auto">
      <table className={`ledger w-full border-collapse text-start text-sm [&_td]:border-b [&_td]:border-rule [&_td]:px-2 [&_td]:py-2 [&_td]:align-top [&_th]:border-b [&_th]:border-rule [&_th]:px-2 [&_th]:py-2 [&_th]:text-start [&_th]:align-top ${className}`} {...props}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-2 rounded-sheet border border-dashed border-rule p-4">
      <Icon name="file" className="text-ink-2" />
      <p className="font-semibold">{title}</p>
      {children && <p className="text-ink-2">{children}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ label = "جارٍ التحميل", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" className="grid gap-2 p-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} aria-hidden="true" className={`h-4 rounded-control bg-rule ${index === rows - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

export function StepHeader({ step, total, title }: { step: number; total: number; title: ReactNode }) {
  return (
    <header>
      <p className="text-sm text-ink-2">الخطوة <NumberValue value={step} /> من <NumberValue value={total} /></p>
      <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
    </header>
  );
}
