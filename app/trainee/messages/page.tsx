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
      <PageHeader title="الرسائل" purpose="طلبات الهيئة وردودك عليها" />
      <Inbox account={account} selected={params.get("t") ?? undefined} hrefFor={(id) => id ? `/trainee/messages?t=${id}` : "/trainee/messages"} />
    </div>
  );
}
