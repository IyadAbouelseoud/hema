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
      <PageHeader title="الرسائل" purpose="طلبات الهيئة عن متدربيك وردود المكتب" />
      <Inbox account={account} selected={params.get("t") ?? undefined} hrefFor={(id) => id ? `/office/messages?t=${id}` : "/office/messages"} />
    </div>
  );
}
