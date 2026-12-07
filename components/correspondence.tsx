"use client";
// One place for everything between an account and the authority: threads the authority opens (messages) and requests the account opens.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Account } from "@/lib/domain/types";
import { useAccount } from "@/lib/session";
import { useStore } from "@/lib/store";
import { Inbox } from "@/components/messages";
import { MyRequests, RequestsInbox } from "@/components/center";
import { PageHeader } from "@/components/ui";
import { visibleThreads } from "@/components/shell/badges";
import { awaiting } from "@/lib/threads";

const BASE = { trainee: "/trainee/messages", office: "/office/messages", authority: "/authority/messages", inspector: "/inspector" } as const;

export function Correspondence() {
  const account = useAccount()!;
  const s = useStore();
  const params = useSearchParams();
  const tab = params.get("tab") === "requests" ? "requests" : "messages";
  const base = BASE[account.role];
  const isAuth = account.role === "authority";
  const threadsWaiting = visibleThreads(account, s).filter((t) => awaiting(t, s.messages, account.role)).length;
  const reqWaiting = isAuth ? s.requests.filter((r) => r.status === "open").length : s.requests.filter((r) => r.accountId === account.id && r.status === "needs_info").length;

  return (
    <div>
      <PageHeader title={isAuth ? "المراسلات والطلبات" : "الرسائل والطلبات"}
        purpose={isAuth ? "ما طلبته الهيئة من المتدربين والمكاتب، وما طلبوه منها." : "ما تطلبه منك الهيئة، وما تطلبه أنت منها، في مكان واحد."} />
      <div className="seg mb-5" role="tablist" aria-label="نوع المراسلة">
        <Tab href={base} on={tab === "messages"} n={threadsWaiting}>{isAuth ? "طلبات الهيئة" : "من الهيئة"}</Tab>
        <Tab href={`${base}?tab=requests`} on={tab === "requests"} n={reqWaiting}>{isAuth ? "الطلبات الواردة" : account.role === "office" ? "طلبات المكتب" : "طلباتي"}</Tab>
      </div>
      {tab === "messages"
        ? <Inbox account={account as Account} selected={params.get("t") ?? undefined} hrefFor={(id) => id ? `${base}?t=${id}` : base} />
        : isAuth ? <RequestsInbox embedded /> : <MyRequests embedded />}
    </div>
  );
}

function Tab({ href, on, n, children }: { href: string; on: boolean; n: number; children: React.ReactNode }) {
  return (
    <Link href={href} role="tab" aria-selected={on} className="inline-flex items-center gap-1.5">
      {children}{n > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-brick px-1.5 text-[11px] font-bold text-white">{n}</span>}
    </Link>
  );
}
