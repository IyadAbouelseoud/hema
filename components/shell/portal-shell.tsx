"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, LogOut, MoreHorizontal, RefreshCcw, Repeat, X } from "lucide-react";
import type { Account, Role } from "@/lib/domain/types";
import { OFFICES, SUPERVISORS } from "@/lib/data/seed";
import { YEAR_LABEL, dateLabel, trainingMonth, trainingYear } from "@/lib/domain/rules";
import { navBadges, type Badge } from "./badges";
import { ACCOUNTS } from "@/lib/data/seed";
import { PORTAL_HOME, appNow, useAccount, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { Wordmark } from "@/components/ui";
import { NAV, PORTAL_NAME, PORTAL_RULE } from "./nav";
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
  const store = useStore();
  const trainees = store.trainees;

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
  const badges = navBadges(account, store, appNow());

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
            <AccountMenu />
          </div>
        </div>
        <div className={`h-[3px] ${PORTAL_RULE[role]}`} />
      </header>

      <div className="wide flex gap-6 py-5 lg:py-6">
        {items.length > 1 && <Rail label={PORTAL_NAME[role]} items={items} active={active} badges={badges} context={<RailContext account={account} />} />}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">{children}</main>
      </div>

      {items.length > 1 && <TabBar label={PORTAL_NAME[role]} items={items} active={active} badges={badges} />}
    </div>
  );
}

type Item = (typeof NAV)[Role][number];

/** Who you are acting as, in one line, at the top of the side panel. */
function RailContext({ account }: { account: Account }) {
  const s = useStore();
  const now = appNow();
  if (account.role === "trainee") {
    const t = s.trainees.find((x) => x.id === account.refId);
    if (!t) return null;
    if (t.stage === "graduate") {
      const round = s.matchRounds[0];
      return <><p className="text-[13px] font-bold text-ink">خريج يبحث عن مقعد</p><p className="text-[12px] text-ink-3">{round ? `الترتيب يُغلق ${dateLabel(round.closesAt)}` : t.city}</p></>;
    }
    const m = Math.min(24, trainingMonth(t, now));
    return (
      <>
        <p className="flex items-baseline justify-between text-[13px] font-bold text-ink">{t.stage === "training" ? YEAR_LABEL[trainingYear(t, now)].split(":")[0] : "اكتمل التدريب"}<span className="num text-[12px] font-semibold text-ink-3">{m}/24</span></p>
        <span className="mt-1.5 flex gap-[2px]" aria-label={`الشهر ${m} من 24`} role="img">
          {Array.from({ length: 24 }, (_, i) => <span key={i} className={`h-1.5 flex-1 ${i < m ? (i < 12 ? "bg-primary" : "bg-brick") : "bg-line"} ${i === 11 ? "me-1" : ""}`} />)}
        </span>
        <p className="mt-1.5 truncate text-[12px] text-ink-3">{account.orgName}</p>
      </>
    );
  }
  if (account.role === "office") {
    const sup = SUPERVISORS.find((x) => x.id === account.refId);
    const office = OFFICES.find((o) => o.id === sup?.officeId);
    const n = s.trainees.filter((t) => t.supervisorId === account.refId).length;
    const visiting = s.placements.filter((p) => p.hostOfficeId === office?.id && p.status === "active").length;
    return <><p className="truncate text-[13px] font-bold text-ink">{office?.name}</p><p className="text-[12px] text-ink-3"><span className="num">{n}</span> من <span className="num">{sup?.traineeCap}</span> متدربين{visiting ? <> · <span className="num">{visiting}</span> زائر</> : null}</p></>;
  }
  return <><p className="truncate text-[13px] font-bold text-ink">{account.orgName}</p><p className="text-[12px] text-ink-3">{account.title}</p></>;
}

function Count({ b, on }: { b?: Badge; on?: boolean }) {
  if (!b) return null;
  return <span className={`num ms-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-bold ${on ? "bg-white text-deep" : b.urgent ? "bg-brick text-white" : "bg-line-soft text-ink-2"}`} aria-label={`${b.n} بانتظارك`}>{b.n}</span>;
}

