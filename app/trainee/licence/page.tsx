"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, CircleDashed, Clock } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { passportContext } from "@/lib/integrations";
import { licencePassport } from "@/lib/domain/rules";
import type { RequirementStatus } from "@/lib/domain/types";
import { BrickBar, Chip, Explain, PageHeader, SourceTag, type Tone } from "@/components/ui";

const TONE: Record<RequirementStatus, Tone> = { done: "ok", in_progress: "warn", missing: "neutral" };
const WORD: Record<RequirementStatus, string> = { done: "مكتمل", in_progress: "جارٍ", missing: "لم يبدأ" };
const ICON = { done: Check, in_progress: Clock, missing: CircleDashed };

const ACTION: Record<string, { href: string; label: string } | undefined> = {
  reports: { href: "/trainee/report", label: "التقرير الشهري" },
  theoretical: { href: "/trainee/profile#readiness", label: "التدريب النظري" },
};

export default function LicencePage() {
  const account = useAccount()!;
  const { trainees, reports } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const rows = licencePassport(t, { reports: reports.filter((r) => r.traineeId === t.id), now: appNow(), ...passportContext(t) });
  const done = rows.filter((r) => r.status === "done").length;
  const complete = done === rows.length;
  const remaining = rows.filter((r) => r.status !== "done");
  const [applied, setApplied] = useState(false);

  return (
    <div className="pb-28">
      <PageHeader title="جواز الرخصة" purpose="كل ما تحتاجه لطلب رخصة المحاماة، مع الجهة التي يأتي منها كل متطلب. لا تحتاج رفع أي مستند هنا." />

      <div className="card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="num text-[32px] font-bold">{done} <span className="text-[16px] font-semibold text-ink-2">من {rows.length} متطلبات مكتملة</span></p>
          <Explain term="جواز الرخصة">قائمة واحدة تجمع متطلبات الرخصة من ناجز ووزارة العدل والهيئة ومركز التدريب العدلي وقوى والتأمينات. تتحدث الحالة تلقائيًا من مصدرها.</Explain>
        </div>
        <div className="mt-4"><BrickBar done={done} total={rows.length} courses={2} label={`${done} من ${rows.length} متطلبات مكتملة`} /></div>
      </div>

      <ol className="mt-6 flex flex-col gap-2">
        {rows.map((r, i) => {
          const Icon = ICON[r.status];
          const action = r.status !== "done" ? ACTION[r.key] : undefined;
          return (
            <li key={r.key} className="card flex flex-wrap items-center gap-4 p-4">
              <span className={`grid size-9 shrink-0 place-items-center rounded-[3px] ${r.status === "done" ? "bg-primary text-white" : r.status === "in_progress" ? "bg-warn-wash text-warn" : "border border-dashed border-ink-3/60 text-ink-3"}`} aria-hidden="true">
                <Icon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold"><span className="num text-ink-3">{i + 1}.</span> {r.title}</p>
                <p className="text-[14px] text-ink-2">{r.detail}</p>
                <SourceTag source={r.source} />
              </div>
              <div className="flex items-center gap-2">
                <Chip tone={TONE[r.status]}>{WORD[r.status]}</Chip>
                {action && <Link href={action.href} className="btn btn-quiet">{action.label}</Link>}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[13px] text-ink-3">المتطلبات وفق نظام المحاماة ولائحته التنفيذية (المواد 28–34). تُطلب شهادة خلو السوابق من وزارة العدل عند التقديم.</p>

      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-surface/95 backdrop-blur lg:bottom-0">
        <div className="gutter flex flex-wrap items-center justify-between gap-3 py-3 lg:ps-[calc(14rem+2rem)]">
          <p className="text-[14px] text-ink-2" id="apply-reason">
            {applied ? "أُرسل طلبك إلى الهيئة عبر ناجز. تتابع حالته من هنا." : complete ? "اكتملت المتطلبات. يُرسل الطلب إلى الهيئة عبر ناجز." : `يُتاح التقديم بعد اكتمال: ${remaining.map((r) => r.title).join("، ")}.`}
          </p>
          <button type="button" className="btn btn-primary" disabled={!complete || applied} aria-describedby="apply-reason" onClick={() => setApplied(true)}>قدّم طلب الرخصة</button>
        </div>
      </div>
    </div>
  );
}
