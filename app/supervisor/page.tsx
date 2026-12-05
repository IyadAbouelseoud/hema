"use client";
import { useId, useMemo, useState } from "react";
import type { CaseFile, FactEvent } from "@/lib/types";
import { Button, Clause, DualDate, EmptyState, Field, NumberValue, Sheet } from "@/components/ui";
import { fmtDate, integrityAlertsFor, pendingReports, useCases, useNow } from "@/components/console/data";
import { ActionError, ConsoleTitle } from "@/components/console/shell";
import { RULES, weeklyHours } from "@/lib/engine";
import { useCaseStore } from "@/lib/store";
import { ACTOR_BY_ROLE, usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. Supervisor view (blueprint-v2 §2, §11 step 8). Mobile first.
// Sign-off writes through M1's useCaseStore (updateEvent, or upsertCase for fixture trainees not yet in it).

const SCALE = 60; // hours shown on the bar

export default function SupervisorPage() {
  const now = useNow();
  const offices = usePlatformStore((s) => s.offices);
  const [officeId, setOfficeId] = useState("off-sana");
  const all = useCases();
  const cases = useMemo(() => all.filter((c) => c.officeId === officeId), [all, officeId]);
  const queue = pendingReports(cases);
  const alerts = integrityAlertsFor(cases);

  return (
    <>
      <ConsoleTitle
        docket={[{ label: "القائمة", value: "اعتماد التقارير اليومية" }, { label: "التاريخ", value: <DualDate date={now} /> }, { label: "بانتظارك", value: <><NumberValue value={queue.length} /> تقرير</> }]}
        title="تقارير المتدربين وساعاتهم"
        lede="اعتمادك يثبت أن التقرير يطابق ما أُنجز. الإعادة تحتاج ملاحظة واضحة يراها المتدرب." />

      <label className="mb-8 grid max-w-sm gap-1">
        <span className="font-medium">مكتب المشرف (للعرض التجريبي)</span>
        <select className="field-input" value={officeId} onChange={(e) => setOfficeId(e.target.value)}>
          {offices.map((o) => <option key={o.id} value={o.id}>{o.nameAr}</option>)}
        </select>
      </label>

      <section aria-labelledby="q" className="mb-10">
        <Clause index={1} className="mb-3"><span id="q">تقارير بانتظار الاعتماد</span></Clause>
        {queue.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {queue.map(({ c, e, hours }) => <ReportCard key={`${c.id}-${e.id}`} c={c} e={e} hours={hours} />)}
          </ul>
        ) : <EmptyState title="لا تقارير بانتظارك">كل تقارير هذا المكتب معتمدة أو معادة بملاحظة.</EmptyState>}
      </section>

      <section aria-labelledby="h" className="mb-10">
        <Clause index={2} className="mb-1"><span id="h">ساعات الأسبوع</span></Clause>
        <p className="mb-3 text-sm text-ink-2">الحد الأدنى <NumberValue value={RULES.WEEKLY_HOURS_MIN} /> ساعة والحد الأعلى <NumberValue value={RULES.WEEKLY_HOURS_LIMIT} /> ساعة. مصدر الرقم: سجل الحضور والانصراف المؤكد.</p>
        <div className="grid gap-4">
          {cases.map((c) => {
            const w = weeklyHours(c.events.filter((e) => e.confirmedByUser)).at(-1);
            return (
              <div key={c.id} className="grid gap-1 sm:grid-cols-[10rem_1fr_6rem] sm:items-center sm:gap-4">
                <span className="font-medium">{c.traineeAlias}</span>
                {w ? <HoursBar hours={w.hours} /> : <span className="text-sm text-ink-2">لا يوجد حضور مسجّل هذا الأسبوع</span>}
                <span className="text-sm">{w ? <><NumberValue value={w.hours} className="font-mono" /> ساعة <span className="text-ink-2">· <bdi dir="ltr">{w.week}</bdi></span></> : "—"}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="a">
        <Clause index={3} className="mb-1"><span id="a">تنبيهات النزاهة</span></Clause>
        <p className="mb-3 text-sm text-ink-2">تنبيه محايد يراه المتدرب والمشرف معًا. ليس اتهامًا ولا يُرسل لأي جهة.</p>
        {alerts.length ? (
          <ul className="grid gap-3">
            {alerts.map((a) => (
              <li key={`${a.caseId}-${a.week}`}><Sheet className="p-4">
                <p className="font-semibold">أسبوع دون الحد الأدنى للتدريب — {a.traineeAlias}</p>
                <p className="mt-1"><NumberValue value={a.hours} className="font-mono" /> ساعة من <NumberValue value={RULES.WEEKLY_HOURS_MIN} /> في الأسبوع <bdi dir="ltr" className="font-mono">{a.week}</bdi>.
                  {a.returnedReports > 0 && <> أُعيد <NumberValue value={a.returnedReports} /> من تقاريره مع ملاحظة.</>}</p>
                <p className="mt-1 text-ink-2">الخطوة التالية: اتفقا على إكمال الساعات ليُحتسب التدريب كاملًا.</p>
              </Sheet></li>
            ))}
          </ul>
        ) : <EmptyState title="لا تنبيهات هذا الأسبوع">كل الأسابيع المكتملة فوق الحد الأدنى.</EmptyState>}
      </section>
    </>
  );
}

function HoursBar({ hours }: { hours: number }) {
  const pct = (h: number) => `${Math.min(100, (h / SCALE) * 100)}%`;
  const below = hours < RULES.WEEKLY_HOURS_MIN, over = hours > RULES.WEEKLY_HOURS_LIMIT;
  return (
    <div className="relative h-6 border border-rule bg-sheet" role="img" aria-label={`${hours} ساعة؛ الحد الأدنى ${RULES.WEEKLY_HOURS_MIN} والأعلى ${RULES.WEEKLY_HOURS_LIMIT}`}>
      <div className={`h-full ${below ? "bg-zone-yellow/60" : over ? "bg-zone-red/60" : "bg-diwan/70"}`} style={{ width: pct(hours) }} />
      {[RULES.WEEKLY_HOURS_MIN, RULES.WEEKLY_HOURS_LIMIT].map((m) => (
        <span key={m} className="absolute inset-y-[-4px] w-0 border-s-2 border-ink" style={{ insetInlineStart: pct(m) }}>
          <span className="absolute -top-5 -translate-x-1/2 font-mono text-[11px] text-ink-2" dir="ltr">{m}</span>
        </span>
      ))}
    </div>
  );
}

function ReportCard({ c, e, hours }: { c: CaseFile; e: FactEvent & { report: NonNullable<FactEvent["report"]> }; hours?: number }) {
  const inStore = useCaseStore((s) => !!s.cases[c.id]);
  const { updateEvent, upsertCase } = useCaseStore.getState();
  const log = usePlatformStore((s) => s.logSupervisorSignoff);
  const [returning, setReturning] = useState(false);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string>();
  const errId = useId();

  const sign = (status: "approved" | "returned") => {
    if (status === "returned" && comment.trim().length < 5) return setError("اكتب ملاحظة واضحة يفهم منها المتدرب ما المطلوب.");
    const next: FactEvent = { ...e, report: { ...e.report, signoff: { status, by: ACTOR_BY_ROLE.supervisor, at: new Date().toISOString(), commentAr: status === "returned" ? comment.trim() : undefined } },
      source: status === "approved" ? { ...e.source, type: "supervisor_signoff", evidence: "documented" } : e.source };
    if (inStore) updateEvent(c.id, next); else upsertCase({ ...c, events: c.events.map((x) => (x.id === e.id ? next : x)) });
    log({ caseId: c.id, eventId: e.id, status, commentAr: next.report?.signoff.commentAr });
  };

  return (
    <li><Sheet className="grid gap-2 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{c.traineeAlias}</p>
        <p className="text-sm text-ink-2">{fmtDate(e.date)}{hours != null && <> · <NumberValue value={hours} className="font-mono" /> ساعة</>}</p>
      </div>
      <p className="text-sm">{e.report.inPlan ? <>بند الخطة: <b>{e.report.planItem}</b></> : <span className="text-ink-2">خارج الخطة</span>}</p>
      <p>{e.report.summaryAr}</p>
      {returning ? (
        <div className="grid gap-2">
          <Field id={`c-${e.id}`} label="ملاحظة الإعادة (مطلوبة)" error={error}>
            {(a) => <textarea {...a} rows={2} className="field-input" value={comment} onChange={(x) => setComment(x.target.value)} />}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => sign("returned")}>أعِد التقرير مع الملاحظة</Button>
            <Button variant="text" onClick={() => { setReturning(false); setError(undefined); }}>إلغاء</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => sign("approved")}>اعتماد</Button>
          <Button variant="secondary" onClick={() => setReturning(true)}>إعادة مع ملاحظة</Button>
        </div>
      )}
      <ActionError id={errId} message={!returning ? error : undefined} />
    </Sheet></li>
  );
}
