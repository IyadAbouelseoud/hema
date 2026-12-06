"use client";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { OFFICES, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL } from "@/lib/domain/rules";
import { Chip, EmptyState, PageHeader } from "@/components/ui";

export default function InspectorHome() {
  const account = useAccount()!;
  const inspections = useStore((s) => s.inspections);
  const trainees = useStore((s) => s.trainees);
  const visits = inspections.filter((v) => v.inspectorId === account.refId && v.status === "scheduled").sort((a, b) => b.riskAtAssign - a.riskAtAssign);

  return (
    <div>
      <PageHeader title="زيارات اليوم" purpose={account.orgName}
        meta={<><Chip tone="info">{visits.length} زيارات</Chip><Chip dot={false}>مرتبة بدرجة المخاطر</Chip></>} />

      <ul className="flex flex-col gap-3">
        {visits.length === 0 && <li><EmptyState title="لا زيارات مسندة اليوم" body="حين تسند الهيئة زيارة إليك تظهر هنا مع سببها ودرجة المخاطر." /></li>}
        {visits.map((v, i) => {
          const office = OFFICES.find((o) => o.id === v.officeId)!;
          const sups = SUPERVISORS.filter((s) => s.officeId === office.id);
          const count = trainees.filter((t) => t.officeId === office.id && t.stage === "training").length;
          return (
            <li key={v.id} className="card relative overflow-hidden before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-info">
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[18px] font-bold">{office.name}</p>
                    <p className="flex items-center gap-1 text-[14px] text-ink-2"><MapPin size={14} aria-hidden="true" /> {office.city} · ترخيص <span className="num" dir="ltr">{office.licenceNo}</span></p>
                  </div>
                  <Chip tone={v.riskAtAssign >= 60 ? "risk" : v.riskAtAssign >= 30 ? "warn" : "neutral"}>مخاطر <span className="num">{v.riskAtAssign}</span></Chip>
                </div>
                <p className="mt-3 rounded-ui bg-bg px-3 py-2 text-[14px]"><span className="font-semibold">السبب: </span>{v.reason}</p>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-[13px]">
                  <div><dt className="text-ink-3">المتدربون</dt><dd className="num font-bold">{count}</dd></div>
                  <div><dt className="text-ink-3">المشرفون</dt><dd className="font-semibold">{sups.map((s) => s.name).join("، ")}</dd></div>
                  <div><dt className="text-ink-3">المجالات</dt><dd className="font-semibold">{office.practiceAreas.map((a) => AREA_LABEL[a]).join("، ")}</dd></div>
                </dl>
                <Link href={`/inspector/visit/${v.id}`} className={`btn mt-4 w-full sm:w-auto ${i === 0 ? "btn-primary" : "btn-secondary"}`}>ابدأ الزيارة <ArrowLeft size={18} aria-hidden="true" /></Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