function Rail({ label, items, active, badges, context }: { label: string; items: Item[]; active: (h: string) => boolean; badges: Record<string, Badge>; context: ReactNode }) {
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav aria-label={label} className="sticky top-20 hidden h-fit w-60 shrink-0 lg:block">
      <div className="card overflow-hidden">
        <div className="border-b border-line bg-sand px-4 py-3">{context}</div>
        {groups.map((g) => (
          <div key={g} className="px-2 pb-2 pt-3 [&+&]:border-t [&+&]:border-line-soft">
            <p className="px-2.5 pb-1.5 text-[11.5px] font-semibold text-ink-3">{g}</p>
            <ul className="flex flex-col gap-0.5">
              {items.filter((i) => i.group === g).map(({ href, label: l, icon: Icon }) => {
                const on = active(href);
                return (
                  <li key={href}>
                    <Link href={href} aria-current={on ? "page" : undefined}
                      className={`group flex min-h-10 items-center gap-2.5 rounded-ui px-2.5 text-[14px] font-semibold transition-colors ${on ? "bg-deep text-white" : "text-ink-2 hover:bg-bg hover:text-ink"}`}>
                      <Icon size={17} strokeWidth={on ? 2.1 : 1.75} className={on ? "text-[#E9B48F]" : "text-ink-3 group-hover:text-primary"} aria-hidden="true" />
                      <span className="min-w-0 truncate">{l}</span>
                      <Count b={badges[href]} on={on} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

function TabBar({ label, items, active, badges }: { label: string; items: Item[]; active: (h: string) => boolean; badges: Record<string, Badge> }) {
  const [more, setMore] = useState(false);
  const main = items.length > 5 ? items.slice(0, 4) : items;
  const rest = items.length > 5 ? items.slice(4) : [];
  const restOn = rest.some((i) => active(i.href));
  const restCount = rest.reduce((a, i) => a + (badges[i.href]?.n ?? 0), 0);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMore(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [more]);
  const tab = "relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 border-t-2 text-[11px] font-semibold";
  return (
    <>
      {more && (
        <div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" onClick={() => setMore(false)}>
          <div role="dialog" aria-label="بقية الخدمات" className="absolute inset-x-0 bottom-0 rounded-t-[12px] bg-surface p-3 pb-[calc(5rem+env(safe-area-inset-bottom))] shadow-[var(--shadow-pop)]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between px-2"><p className="font-bold">بقية الخدمات</p><button type="button" className="btn btn-quiet btn-icon" aria-label="إغلاق" onClick={() => setMore(false)}><X size={18} aria-hidden="true" /></button></div>
            <ul className="flex flex-col gap-1">
              {rest.map(({ href, label: l, icon: Icon }) => (
                <li key={href}><Link href={href} onClick={() => setMore(false)} aria-current={active(href) ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-ui px-3 font-semibold ${active(href) ? "bg-deep text-white" : "hover:bg-bg"}`}>
                  <Icon size={19} aria-hidden="true" /> {l}<Count b={badges[href]} on={active(href)} /></Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="relative mx-auto flex max-w-xl">
          {main.map(({ href, label: long, short, icon: Icon }) => { const l = short ?? long; const b = badges[href]; return (
            <li key={href} className="flex-1">
              <Link href={href} aria-current={active(href) ? "page" : undefined} className={`${tab} ${active(href) ? "border-primary text-primary" : "border-transparent text-ink-3"}`}>
                <Icon size={20} strokeWidth={active(href) ? 2.2 : 1.75} aria-hidden="true" /> {l}
                {b && <span className={`num absolute top-1.5 start-[calc(50%+6px)] grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-white ${b.urgent ? "bg-brick" : "bg-ink-2"}`}>{b.n}</span>}
              </Link>
            </li>
          ); })}
          {rest.length > 0 && (
            <li className="flex-1">
              <button type="button" aria-expanded={more} onClick={() => setMore(true)} className={`${tab} ${restOn ? "border-primary text-primary" : "border-transparent text-ink-3"}`}>
                <MoreHorizontal size={20} aria-hidden="true" /> المزيد
                {restCount > 0 && <span className="num absolute top-1.5 start-[calc(50%+6px)] grid h-4 min-w-4 place-items-center rounded-full bg-brick px-1 text-[10px] font-bold text-white">{restCount}</span>}
              </button>
            </li>
          )}
        </ul>
      </nav>
    </>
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
