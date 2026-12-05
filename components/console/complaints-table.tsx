"use client";
import Link from "next/link";
import type { Complaint } from "@/lib/types";
import { DocRef, LedgerTable, NumberValue, Redacted } from "@/components/ui";
import { usePlatformStore } from "@/lib/platform-store";
import { useMemo } from "react";
import { triageComplaint } from "@/lib/engine";
import { CATEGORY_AR, daysSince, PRIORITY_AR, PRIORITY_RANK, STATUS_AR, useCases } from "./data";
import { SlaChip } from "./shell";

// Owner: M5-console. Triage table: open first, then priority, then age (oldest first). Names stay redacted until opened.

const OPEN = (k: Complaint) => !["decided", "closed"].includes(k.status);

/** Rules triage recomputed from the live case file (M1's store wins over the fixture). */
export function useLiveTriage(complaints: Complaint[], now: Date): Complaint[] {
  const cases = useCases();
  return useMemo(() => complaints.map((k) => (k.caseId || !k.triage ? { ...k, triage: triageComplaint(k, cases.find((c) => c.id === k.caseId), now) } : k)), [complaints, cases, now]);
}

export function sortForTriage(list: Complaint[]) {
  return [...list].sort((a, b) =>
    Number(OPEN(b)) - Number(OPEN(a))
    || PRIORITY_RANK[a.triage?.priority ?? "low"] - PRIORITY_RANK[b.triage?.priority ?? "low"]
    || a.createdAt.localeCompare(b.createdAt));
}

const PRIORITY_MARK = { urgent: "text-zone-red", high: "text-zone-red", normal: "text-ink", low: "text-ink-2" } as const;

export function ComplaintsTable({ complaints, now, caption }: { complaints: Complaint[]; now: Date; caption: string }) {
  const offices = usePlatformStore((s) => s.offices);
  const opened = usePlatformStore((s) => s.openedIdentities);
  const officeName = (id: string) => offices.find((o) => o.id === id)?.nameAr ?? id;
  const live = useLiveTriage(complaints, now);
  return (
    <LedgerTable caption={caption}>
      <thead>
        <tr>
          <th scope="col">المرجع</th><th scope="col">الأولوية</th><th scope="col">المتدرب</th><th scope="col">المكتب</th>
          <th scope="col">الموضوع</th><th scope="col">الاكتمال</th><th scope="col">الحالة</th><th scope="col">المهلة</th><th scope="col"><span className="sr-only">فتح</span></th>
        </tr>
      </thead>
      <tbody>
        {sortForTriage(live).map((k) => {
          const p = k.triage?.priority ?? "low";
          return (
            <tr key={k.id} className={OPEN(k) ? "" : "text-ink-2"}>
              <td><DocRef index={k.id} label="شكوى" /><div className="text-xs text-ink-2">منذ <NumberValue value={daysSince(k.createdAt, now)} /> يوم</div></td>
              <td className={`whitespace-nowrap font-medium ${PRIORITY_MARK[p]}`}>{p === "high" || p === "urgent" ? "■ " : ""}{PRIORITY_AR[p]}</td>
              <td>{opened.includes(k.id) ? k.traineeAlias : <Redacted />}</td>
              <td className="min-w-40">{officeName(k.officeId)}</td>
              <td>{CATEGORY_AR[k.category]}</td>
              <td>
                <bdi dir="ltr" className="font-mono tabular-nums">{k.triage?.completeness ?? 0}%</bdi>
                <div className="text-xs text-ink-2">{k.triage?.recommendation === "forward" ? "القواعد: تُحال لمراجِع" : "القواعد: تُطلب معلومات"}</div>
              </td>
              <td className="min-w-36">{STATUS_AR[k.status]}</td>
              <td>{OPEN(k) ? <SlaChip dueAt={k.slaDueAt} now={now} /> : <span className="text-ink-2">—</span>}</td>
              <td><Link className="control control-text min-h-9 px-1" href={`/admin/complaints/${k.id}`}>افتح<span className="sr-only"> الشكوى {k.id}</span></Link></td>
            </tr>
          );
        })}
      </tbody>
    </LedgerTable>
  );
}
