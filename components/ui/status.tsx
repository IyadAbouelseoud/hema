import type { EvidenceLevel, Finding, OfficeScore } from "@/lib/types";
import { Icon } from "./icon";

const evidence = {
  documented: { label: "موثّق", icon: "check", color: "text-ev-documented" },
  message: { label: "رسالة", icon: "message", color: "text-ev-message" },
  circumstantial: { label: "مدعوم بقرينة", icon: "link", color: "text-ink" },
  statement: { label: "إفادة", icon: "file", color: "text-ev-statement" },
} as const;

const severityConfig = {
  info: { label: "معلومة", icon: "info", color: "text-ev-message" },
  warn: { label: "تنبيه", icon: "alert", color: "text-ev-statement" },
  high: { label: "أولوية عالية", icon: "alert", color: "text-zone-red" },
} as const;

export function EvidenceChip({ level }: { level: EvidenceLevel }) {
  const item = evidence[level];
  return <span className={`tag border-rule bg-sheet ${item.color}`}><Icon name={item.icon} className="size-4" />{item.label}</span>;
}

export function SeverityTag({ severity }: { severity: Finding["severity"] }) {
  const item = severityConfig[severity];
  return <span className={`tag border-rule bg-sheet ${item.color}`}><Icon name={item.icon} className="size-4" />{item.label}</span>;
}

const zones = {
  green: { label: "أخضر — بيئة تدريب سليمة", shape: "●", color: "text-zone-green" },
  yellow: { label: "أصفر — يُوصى بالتفتيش", shape: "▲", color: "text-zone-yellow" },
  red: { label: "أحمر — يُوصى بالإحالة", shape: "■", color: "text-zone-red" },
} as const;

export function ZoneBadge({ zone, score, provisional }: Pick<OfficeScore, "zone" | "score"> & { provisional?: boolean }) {
  const item = zones[zone];
  return (
    <span className="tag border-rule bg-sheet text-ink">
      <span aria-hidden="true" className={item.color}>{item.shape}</span>
      {item.label} <bdi dir="ltr" className="font-mono">{score}</bdi>
      {provisional && <span className="rounded-full bg-paper px-2">مؤقت</span>}
    </span>
  );
}

export function SimBadge({ body }: { body: string }) {
  return <span className="tag border-dashed border-ink-2 text-ink-2"><Icon name="info" className="size-4" />محاكاة — يتطلب اتفاقية مع {body}</span>;
}

export function Seal({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" className={`size-12 shrink-0 ${className}`}
      fill="none" stroke="var(--color-seal)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="24" r="22" />
      <circle cx="24" cy="24" r="17" strokeDasharray="1 2" />
      <path d="m16 24 5 5 11-11" />
    </svg>
  );
}
