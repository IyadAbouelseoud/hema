"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Button, ButtonLink, DocketHeader, DualDate, EmptyState, Icon, SealStamp, Sheet, Skeleton, Wordmark } from "@/components/ui";
import { CHAIN_NOTE_AR } from "@/lib/crypto/chain";
import { FINGERPRINT_NOTE_AR } from "@/lib/crypto/hash";
import { analyzeCase } from "@/lib/engine";
import { OFFICES } from "@/lib/fixtures/network";
import { SARA } from "@/lib/fixtures/sara";
import { LEGAL_DISCLAIMER_AR, LEGAL_REFS } from "@/lib/legal/refs";
import { ROUTES, suggestedRoutes } from "@/lib/routing";
import { useCaseStore } from "@/lib/store";
import type { CaseFile, RouteId } from "@/lib/types";
import { downloadJson, makeFileExport, makeFileSnapshot } from "./export-data";
import { FactEvidence, indexFacts } from "./facts";
import { Findings, HoursLedger, PaydayLedger, WageLedger } from "./ledgers";
import { RoutingChooser } from "./routing-chooser";

const subscribeHydration = (callback: () => void) => useCaseStore.persist.onFinishHydration(callback);
const hasHydrated = () => useCaseStore.persist.hasHydrated();

export function CaseFileOutput() {
  const { id } = useParams<{ id: string }>();
  const query = useSearchParams();
  const complete = id === SARA.id && query.get("sample") === "complete";
  const saved = useCaseStore((state) => state.cases[id]);
  const ready = useSyncExternalStore(subscribeHydration, hasHydrated, () => false);
  const caseFile = complete ? SARA : saved;

  if (!ready) return <Skeleton label="جارٍ إعداد ملف الوقائع" />;
  if (!caseFile) return <EmptyState title="لم نجد هذا الملف" action={<ButtonLink href="/">العودة إلى إنصاف</ButtonLink>}>افتح الملف من الجهاز الذي حفظته عليه.</EmptyState>;
  return <Dossier key={`${id}-${complete}`} caseFile={caseFile} complete={complete} />;
}

