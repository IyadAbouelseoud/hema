"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import type { Role } from "@/lib/types";
import { Button, DocketHeader, Icon, Skeleton, Wordmark, type DocketItem } from "@/components/ui";
import { useCaseStore } from "@/lib/store";
import { DEMO_ADMINS, usePlatformStore } from "@/lib/platform-store";
import { daysUntil, ROLE_AR, useConsoleReady } from "./data";

// Owner: M5-console. Shared frame for /admin and /supervisor: wordmark, nav, demo role/actor switch, reset, hydration gate.

const ADMIN_NAV = [
  { href: "/admin", label: "الفرز" },
  { href: "/admin/complaints", label: "الشكاوى" },
  { href: "/admin/tickets", label: "الدعم" },
  { href: "/admin/audit", label: "السجل المتسلسل" },
  { href: "/supervisor", label: "واجهة المشرف" },
];

export function ConsoleShell({ area, children }: { area: "admin" | "supervisor"; children: ReactNode }) {
  const ready = useConsoleReady();
  return (
    <>
      <header className="no-print border-b border-ink">
        <div className="page-gutter flex min-h-[72px] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="إنصاف — الصفحة الرئيسية" className="inline-flex min-h-11 items-center"><Wordmark caption={false} /></Link>
            <span className="border-s border-rule ps-3 text-sm text-ink-2">{area === "admin" ? "إدارة المنصة" : "المحامي المشرف"}</span>
          </div>
          <Suspense fallback={null}><ConsoleNav area={area} /></Suspense>
        </div>
        {ready && <DemoBar area={area} />}
      </header>
      <main className="page-gutter py-6 sm:py-8">
        {/* Pages read the URL (useParams) and localStorage, so they render on the client only. */}
        <Suspense fallback={<Skeleton label="جارٍ تحميل اللوحة" rows={6} />}>
          {ready ? children : <Skeleton label="جارٍ تحميل اللوحة" rows={6} />}
        </Suspense>
      </main>
    </>
  );
}

function ConsoleNav({ area }: { area: "admin" | "supervisor" }) {
  const path = usePathname();
  const nav = area === "admin" ? ADMIN_NAV : [{ href: "/supervisor", label: "اعتماد التقارير" }, { href: "/admin", label: "إدارة المنصة" }];
  return (
    <nav aria-label="تنقّل اللوحة" className="flex flex-wrap gap-x-5">
      {nav.map(({ href, label }) => {
        const current = href === path || (href !== "/admin" && path.startsWith(`${href}/`)) || (href === "/admin" && /^\/admin\/(offices|inspections)/.test(path));
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}
            className="inline-flex min-h-11 items-center border-b-2 border-transparent font-medium hover:border-rule aria-[current=page]:border-diwan aria-[current=page]:text-diwan">
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function DemoBar({ area }: { area: "admin" | "supervisor" }) {
  const role = usePlatformStore((s) => s.role);
  const actor = usePlatformStore((s) => s.actor);
  const setRole = usePlatformStore((s) => s.setRole);
  const setActor = usePlatformStore((s) => s.setActor);
  const reset = usePlatformStore((s) => s.resetPlatformDemo);
  const resetCases = useCaseStore((s) => s.resetDemo);
  const [confirming, setConfirming] = useState(false);
  const expected: Role = area === "admin" ? "admin" : "supervisor";
  return (
    <div className="border-t border-rule bg-sheet">
      <div className="page-gutter flex flex-wrap items-center gap-x-4 gap-y-2 py-2 text-sm">
        <span className="rounded-[2px] border border-dashed border-ink-2 px-1.5 text-xs text-ink-2">عرض تجريبي — لا دخول حقيقي</span>
        <label className="flex items-center gap-2">
          <span className="text-ink-2">الدور</span>
          <select aria-label="الدور" className="field-input min-h-9 w-auto py-1" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(ROLE_AR) as Role[]).map((r) => <option key={r} value={r}>{ROLE_AR[r]}</option>)}
          </select>
        </label>
        {role === "admin" && (
          <label className="flex items-center gap-2">
            <span className="text-ink-2">المراجِع</span>
            <select aria-label="المراجِع" className="field-input min-h-9 w-auto py-1" value={actor} onChange={(e) => setActor(e.target.value)}>
              {DEMO_ADMINS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        )}
        {role !== expected && (
          <span className="flex items-center gap-2 text-zone-yellow">
            <Icon name="info" className="size-4" />
            تتصفّح بدور «{ROLE_AR[role]}».
            <Button variant="text" className="min-h-9 px-1" onClick={() => setRole(expected)}>بدّل إلى «{ROLE_AR[expected]}»</Button>
          </span>
        )}
        <span className="ms-auto">
          {confirming ? (
            <span className="flex items-center gap-2">
              <span className="text-ink-2">تعود الشكاوى والقرارات والسجل وملف سارة لبداية العرض.</span>
              <Button variant="secondary" className="min-h-9 py-1" onClick={() => { reset(); resetCases(); setConfirming(false); }}>تأكيد الإعادة</Button>
              <Button variant="text" className="min-h-9 py-1" onClick={() => setConfirming(false)}>إلغاء</Button>
            </span>
          ) : (
            <Button variant="text" className="min-h-9 py-1" onClick={() => setConfirming(true)}>إعادة بيانات العرض</Button>
          )}
        </span>
      </div>
    </div>
  );
}

/** Page title block: docket triad + display headline. */
export function ConsoleTitle({ docket, title, lede }: { docket: DocketItem[]; title: ReactNode; lede?: ReactNode }) {
  return (
    <div className="mb-6 grid gap-3">
      <DocketHeader items={docket} />
      <h1 className="display text-[2.25rem] sm:text-[2.75rem]">{title}</h1>
      {lede && <p className="max-w-3xl text-ink-2">{lede}</p>}
    </div>
  );
}

/** SLA countdown: shape + text, never colour alone. */
export function SlaChip({ dueAt, now, label = "المهلة" }: { dueAt?: string; now: Date; label?: string }) {
  if (!dueAt) return <span className="text-ink-2">—</span>;
  const d = daysUntil(dueAt, now);
  const late = d < 0;
  const soon = !late && d <= 1;
  return (
    <span className={`tag whitespace-nowrap border-rule bg-sheet ${late ? "text-zone-red" : soon ? "text-zone-yellow" : "text-ink-2"}`}>
      {late || soon ? <Icon name="alert" className="size-4" /> : <Icon name="info" className="size-4" />}
      {late ? <>تجاوز {label} بـ<bdi dir="ltr" className="font-mono">{-d}</bdi> يوم</> : d === 0 ? <>{label} تنتهي اليوم</> : <>تبقّى <bdi dir="ltr" className="font-mono">{d}</bdi> يوم</>}
    </span>
  );
}

/** Inline result of a guarded store action. */
export function ActionError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} role="alert" className="flex items-start gap-2 text-sm text-zone-red"><Icon name="alert" />{message}</p>;
}
