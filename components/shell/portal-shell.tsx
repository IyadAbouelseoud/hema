"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, LogOut, RefreshCcw, Repeat } from "lucide-react";
import type { Role } from "@/lib/domain/types";
import { ACCOUNTS } from "@/lib/data/seed";
import { PORTAL_HOME, appNow, useAccount, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { Wordmark } from "@/components/ui";
import { NAV, PORTAL_NAME, PORTAL_RULE, UTIL } from "./nav";
import { circularsFor } from "@/lib/domain/rules";
import { useHydrated } from "./use-hydrated";

/** Skeleton in the shape of a portal page, so the layout never jumps when data arrives. */
const Loading = () => (
  <div className="min-h-screen" aria-busy="true" aria-label="جارٍ التحميل">
    <div className="h-14 bg-deep" />
    <div className="gutter flex gap-8 py-8">
      <div className="hidden w-56 shrink-0 flex-col gap-2 lg:flex">{[0, 1, 2, 3].map((i) => <span key={i} className="skeleton h-10" />)}</div>
      <div className="flex-1">
        <span className="skeleton block h-4 w-32" /><span className="skeleton mt-3 block h-8 w-64" />
        <span className="skeleton mt-6 block h-32 rounded-[12px]" />
        <div className="mt-8 grid gap-3 sm:grid-cols-2"><span className="skeleton h-40 rounded-[12px]" /><span className="skeleton h-40 rounded-[12px]" /></div>
      </div>
    </div>
  </div>
);

export function PortalShell(props: { role: Role; children: ReactNode }) {
  return <Suspense fallback={<Loading />}><Shell {...props} /></Suspense>;
}

function Shell({ role, children }: { role: Role; children: ReactNode }) {
  const hydrated = useHydrated();
  const account = useAccount();
  const router = useRouter();
  const path = usePathname();
  const trainees = useStore((s) => s.trainees);

  useEffect(() => {
    if (!hydrated) return;
    if (!account) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (account.role !== role) router.replace(PORTAL_HOME[account.role]);
  }, [hydrated, account, role, router, path]);

  if (!hydrated || !account || account.role !== role) {
    return <Loading />;
  }

  const stage = role === "trainee" ? trainees.find((t) => t.id === account.refId)?.stage : undefined;
  const items = NAV[role].filter((i) => i.ready && (!i.stages || !stage || i.stages.includes(stage)));
  const util = UTIL[role].filter((i) => i.ready && (!i.stages || !stage || i.stages.includes(stage)));
  const active = (href: string) => (href === PORTAL_HOME[role] ? path === href : path.startsWith(href));

  return (
    <div className="min-h-screen pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#main" className="sr-only z-50 rounded-ui bg-primary px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:start-3 focus:top-3">تخطَّ إلى المحتوى</a>
      <header className="sticky top-0 z-30 bg-deep text-white">
        <div className="wide flex h-14 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Wordmark href={PORTAL_HOME[role]} light />
            <span className="hidden h-5 w-px bg-white/20 sm:block" aria-hidden="true" />
            <span className="truncate text-[13px] font-semibold text-white/80">{PORTAL_NAME[role]}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="hidden text-[12px] text-white/60 md:inline">{new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(appNow())}</span>
            <UtilLinks items={util} active={active} />
            <AccountMenu />
          </div>
        </div>
        <div className={`h-[3px] ${PORTAL_RULE[role]}`} />
      </header>

      <div className="wide flex gap-6 py-5 lg:py-6">
        {items.length > 1 && <Rail label={PORTAL_NAME[role]} items={items} util={util} active={active} />}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">{children}</main>
      </div>

      {items.length > 1 && <TabBar label={PORTAL_NAME[role]} items={items} active={active} />}
    </div>
  );
}

type Item = (typeof NAV)[Role][number];

function UtilLinks({ items, active }: { items: Item[]; active: (h: string) => boolean }) {
  const account = useAccount()!;
  const circulars = useStore((s) => s.circulars);
  const requests = useStore((s) => s.requests);
  const badge = (href: string) => {
    if (href.endsWith("/circulars") && account.role !== "authority") return circularsFor(circulars, account.role).filter((c) => !c.readBy[account.id]).length;
    if (href.endsWith("/requests")) return account.role === "authority" ? requests.filter((r) => r.status === "open").length : requests.filter((r) => r.accountId === account.id && r.status === "needs_info").length;
    return 0;
  };
  return (
    <ul className="flex items-center lg:hidden">
      {items.map(({ href, label, icon: Icon }) => { const n = badge(href); return (
        <li key={href}>
          <Link href={href} aria-label={n ? `${label} (${n})` : label} aria-current={active(href) ? "page" : undefined}
            className={`relative grid size-10 place-items-center rounded-ui transition-colors hover:bg-white/10 ${active(href) ? "bg-white/15" : ""}`}>
            <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
            {n > 0 && <span className="num absolute end-1 top-1 grid min-w-4 place-items-center rounded-full bg-brick px-1 text-[10px] font-bold leading-4">{n}</span>}
          </Link>
        </li>
      ); })}
    </ul>
  );
}

function Rail({ label, items, util, active }: { label: string; items: Item[]; util: Item[]; active: (h: string) => boolean }) {
  const account = useAccount()!;
  const circulars = useStore((s) => s.circulars);
  const unread = account.role === "authority" ? 0 : circularsFor(circulars, account.role).filter((c) => !c.readBy[account.id]).length;
  return (
    <nav aria-label={label} className="sticky top-20 hidden h-fit w-56 shrink-0 lg:block">
      <p className="px-3 pb-2 text-[11px] font-bold tracking-wide text-ink-3">الخدمات</p>
      <ul className="card flex flex-col p-1.5">
        {items.map(({ href, label: l, icon: Icon }) => (
          <li key={href}>
            <Link href={href} aria-current={active(href) ? "page" : undefined}
              className={`relative flex min-h-10 items-center gap-2.5 rounded-ui px-3 text-[14px] font-semibold transition-colors ${active(href) ? "bg-primary-wash text-primary before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-full before:bg-primary" : "text-ink-2 hover:bg-bg hover:text-ink"}`}>
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" /> {l}
            </Link>
          </li>
        ))}
      </ul>
      {util.length > 0 && <>
        <p className="px-3 pb-2 pt-5 text-[11px] font-bold tracking-wide text-ink-3">المركز</p>
        <ul className="flex flex-col">
          {util.map(({ href, label: l, icon: Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={active(href) ? "page" : undefined}
                className={`flex min-h-9 items-center gap-2.5 rounded-ui px-3 text-[13.5px] font-semibold transition-colors ${active(href) ? "text-primary" : "text-ink-2 hover:text-ink"}`}>
                <Icon size={16} strokeWidth={1.75} aria-hidden="true" /> <span className="flex-1">{l}</span>
                {href.endsWith("/circulars") && unread > 0 && <span className="num rounded-full bg-brick-wash px-1.5 text-[11px] font-bold text-brick">{unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </>}
    </nav>
  );
}

function TabBar({ label, items, active }: { label: string; items: Item[]; active: (h: string) => boolean }) {
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="relative mx-auto flex max-w-xl">
        {items.map(({ href, label: long, short, icon: Icon }) => { const l = short ?? long; return (
          <li key={href} className="flex-1">
            <Link href={href} aria-current={active(href) ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-t-2 text-[11px] font-semibold ${active(href) ? "border-primary text-primary" : "border-transparent text-ink-3"}`}>
              <Icon size={20} strokeWidth={active(href) ? 2.2 : 1.75} aria-hidden="true" /> {l}
            </Link>
          </li>
        ); })}
      </ul>
    </nav>
  );
}

function AccountMenu() {
  const account = useAccount()!;
  const { signIn, signOut } = useSession();
  const reset = useStore((s) => s.reset);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        className="flex min-h-10 items-center gap-2 rounded-ui px-2 transition-colors hover:bg-white/10">
        <span className="grid size-8 place-items-center rounded-full bg-white/15 text-[14px] font-bold text-white" aria-hidden="true">{account.name.slice(0, 1)}</span>
        <span className="hidden text-start leading-tight sm:block">
          <span className="block text-[14px] font-semibold">{account.name}</span>
          <span className="block text-[11px] text-white/60">{account.title}</span>
        </span>
        <ChevronDown size={16} className={`text-white/60 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-12 z-40 w-72 rounded-card border border-line bg-surface p-2 text-ink shadow-[var(--shadow-pop)]">
          <p className="px-3 pb-2 pt-1 text-[13px] text-ink-3">{account.orgName}</p>
          <p className="flex items-center gap-2 px-3 pb-1 text-[13px] font-semibold text-ink-2"><Repeat size={14} aria-hidden="true" /> التبديل إلى حساب آخر</p>
          {ACCOUNTS.filter((a) => a.id !== account.id).map((a) => (
            <button key={a.id} role="menuitem" type="button" className="flex w-full flex-col items-start rounded-ui px-3 py-2 text-start hover:bg-line-soft/70 transition-colors"
              onClick={() => { signIn(a.id); setOpen(false); router.push(PORTAL_HOME[a.role]); }}>
              <span className="text-[14px] font-semibold">{a.name}</span>
              <span className="text-[12px] text-ink-3">{PORTAL_NAME[a.role]} · {a.title}</span>
            </button>
          ))}
          <hr className="my-2 border-line" />
          <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded-ui px-3 py-2 text-[14px] hover:bg-line-soft/70 transition-colors" onClick={() => { reset(); setOpen(false); }}>
            <RefreshCcw size={16} aria-hidden="true" /> إعادة تعيين البيانات
          </button>
          <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded-ui px-3 py-2 text-[14px] text-risk hover:bg-risk-wash" onClick={() => { signOut(); router.push("/"); }}>
            <LogOut size={16} aria-hidden="true" /> تسجيل الخروج
          </button>
        </div>
      )}
    </div>
  );
}