function Dossier({ caseFile, complete }: { caseFile: CaseFile; complete: boolean }) {
  const [markedFraud, setMarkedFraud] = useState(false);
  const [chosen, setChosen] = useState<RouteId[]>([]);
  const [retry, setRetry] = useState(0);
  const [snapshotState, setSnapshotState] = useState<{ caseFile: CaseFile; snapshot?: Awaited<ReturnType<typeof makeFileSnapshot>> }>();
  const [exportState, setExportState] = useState<{ request: object; data?: Awaited<ReturnType<typeof makeFileExport>>; verifyUrl?: string }>();
  const analysis = useMemo(() => analyzeCase(caseFile), [caseFile]);
  const events = useMemo(() => caseFile.events.filter((event) => event.confirmedByUser), [caseFile]);
  const index = useMemo(() => indexFacts(events), [events]);
  const routes = useMemo(() => suggestedRoutes(analysis, markedFraud, caseFile.fundedBy), [analysis, markedFraud, caseFile.fundedBy]);
  const selected = useMemo(() => chosen.filter((route) => routes.includes(route)), [chosen, routes]);
  const snapshot = snapshotState?.caseFile === caseFile ? snapshotState.snapshot : undefined;
  const request = useMemo(() => ({ snapshot, selected }), [snapshot, selected]);
  const current = exportState?.request === request ? exportState : undefined;
  const data = current?.data;
  const failed = (snapshotState?.caseFile === caseFile && !snapshot) || (current !== undefined && !data);
  const latestDate = events.map((event) => event.date).sort().at(-1);
  const office = OFFICES.find((item) => item.id === caseFile.officeId);
  const legalRefs = [...new Set(analysis.findings.flatMap((finding) => finding.legalRefIds))].map((id) => LEGAL_REFS[id]).filter(Boolean);

  useEffect(() => {
    let active = true;
    makeFileSnapshot(caseFile, analysis).then(
      (result) => { if (active) setSnapshotState({ caseFile, snapshot: result }); },
      () => { if (active) setSnapshotState({ caseFile }); },
    );
    return () => { active = false; };
  }, [caseFile, analysis, retry]);

  useEffect(() => {
    if (!request.snapshot) return;
    let active = true;
    makeFileExport(request.snapshot, request.selected).then(
      (result) => {
        if (!active) return;
        const url = new URL("/verify", window.location.origin);
        url.searchParams.set("h", result.fingerprint);
        setExportState({ request, data: result, verifyUrl: url.href });
      },
      () => { if (active) setExportState({ request }); },
    );
    return () => { active = false; };
  }, [request, retry]);

  return (
    <div className="grid gap-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button disabled={!data} onClick={() => window.print()}><Icon name="print" />اطبع الملف</Button>
          <Button variant="text" disabled={!data} onClick={() => data && downloadJson("insaf-case.json", data)}><Icon name="download" />تنزيل نسخة البيانات (<bdi dir="ltr">JSON</bdi>)</Button>
          <Button variant="text" disabled={!snapshot?.head} onClick={() => snapshot && downloadJson("insaf-audit.json", { entries: snapshot.entries, head: snapshot.head })}>تنزيل سلسلة الوقائع</Button>
        </div>
        {failed && <p className="flex items-center gap-2 text-zone-red" role="status"><Icon name="alert" />تعذّر إعداد البصمة.<Button variant="text" onClick={() => { setSnapshotState(undefined); setExportState(undefined); setRetry((value) => value + 1); }}>أعد المحاولة</Button></p>}
        {!data && !failed && <div className="w-full"><Skeleton label="جارٍ إعداد بصمة الملف" rows={1} /></div>}
      </div>

      <RoutingChooser routes={routes} selected={selected} markedFraud={markedFraud}
        onMarkFraud={(value) => { setMarkedFraud(value); if (!value) setChosen((list) => list.filter((route) => route !== "PP_NAZAHA")); }}
        onSelect={(route, value) => setChosen((list) => value ? [...list, route] : list.filter((item) => item !== route))} />

      <Sheet className="file-dossier" aria-labelledby="file-title">
        <header className="dossier-title border-b-[3px] border-double border-ink pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Wordmark caption={false} className="dossier-mark" />
            <p className="border border-dashed border-ink-3 px-2 py-0.5 text-sm text-ink-2">نموذج افتراضي{complete && " · عينة سارة المكتملة"}</p>
          </div>
          <h1 id="file-title" className="display mt-4 text-[2.6rem]">ملف الوقائع</h1>
          <p className="text-sm text-ink-2">وقائع ومصادر ومستويات إثبات. لا يتضمن حكمًا على أي جهة.</p>
          <DocketHeader className="mt-3"
            items={[
              { label: "الملف", value: caseFile.id, mono: true },
              { label: "التاريخ", value: <DualDate date={analysis.generatedAt} /> },
              { label: "الوقائع المؤكّدة", value: <bdi dir="ltr">{events.length}</bdi> },
            ]}
          />
        </header>

        <dl className="dossier-party my-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm sm:grid-cols-4">
          <div><dt>المتدرب</dt><dd>{caseFile.traineeAlias}</dd></div>
          <div><dt>جهة التدريب</dt><dd>{office?.nameAr ?? caseFile.officeId ?? "لم تُحدّد"}</dd></div>
          <div><dt>المشرف</dt><dd>{caseFile.supervisorAlias ?? "لم يُحدّد"}</dd></div>
          <div><dt>الفترة</dt><dd><bdi dir="ltr">{caseFile.contractDate}</bdi>{latestDate && <> إلى <bdi dir="ltr">{latestDate}</bdi></>}</dd></div>
          {caseFile.registrationDate && <div><dt>تاريخ القيد</dt><dd><bdi dir="ltr">{caseFile.registrationDate}</bdi></dd></div>}
          <div><dt>أُنشئ في</dt><dd><bdi dir="ltr">{analysis.generatedAt.slice(0, 10)}</bdi></dd></div>
          <div className="sm:col-span-2"><dt>الجهات المختارة</dt><dd>{selected.length ? selected.map((route) => <p key={route}>{ROUTES[route].nameAr}{route === "LABOR_CLAIM" && <> · {LEGAL_DISCLAIMER_AR}</>}</p>) : "لم تُختر جهة"}</dd></div>
        </dl>

        <div className="dossier-grid grid gap-4 lg:grid-cols-2">
          <WageLedger analysis={analysis} caseFile={caseFile} index={index} />
          <div className="grid content-start gap-4">
            <HoursLedger events={events} findings={analysis.findings} index={index} />
            <PaydayLedger caseFile={caseFile} events={events} index={index} />
          </div>
        </div>

        <div className="dossier-claims">
          <Findings findings={analysis.findings} index={index} />
          <FactEvidence caseFile={caseFile} events={events} index={index} />
        </div>

        {legalRefs.length > 0 && <section className="dossier-section" aria-labelledby="refs-title">
          <h2 id="refs-title">مراجع للمراجعة القانونية</h2>
          <ul className="dossier-legal grid gap-2 md:grid-cols-2">
            {legalRefs.map((reference) => (
              <li key={reference.id}>
                <a href={reference.url} className="text-green-ink underline underline-offset-2">{reference.law} · {reference.article}</a>
                <p className="no-print">{reference.quoteAr}</p>
                <span className="dossier-source">{LEGAL_DISCLAIMER_AR}</span>
              </li>
            ))}
          </ul>
        </section>}

        <footer className="dossier-footer grid grid-cols-[1fr_auto] items-center gap-3 border-t border-ink pt-3">
          <div className="min-w-0">
            <h2 className="display text-xl">بصمة الملف</h2>
            <bdi dir="ltr" className="block break-all font-mono text-sm">{data?.fingerprint ?? "—"}</bdi>
            <p className="dossier-source">{FINGERPRINT_NOTE_AR}</p>
            <h2 className="mt-1 font-bold">بصمة آخر قيد في سلسلة النسخة المصدّرة</h2>
            <bdi dir="ltr" className="block break-all font-mono text-sm">{snapshot?.head ?? "—"}</bdi>
            <p className="dossier-source">{CHAIN_NOTE_AR}</p>
            <p className="dossier-source">تبدأ هذه السلسلة من لقطة الوقائع المؤكّدة وقت إنشاء الملف.</p>
          </div>
          <div className="flex items-center gap-4">
          {data && <SealStamp label="مختوم" ring="إنصاف · ملف وقائع مختوم ببصمة · غير معدّل منذ التصدير ·" className="dossier-seal size-24" />}
          {current?.verifyUrl && <Link href={current.verifyUrl} className="grid min-h-11 justify-items-center gap-1 text-sm text-green-ink underline underline-offset-2"><QRCodeSVG value={current.verifyUrl} title="رمز التحقق من بصمة هذا الملف" size={90} marginSize={2} fgColor="#15171A" />تحقّق من البصمة</Link>}
          </div>
        </footer>
      </Sheet>
    </div>
  );
}
