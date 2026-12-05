"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, ButtonLink, Clause, DocRef, EmptyState, EvidenceChip, Icon, Money, NumberValue, Sheet, Skeleton } from "@/components/ui";
import { EventDrawer } from "@/components/journey/event-drawer";
import { ordered, eventLabels, geoLabels, LtrText, payLabels, signoffLabels, sourceLabels } from "@/components/journey/events";
import { CasePage, casePath } from "@/components/journey/shell";
import { attendanceMinutes, confirmLink, isoWeek, suggestLinks } from "@/lib/engine";
import { useCaseStore } from "@/lib/store";
import { usePlatformStore } from "@/lib/platform-store";
import type { CaseFile, FactEvent } from "@/lib/types";

function EventRow({ e, c }: { e: FactEvent; c: CaseFile }) {
  const icon = e.attendance ? "shield" : e.report ? "file" : e.payday ? "check" : e.kind === "course_fee" ? "download" : "file";
  return <li id={e.id} className="scroll-mt-4 border-b border-rule py-3 last:border-b-0">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Icon name={icon} className="text-diwan" />
      <strong>{eventLabels[e.kind]}</strong> <EvidenceChip level={e.source.evidence} />
      <DocRef index={e.id} /> <bdi dir="ltr" className="text-sm text-ink-2">{e.date}</bdi>
    </div>
    {e.amount !== undefined && <p><Money amount={e.amount} currency /> <span className="text-sm text-ink-2">· {sourceLabels[e.source.type]}</span></p>}
    {e.attendance && <p>{geoLabels[e.attendance.geo]} · إقرار ذاتي {e.attendance.checkOut && <>· <NumberValue value={attendanceMinutes(e) / 60} /> ساعة من سجل الحضور</>}</p>}
    {e.report && <p>{e.report.summaryAr} · {e.report.planItem ?? "خارج الخطة"} · {signoffLabels[e.report.signoff.status]}</p>}
    {e.payday && <p>{payLabels[e.payday.status]} · <bdi dir="ltr">{e.payday.month}</bdi></p>}
    {e.task && <p>{e.task.title} · {e.task.planItem ?? "خارج الخطة"}</p>}
    {e.hours !== undefined && <p><NumberValue value={e.hours} /> ساعة · {sourceLabels[e.source.type]}</p>}
    {e.linkedRequestId && <a href={`#${encodeURIComponent(e.linkedRequestId)}`} className="text-diwan underline">عرض طلب الإرجاع المرتبط</a>}
    {e.source.note && <p className="text-sm text-ink-2">{e.source.note}</p>}
    {e.source.attachmentIds.length > 0 && <details className="text-sm text-ink-2">
      <summary className="w-fit cursor-pointer py-2">المرفقات وبصماتها</summary>
      {c.attachments.filter((a) => e.source.attachmentIds.includes(a.id)).map((a) => <div key={a.id}>
        <bdi dir="auto" className="break-all">{a.name}</bdi>
        <bdi dir="ltr" className="block break-all font-mono">{a.sha256}</bdi>
      </div>)}
    </details>}
  </li>;
}

function Timeline({ c }: { c: CaseFile }) {
  const query = useSearchParams();
  const rawMonth = query.get("returnMonth");
  const returnMonth = rawMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : undefined;
  const [drawer, setDrawer] = useState(Boolean(returnMonth));
  const [dismissed, setDismissed] = useState<string[]>([]);
  const opener = useRef<HTMLButtonElement>(null);
  const office = usePlatformStore((s) => s.offices.find((o) => o.id === c.officeId));
  const path = casePath(c.id);
  const events = ordered(c);
  const attendance = new Map<string, FactEvent[]>();
  for (const e of events.filter((e) => e.kind === "attendance")) {
    const week = isoWeek(e.date);
    attendance.set(week, [...(attendance.get(week) ?? []), e]);
  }

  useEffect(() => {
    function reveal() {
      const id = window.location.hash.slice(1);
      if (!id) return;
      let decoded: string;
      try { decoded = decodeURIComponent(id); } catch { return; }
      const row = document.getElementById(decoded);
      const details = row?.closest("details");
      if (details) details.open = true;
      row?.scrollIntoView({ block: "start" });
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);

  return <>
    <div className="flex flex-wrap items-center gap-2">
      <Button ref={opener} onClick={() => setDrawer(true)}>إضافة واقعة</Button>
      <ButtonLink href={`${path}/result`}>عرض النتائج</ButtonLink>
      <ButtonLink href={`${path}/complaint`}>إعداد شكوى</ButtonLink>
      <ButtonLink href={`${path}/file`}>ملف الوقائع</ButtonLink>
      {office && ["removed", "training_suspended"].includes(office.status) && <ButtonLink href={`${path}/relocate`}>خيارات الانتقال</ButtonLink>}
    </div>
    {suggestLinks(c).filter((s) => !dismissed.includes(s.transferId)).map((s) =>
      <Sheet key={s.transferId} className="grid gap-2 border-diwan bg-green-wash">
        <p className="flex items-center gap-2 font-medium"><Icon name="link" /><span><LtrText text={s.promptAr} /></span></p>
        <p className="text-sm text-ink-2">التحويل <bdi dir="ltr">{s.transferId}</bdi> · الطلب <bdi dir="ltr">{s.requestId}</bdi></p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => {
            const store = useCaseStore.getState();
            const current = store.cases[c.id];
            if (!current || !suggestLinks(current).some((link) => link.transferId === s.transferId && link.requestId === s.requestId)) return;
            const applied = confirmLink(current, s).events.find((e) => e.id === s.transferId);
            if (applied) store.updateEvent(c.id, applied);
          }}>تأكيد الربط</Button>
          <Button variant="text" onClick={() => setDismissed((old) => [...old, s.transferId])}>ليس الآن</Button>
        </div>
      </Sheet>)}
    <Sheet>
      <Clause index={1}>الوقائع المؤكّدة</Clause>
      {events.length ? <ul className="mt-2">
        {events.map((e) => {
          if (e.kind !== "attendance") return <EventRow key={e.id} e={e} c={c} />;
          const week = isoWeek(e.date);
          const rows = attendance.get(week)!;
          if (rows[0].id !== e.id) return null;
          return <li key={week} className="border-b border-rule last:border-b-0">
            <details><summary className="min-h-11 cursor-pointer py-3 font-medium">سجل حضور الأسبوع <bdi dir="ltr">{week}</bdi> · <NumberValue value={rows.length} /> أيام</summary>
              <ul className="ps-4">{rows.map((row) => <EventRow key={row.id} e={row} c={c} />)}</ul>
            </details>
          </li>;
        })}
      </ul> : <EmptyState title="لم تُضف وقائع بعد">ابدأ بتسجيل واقعة أو إرفاق مستند افتراضي.</EmptyState>}
    </Sheet>
    {drawer && <EventDrawer c={c} returnMonth={returnMonth} onClose={() => {
      setDrawer(false);
      if (returnMonth) window.history.replaceState(null, "", path);
      requestAnimationFrame(() => opener.current?.focus());
    }} />}
  </>;
}

export default function TimelinePage() {
  return <CasePage title="سجل الوقائع">{(c) => <Suspense fallback={<Skeleton />}><Timeline key={c.id} c={c} /></Suspense>}</CasePage>;
}
