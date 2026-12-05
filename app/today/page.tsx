"use client";

import { useSyncExternalStore } from "react";
import { ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { Attendance } from "@/components/journey/attendance";
import { activeCaseKey, casePath, dateKey, JourneyShell, useJourneyReady } from "@/components/journey/shell";
import { Payday, Progress, Rights } from "@/components/journey/today-panels";
import { useCaseStore } from "@/lib/store";
import { usePlatformStore } from "@/lib/platform-store";

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(timer);
};

export default function TodayPage() {
  const ready = useJourneyReady();
  const today = useSyncExternalStore(subscribe, () => dateKey(new Date()), () => "");
  const c = useCaseStore((s) => s.cases[activeCaseKey(s)]);
  const office = usePlatformStore((s) => s.offices.find((o) => o.id === c?.officeId));
  const canRelocate = office?.status === "removed" || office?.status === "training_suspended";

  return <JourneyShell title="تدريبك اليوم" date={today || undefined} caseFile={ready ? c : undefined}>
    {!ready || !today ? <Skeleton /> : c ? <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg">{c.traineeAlias}</p>
        <ButtonLink href="/case/new">إعداد ملف جديد</ButtonLink>
      </div>
      {canRelocate && <ButtonLink variant="secondary" className="justify-self-start" href={`${casePath(c.id)}/relocate`}>راجع بيان ساعاتك واختر مكتبًا</ButtonLink>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid min-w-0 gap-6">
          <div id="attendance"><Attendance key={`${c.id}-${today}`} c={c} today={today} /></div>
          <Payday key={`${c.id}-${today}`} c={c} today={today} />
        </div>
        <div className="grid min-w-0 gap-6">
          <Progress c={c} today={today} />
          <Rights c={c} today={today} />
        </div>
      </div>
    </> : <EmptyState title="ابدأ ببيانات تدريبك" action={<ButtonLink href="/case/new">إعداد ملف جديد</ButtonLink>} />}
  </JourneyShell>;
}
