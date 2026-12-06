"use client";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { OFFICES, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL } from "@/lib/domain/rules";
import { Chip, EmptyState } from "@/components/ui";

export default function InspectorHome() {
  const account = useAccount()!;
  const inspections = useStore((s) => s.inspections);
  const trainees = useStore((s) => s.trainees);
  const visits = inspections.filter((v) => v.inspectorId === account.refId && v.status === "scheduled").sort((a, b) => b.riskAtAssign - a.riskAtAssign);

  return (
    <div>
      <p className="text-ink-2">{account.orgName}</p>
      <h1 className="text-[26px] font-bold tracking-tight sm:text-[30px]">زيارات اليوم</h1>
      <p className="mt-1 text-ink-2">مرتبة بحسب درجة المخاطر. افتح الزيارة لتعبئة قائمة التحقق في المكتب.</p>

      <ul className="mt-6 flex flex-col gap-3">
        {visits.length === 0 && <li><EmptyState title="لا زيارات مسندة اليوم" body="حين تسند الهيئة زيارة إليك تظهر هنا مع سببها ودرجة المخاطر." /></li>}
        {visits.map((v, i) => {
          const office = OFFICES.find((o) => o.id === v.officeId)!;
          const sups = SUPERVISORS.filter((s) => s.officeId === office.id);
          const count = trainees.filter((t) => t.officeId === office.id && t.stage === "training").length;
          return (
            <li key={v.id} className="card relative overflow-hidden before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-info" data-reveal style={{ "--d": i } as React.CSSProperties}>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[18px] font-bold">{office.name}</p>
                    <p className="flex items-center gap-1 text-[14px] text-ink-2"><MapPin size={14} aria-hidden="true" /> {office.city} · ترخيص <span className="num" dir="ltr">{office.licenceNo}</span></p>
                  </div>
                  <Chip tone={v.riskAtAssign >= 60 ? "risk" : v.riskAtAssign >= 30 ? "warn" : "neutral"}>مخاطر <span className="num">{v.riskAtAssign}</span></Chip>
                </div>
                <p className="mt-3"><span className="font-semibold">سبب الزيارة: </span>{v.reason}</p>
                <p className="mt-1 text-[14px] text-ink-2">المشرفون: {sups.map((s) => s.name).join("، ")} · المتدربون: <span className="num">{count}</span> · المجالات: {office.practiceAreas.map((a) => AREA_LABEL[a]).join("، ")}</p>
                <Link href={`/inspector/visit/${v.id}`} className={`btn mt-4 w-full sm:w-auto ${i === 0 ? "btn-primary" : "btn-secondary"}`}>ابدأ الزيارة <ArrowLeft size={18} aria-hidden="true" /></Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
