"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { OFFICES } from "@/lib/data/seed";
import { OUTCOME_LABEL, dateLabel } from "@/lib/domain/rules";
import type { InspectionOutcome } from "@/lib/domain/types";
import { Chip, EmptyState, PageHeader, SourceTag } from "@/components/ui";

const DECISION_WORD = { close: "أُغلق الملف", follow_up_visit: "زيارة متابعة", notice: "إشعار للمكتب" } as const;
const OUT_CLS: Record<InspectionOutcome, string> = { compliant: "bg-ok", notes: "bg-warn", follow_up: "bg-risk" };

export default function VisitHistory() {
  const account = useAccount()!;
  const inspections = useStore((s) => s.inspections);
  const done = inspections.filter((v) => v.inspectorId === account.refId && v.status === "done").sort((a, b) => b.date.localeCompare(a.date));
  const counts = (["compliant", "notes", "follow_up"] as InspectionOutcome[]).map((o) => ({ o, n: done.filter((v) => v.outcome === o).length }));
  return (
    <div>
      <PageHeader title="الزيارات السابقة" purpose="نتائج زياراتك المرسلة إلى الهيئة وقراراتها." />
      {done.length === 0 ? <EmptyState title="لا زيارات سابقة" body="تظهر هنا كل زيارة بعد إرسال نتيجتها." /> : (
        <>
          <div className="card mb-4 p-4">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
              {counts.map(({ o, n }) => <span key={o} className={OUT_CLS[o]} style={{ width: `${(n / done.length) * 100}%` }} />)}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
              {counts.map(({ o, n }) => <li key={o} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-[2px] ${OUT_CLS[o]}`} aria-hidden="true" />{OUTCOME_LABEL[o]} <span className="num font-bold">{n}</span></li>)}
            </ul>
            <SourceTag source="bunyan" />
          </div>
          <ol className="relative flex flex-col gap-3 border-s-2 border-line ps-5">
            {done.map((v) => {
              const o = OFFICES.find((x) => x.id === v.officeId)!;
              return (
                <li key={v.id} className="relative">
                  <span className={`absolute -start-[27px] top-5 size-3 rounded-full ring-4 ring-bg ${OUT_CLS[v.outcome!]}`} aria-hidden="true" />
                  <Link href={`/inspector/visit/${v.id}`} className="card block p-4 hover:border-primary">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <span><span className="block font-bold">{o.name}</span><span className="text-[13px] text-ink-2">{o.city} · <span className="num">{dateLabel(v.date)}</span></span></span>
                      <span className="flex flex-wrap gap-1.5">
                        <Chip tone={v.outcome === "compliant" ? "ok" : v.outcome === "notes" ? "warn" : "risk"}>{OUTCOME_LABEL[v.outcome!]}</Chip>
                        <Chip tone={v.decision ? "neutral" : "info"} dot={false}>{v.decision ? `قرار الهيئة: ${DECISION_WORD[v.decision.action]}` : "بانتظار قرار الهيئة"}</Chip>
                      </span>
                    </div>
                    {v.findings && <p className="mt-2 text-[14px]">{v.findings}</p>}
                    <p className="mt-2 text-[12.5px] text-ink-3">سبب الزيارة: {v.reason}{v.interviews?.length ? ` · ${v.interviews.length} مقابلات` : ""}</p>
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}
