"use client";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { PLANS } from "@/lib/data/seed";
import { AgreementDoc, agreementNo } from "@/components/agreement";
import { EmptyState, PageHeader } from "@/components/ui";

export default function AgreementPage() {
  const { id } = useParams<{ id: string }>();
  const account = useAccount()!;
  const p = useStore((s) => s.placements.find((x) => x.id === id));
  const t = useStore((s) => s.trainees.find((x) => x.id === p?.traineeId));
  if (!p || !t) return <EmptyState title="لا توجد اتفاقية بهذا الرقم" body="ارجع إلى التأسيس الشامل." />;
  return (
    <div>
      <PageHeader title={`اتفاقية ${t.name} · ${PLANS[0].items.find((i) => i.id === p.planItemId)?.title ?? ""}`} purpose={agreementNo(p)} back={{ href: "/authority/coverage", label: "التأسيس الشامل" }} />
      <AgreementDoc p={p} account={account} />
    </div>
  );
}
