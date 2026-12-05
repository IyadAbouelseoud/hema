import { useId, type ComponentProps, type ReactNode } from "react";

/* «المحضر» docket components. Owner: M2. Western digits everywhere (ar-SA-u-nu-latn). */

const ORDINALS = ["أولًا", "ثانيًا", "ثالثًا", "رابعًا", "خامسًا", "سادسًا", "سابعًا", "ثامنًا", "تاسعًا", "عاشرًا"];

/** Clause label in statute style: 1 → «أولًا». Falls back to the number past ten. */
export function ordinal(index: number) {
  return ORDINALS[index - 1] ?? String(index);
}

const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" });
const gregorian = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Dual date as Saudi official papers print it. Pass the date; never reads the clock. */
export function DualDate({ date }: { date: Date | string }) {
  const value = typeof date === "string" ? new Date(`${date.slice(0, 10)}T12:00:00+03:00`) : date;
  return <span className="whitespace-nowrap">{hijri.format(value)} · <bdi dir="ltr">{gregorian.format(value)}</bdi></span>;
}

export type DocketItem = { label: string; value: ReactNode; mono?: boolean };

/** The الرقم · التاريخ · المرفقات triad from the head of an official letter. */
export function DocketHeader({ items, className = "" }: { items: DocketItem[]; className?: string }) {
  return (
    <dl className={`docket ${className}`}>
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline gap-1.5">
          <dt>{item.label}</dt>
          <dd><b>{item.mono ? <bdi dir="ltr" className="font-mono">{item.value}</bdi> : item.value}</b></dd>
        </div>
      ))}
    </dl>
  );
}

/** Section heading numbered like a statute: «أولًا — سجل الأجر». */
export function Clause({ index, children, as: Tag = "h2", className = "" }: { index: number; children: ReactNode; as?: "h2" | "h3"; className?: string }) {
  return (
    <Tag className={`display flex items-baseline gap-3 text-[1.75rem] ${className}`}>
      <span className="text-[0.8em] text-seal" aria-hidden="true">{ordinal(index)}</span>
      <span className="sr-only">{ordinal(index)}: </span>
      {children}
    </Tag>
  );
}

/** Body + الهامش (margin) column. On phones the margin drops under the body. */
export function WithMargin({ margin, children, className = "" }: { margin: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`with-margin ${className}`}>
      <div className="min-w-0">{children}</div>
      <aside className="margin-note" aria-label="الهامش">{margin}</aside>
    </div>
  );
}

/** Redaction bar: a name the viewer is not authorised to see. Screen readers hear «محجوب». */
export function Redacted({ width = "4.5em", label = "اسم محجوب" }: { width?: string; label?: string }) {
  return <span className="redacted" style={{ width }} role="img" aria-label={label} />;
}

/** Wordmark: «إنصاف» in Markazi with the brass seal ring. */
export function Wordmark({ caption = true, className = "" }: { caption?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span aria-hidden="true" className="grid size-6 place-items-center rounded-full border-[1.5px] border-seal">
        <span className="size-[7px] rounded-full bg-diwan" />
      </span>
      <span className="display text-[2.1rem] font-bold leading-none text-diwan">إنصاف</span>
      {caption && <span className="hidden border-s border-rule ps-2.5 text-xs leading-snug text-ink-2 sm:block">ملف وقائع<br />يملكه المتدرب</span>}
    </span>
  );
}

/**
 * The seal, stamped once. Show it ONLY where something is proven
 * (matching fingerprint, intact audit chain, supervisor-signed report).
 */
export function SealStamp({ label = "مطابق", ring = "إنصاف · بصمة مطابقة · سجل غير معدّل · إنصاف · بصمة مطابقة ·", animate = true, className = "", ...props }:
  { label?: string; ring?: string; animate?: boolean } & Omit<ComponentProps<"svg">, "children">) {
  const ringId = `seal-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`ختم: ${label}`} focusable="false"
      className={`size-28 shrink-0 -rotate-[8deg] mix-blend-multiply ${animate ? "animate-[seal-stamp_260ms_cubic-bezier(.2,.9,.3,1.2)_both]" : ""} ${className}`} {...props}>
      <defs><path id={ringId} d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs>
      <g fill="none" stroke="var(--color-seal)">
        <circle cx="100" cy="100" r="94" strokeWidth="3" />
        <circle cx="100" cy="100" r="88" strokeWidth="1" />
        <circle cx="100" cy="100" r="56" strokeWidth="1.2" />
      </g>
      <text fill="var(--color-seal)" fontSize="17" fontWeight="600" direction="ltr" style={{ fontFamily: "var(--font-plex)" }}>
        <textPath href={`#${ringId}`}>{ring}</textPath>
      </text>
      <text x="100" y="106" textAnchor="middle" fill="var(--color-seal)" fontSize="38" fontWeight="700" style={{ fontFamily: "var(--font-display)" }}>{label}</text>
    </svg>
  );
}
