"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { ButtonLink, DocketHeader, DocRef, DualDate, EmptyState, NumberValue, Skeleton, Wordmark } from "@/components/ui";
import { useCaseStore } from "@/lib/store";
import { usePlatformStore } from "@/lib/platform-store";
import type { CaseFile } from "@/lib/types";

let platformHydration: Promise<void> | undefined;
const subscribe = () => () => {};

export function useJourneyReady() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [platformReady, setPlatformReady] = useState(false);
  useEffect(() => {
    platformHydration ??= Promise.resolve(usePlatformStore.persist.hasHydrated() ? undefined : usePlatformStore.persist.rehydrate()).then(() => {
      usePlatformStore.getState().ensureGenesis();
    });
    void useCaseStore.getState().flushAudit();
    let active = true;
    void platformHydration.finally(() => { if (active) setPlatformReady(true); });
    return () => { active = false; };
  }, []);
  return mounted && platformReady;
}

const riyadhDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", dateStyle: "short" });
export const dateKey = (date: Date) => riyadhDate.format(date);
const arabicMonth = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { month: "long", timeZone: "Asia/Riyadh" });
export const monthName = (month: string) => arabicMonth.format(new Date(`${month}-15T12:00:00+03:00`));
export const activeCaseKey = (s: ReturnType<typeof useCaseStore.getState>) => s.activeCaseId ?? "sara-demo";
export const casePath = (id: string) => `/case/${encodeURIComponent(id)}`;

export function JourneyShell({ title, children, caseFile, quickExit, date }: {
  title: ReactNode;
  children: ReactNode;
  caseFile?: CaseFile;
  quickExit?: boolean;
  date?: string;
}) {
  return (
    <>
      <header className="border-b border-ink">
        <div className="page-gutter flex min-h-[72px] max-w-5xl flex-wrap items-center justify-between gap-x-5 py-2">
          <Link href="/" aria-label="إنصاف — الصفحة الرئيسية" className="inline-flex min-h-11 items-center"><Wordmark caption={false} /></Link>
          {quickExit ? <ButtonLink href="/" variant="secondary" replace prefetch={false}>خروج سريع</ButtonLink> :
            <nav className="flex flex-wrap gap-x-4" aria-label="تنقّل المتدرب">
              <ButtonLink className="px-0" href="/today">اليوم</ButtonLink>
              {caseFile && <ButtonLink className="px-0" href={casePath(caseFile.id)}>سجل الوقائع</ButtonLink>}
              <ButtonLink className="px-0" href="/help">المساعدة</ButtonLink>
            </nav>}
        </div>
      </header>
      <main className="page-gutter mx-auto grid max-w-5xl gap-6 py-6 sm:py-9">
        <DocketHeader items={[
          { label: "الملف", value: caseFile ? <DocRef label="" index={caseFile.id} /> : "نموذج افتراضي" },
          ...(date || caseFile ? [{ label: "التاريخ", value: <DualDate date={date ?? caseFile!.createdAt} /> }] : []),
          ...(caseFile ? [{ label: "المرفقات", value: <NumberValue value={caseFile.attachments.length} /> }] : []),
        ]} />
        <h1 className="display text-[2.5rem] sm:text-[3rem]">{title}</h1>
        {children}
      </main>
    </>
  );
}

type CasePageProps = {
  title: string;
  quickExit?: boolean;
  children: (caseFile: CaseFile) => ReactNode;
};

export function CasePage(props: CasePageProps) {
  return <Suspense fallback={<JourneyShell title={props.title} quickExit={props.quickExit}><Skeleton /></JourneyShell>}>
    <CaseContent {...props} />
  </Suspense>;
}

function CaseContent({ title, quickExit, children }: CasePageProps) {
  const { id } = useParams<{ id: string }>();
  const ready = useJourneyReady();
  const c = useCaseStore((s) => s.cases[id]);
  return <JourneyShell title={title} caseFile={ready ? c : undefined} quickExit={quickExit}>
    {!ready ? <Skeleton /> : c ? children(c) : <EmptyState title="لم نجد هذا الملف" action={<ButtonLink href="/today">ارجع إلى صفحة اليوم</ButtonLink>} />}
  </JourneyShell>;
}
