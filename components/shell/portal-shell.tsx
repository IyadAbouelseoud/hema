"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, LogOut, RefreshCcw, Repeat } from "lucide-react";
import type { Role } from "@/lib/domain/types";
import { ACCOUNTS } from "@/lib/data/seed";
import { PORTAL_HOME, useAccount, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { Wordmark } from "@/components/ui";
import { NAV, PORTAL_NAME, PORTAL_RULE } from "./nav";
import { useHydrated } from "./use-hydrated";

const Loading = () => <div className="grid min-h-screen place-items-center text-ink-2" aria-busy="true">جارٍ التحميل…</div>;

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
  const active = (href: string) => (href === PORTAL_HOME[role] ? path === href : path.startsWith(href));

  return (
    <div className="min-h-screen pb-20 lg:pb-0">
      <div className={`h-1 ${PORTAL_RULE[role]}`} />
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="gutter flex h-14 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Wordmark href={PORTAL_HOME[role]} small />
            <span className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
            <span className="truncate text-[14px] font-semibold text-ink-2">{PORTAL_NAME[role]}</span>
          </div>
          <AccountMenu />
        </div>
      </header>

      <div className="gutter flex gap-8 py-6 lg:py-8">
        {items.length > 1 && (
          <nav aria-label={PORTAL_NAME[role]} className="sticky top-20 hidden h-fit w-56 shrink-0 lg:block">
            <ul className="flex flex-col gap-1">
              {items.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} aria-current={active(href) ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-ui px-3 text-[15px] font-semibold ${active(href) ? "bg-primary-wash text-primary" : "text-ink-2 hover:bg-surface hover:text-ink"}`}>
                    <Icon size={20} strokeWidth={1.75} aria-hidden="true" /> {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {items.length > 1 && (
        <nav aria-label={PORTAL_NAME[role]} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden">
          <ul className="mx-auto flex max-w-xl">
            {items.map(({ href, label, icon: Icon }) => (
              <li key={href} className="flex-1">
                <Link href={href} aria-current={active(href) ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold ${active(href) ? "text-primary" : "text-ink-3"}`}>
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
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
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        className="flex min-h-11 items-center gap-2 rounded-ui px-2 hover:bg-bg">
        <span className="grid size-8 place-items-center rounded-full bg-primary-wash text-[14px] font-bold text-primary" aria-hidden="true">{account.name.slice(0, 1)}</span>
        <span className="hidden text-start leading-tight sm:block">
          <span className="block text-[14px] font-semibold">{account.name}</span>
          <span className="block text-[12px] text-ink-3">{account.title}</span>
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-12 z-40 w-72 rounded-ui border border-line bg-surface p-2 shadow-lg">
          <p className="px-3 pb-2 pt-1 text-[13px] text-ink-3">{account.orgName}</p>
          <p className="flex items-center gap-2 px-3 pb-1 text-[13px] font-semibold text-ink-2"><Repeat size={14} aria-hidden="true" /> التبديل إلى حساب آخر</p>
          {ACCOUNTS.filter((a) => a.id !== account.id).map((a) => (
            <button key={a.id} role="menuitem" type="button" className="flex w-full flex-col items-start rounded-ui px-3 py-2 text-start hover:bg-bg"
              onClick={() => { signIn(a.id); setOpen(false); router.push(PORTAL_HOME[a.role]); }}>
              <span className="text-[14px] font-semibold">{a.name}</span>
              <span className="text-[12px] text-ink-3">{PORTAL_NAME[a.role]} · {a.title}</span>
            </button>
          ))}
          <hr className="my-2 border-line" />
          <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded-ui px-3 py-2 text-[14px] hover:bg-bg" onClick={() => { reset(); setOpen(false); }}>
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
