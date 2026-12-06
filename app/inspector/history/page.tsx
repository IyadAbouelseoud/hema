"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { OFFICES } from "@/lib/data/seed";
import { OUTCOME_LABEL, dateLabel } from "@/lib/domain/rules";
import { Chip, EmptyState, PageHeader } from "@/components/ui";

export default function VisitHistory() {
  const account = useAccount()!;
  const inspections = useStore((s) => s.inspections);
  const done = inspections.filter((v) => v.inspectorId === account.refId && v.status === "done").sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div>
      <PageHeader title="الزيارات السابقة" purpose="نتائج زياراتك كما وصلت إلى الهيئة." />
      {done.length === 0 ? <EmptyState title="لا زيارات سابقة" body="تظهر هنا كل زيارة بعد إرسال نتيجتها." /> : (
        <ul className="flex flex-col gap-3">
          {done.map((v) => {
            const o = OFFICES.find((x) => x.id === v.officeId)!;
            return (
              <li key={v.id}>
                <Link href={`/inspector/visit/${v.id}`} className="card block p-4 hover:border-primary">
                  <div className="flex items-start justify-between gap-3">
                    <span><span className="block font-bold">{o.name}</span><span className="text-[14px] text-ink-2">{o.city} · {dateLabel(v.date)}</span></span>
                    <Chip tone={v.outcome === "compliant" ? "ok" : v.outcome === "notes" ? "warn" : "risk"}>{OUTCOME_LABEL[v.outcome!]}</Chip>
                  </div>
                  {v.findings && <p className="mt-2 text-[14px]">{v.findings}</p>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
