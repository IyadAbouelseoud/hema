"use client";
import { useSearchParams } from "next/navigation";
import { useAccount } from "@/lib/session";
import { Inbox } from "@/components/messages";
import { PageHeader } from "@/components/ui";

export default function Messages() {
  const account = useAccount()!;
  const params = useSearchParams();
  return (
    <div>
      <PageHeader title="المراسلات" purpose="طلبات التبرير والإثبات، وردود المتدربين والمكاتب" />
      <Inbox account={account} selected={params.get("t") ?? undefined} hrefFor={(id) => id ? `/authority/messages?t=${id}` : "/authority/messages"} />
    </div>
  );
}
