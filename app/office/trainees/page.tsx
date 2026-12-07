"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { MODULES, OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { CoverageList } from "@/components/coverage";
import { Attachments } from "@/components/attachments";
import {
  AREA_LABEL, ESCALATION_LABEL, YEAR_LABEL, hostName, trainingMonth, trainingYear, REPORT_STATUS_LABEL, SESSION_CHECK_LABEL, SESSION_ROLE_LABEL, dateLabel, escalation, monthLabel, planProgress,
} from "@/lib/domain/rules";
import type { MonthlyReport } from "@/lib/domain/types";
import { CHECK_TONE, Chip, EmptyState, Explain, PageHeader, REPORT_TONE, STAGE_TONE, Section } from "@/components/ui";

export default function OfficeTrainees() {
  const account = useAccount()!;
  const data = useStore();
  const now = appNow();
  const supervisor = SUPERVISORS.find((s) => s.id === account.refId)!;
  const trainees = data.trainees.filter((t) => t.supervisorId === supervisor.id);
  const waiting = data.reports.filter((r) => r.status === "submitted" && trainees.some((t) => t.id === r.traineeId)).sort((a, b) => a.month.localeCompare(b.month));
  const [done, setDone] = useState<{ name: string; approved: boolean } | null>(null);

  return (
    <div>
      <PageHeader title="المتدربون والتقارير" purpose="اعتماد التقارير الشهرية، وحال كل متدرب في خطته" />

      {done && (
        <p role="status" className="card mb-5 flex items-center gap-2 bg-ok-wash p-4 font-semibold text-ok">
          <Check size={18} aria-hidden="true" /> {done.approved ? `اعتُمد تقرير ${done.name}. احتُسبت المهام والجلسات المؤكدة في خطته، ووصله إشعار.` : `أُعيد التقرير إلى ${done.name} مع ملاحظتك. يعدّله ويعيد إرساله.`}
        </p>
      )}

      <Section title="بانتظار اعتمادك" hint="الجلسات تحمل نتيجة التحقق من ناجز. لا يُرفض أي تقرير بسبب «بيانات التحقق غير متاحة»؛ أكّد ما تعرفه أنت.">
        {waiting.length === 0 ? <EmptyState title="لا تقارير بانتظارك" body="يصلك تقرير كل متدرب قبل العاشر من الشهر التالي. ستظهر هنا فور إرساله." /> : (
          <div className="flex flex-col gap-4">
            {waiting.map((r) => <ReviewCard key={r.id} report={r} onDone={(approved) => setDone({ name: trainees.find((t) => t.id === r.traineeId)!.name, approved })} />)}
          </div>
        )}
      </Section>

      <Section title="متدربوك" hint={`لديك ${trainees.length} من ${supervisor.traineeCap} متدربين، وفق الحد الذي تحدده الهيئة (المادة 30 من اللائحة التنفيذية لنظام المحاماة).`}>
        <ul className="grid gap-3 md:grid-cols-2">
          {trainees.map((t) => {
            const e = escalation(t, data.reports, data.justifications, data.contacts, now);
            const plan = PLANS.find((p) => p.id === t.planId);
            const prog = plan ? planProgress(plan, data.tasks.filter((k) => k.traineeId === t.id), data.reports.filter((r) => r.traineeId === t.id)) : [];
            const pct = prog.length ? Math.round(prog.reduce((a, p) => a + p.pct, 0) / prog.length) : 0;
            const last = data.reports.filter((r) => r.traineeId === t.id && r.status !== "draft").sort((a, b) => b.month.localeCompare(a.month))[0];
            return (
              <li key={t.id} className="card min-w-0 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{t.name}</p>
                    <p className="mt-1"><Chip tone="primary">{YEAR_LABEL[trainingYear(t, now)]} · الشهر <span className="num">{trainingMonth(t, now)}</span></Chip>{t.specialization && <span className="ms-2 text-[13px] text-ink-2">التخصص: {AREA_LABEL[t.specialization]}</span>}</p>
                    <p className="text-[13px] text-ink-3">منذ {t.startDate && dateLabel(t.startDate)} · آخر تقرير: {last ? `${monthLabel(last.month)} (${REPORT_STATUS_LABEL[last.status]})` : "لا يوجد"}</p>
                  </div>
                  <Chip tone={STAGE_TONE[e.stage]}>{ESCALATION_LABEL[e.stage]}</Chip>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line-soft"><span className="block h-full rounded-full bg-primary bar-grow" style={{ width: `${pct}%` }} /></span>
                  <span className="num text-[13px] text-ink-2">{pct}% من الخطة</span>
                </div>
                {e.missing.length > 0 && <p className="mt-2 text-[13px] text-warn">تقارير لم تصل: {e.missing.map(monthLabel).join("، ")}</p>}
                {plan && trainingYear(t, now) === 1 && (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="eyebrow mb-2">التأسيس الشامل</p>
                    <CoverageList compact t={t} plan={plan} office={OFFICES.find((o) => o.id === t.officeId)!} placements={data.placements} tasks={data.tasks} reports={data.reports} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}

function ReviewCard({ report, onDone }: { report: MonthlyReport; onDone: (approved: boolean) => void }) {
  const account = useAccount()!;
  const { trainees, tasks, placements, setReportStatus, updateSession, log } = useStore();
  const t = trainees.find((x) => x.id === report.traineeId)!;
  const plan = PLANS.find((p) => p.id === t.planId)!;
  const item = (id: string) => plan.items.find((i) => i.id === id)?.title;
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState("");

  const act = (approved: boolean) => {
    const at = appNow().toISOString();
    setReportStatus(report.id, approved ? "approved" : "returned", approved ? undefined : note.trim(), at);
    for (const f of useStore.getState().attachments) if (f.refId === `report:${report.id}` && f.status === "submitted") useStore.getState().reviewAttachment(f.id, approved ? "approved" : "returned", account.name, at, approved ? undefined : note.trim());
    void log({ actor: account.name, role: "office", action: approved ? "اعتماد تقرير شهري" : "إعادة تقرير بملاحظة", refId: report.id, payload: { note } });
    onDone(approved);
  };

  return (
    <article className="card overflow-hidden" aria-label={`تقرير ${t.name}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg p-4">
        <div>
          <p className="font-bold">{t.name} · تقرير {monthLabel(report.month)}</p>
          <p className="text-[13px] text-ink-3">أُرسل {report.submittedAt && dateLabel(report.submittedAt)}</p>
        </div>
        <Chip tone={REPORT_TONE[report.status]}>{REPORT_STATUS_LABEL[report.status]}</Chip>
      </div>
      <div className="grid gap-5 p-4 lg:grid-cols-2">
        <div>
          <h3 className="eyebrow">المهام المنجزة</h3>
          <ul className="mt-2 space-y-2">
            {report.taskIds.map((id) => { const k = tasks.find((x) => x.id === id); return k && (
              <li key={id}><span className="block font-semibold">{k.title}</span><span className="text-[13px] text-ink-3">يُحتسب في: {item(k.planItemId)}</span></li>
            ); })}
            {report.taskIds.length === 0 && <li className="text-ink-3">لا مهام.</li>}
          </ul>
          {report.study.length > 0 && <>
            <h3 className="eyebrow mt-5">دراسة بديلة لبنود لا يغطيها المكتب</h3>
            <ul className="mt-2 space-y-2">
              {report.study.map((s) => (
                <li key={s.moduleId}><span className="block font-semibold">{MODULES.find((m) => m.id === s.moduleId)?.title}</span><span className="text-[13px] text-ink-3"><span className="num">{s.hours}</span> ساعة · يُحتسب في: {item(s.planItemId)}</span></li>
              ))}
            </ul>
          </>}
          {report.summary && <><h3 className="eyebrow mt-5">ملخص المتدرب</h3><p className="mt-1">{report.summary}</p></>}
          <div className="mt-5"><Attachments refId={`report:${report.id}`} account={account} canReview title="مستندات داعمة" emptyText="لم يرفق المتدرب مستندات هذا الشهر." /></div>
        </div>
        <div>
          <h3 className="eyebrow flex flex-wrap items-center gap-2">الجلسات والتحقق من ناجز <Explain term="بيانات التحقق غير متاحة">لا يوجد سجل يثبت الحضور، كحضور المستمع غير المسجل بالاسم. ليس رفضًا: إن كنت حاضرًا فاعتمادك يؤكده.</Explain></h3>
          <ul className="mt-2 space-y-3">
            {report.sessions.map((s) => (
              <li key={s.id} className="rounded-ui border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="num font-semibold" dir="ltr">{s.najizRef}</span>
                  {s.check && <Chip tone={CHECK_TONE[s.check]}>{SESSION_CHECK_LABEL[s.check]}</Chip>}
                </div>
                <p className="text-[13px] text-ink-2">{s.court} · {dateLabel(s.date)} · {SESSION_ROLE_LABEL[s.role]} · يُحتسب في: {item(s.planItemId)}</p>
                {s.placementId && <p className="mt-1"><Chip tone="info">ضمن التدريب التكميلي لدى {(() => { const p = placements.find((x) => x.id === s.placementId); return p ? `${hostName(p, OFFICES)}${p.hostSupervisor ? ` · يعتمد جلساتها ${p.hostSupervisor}` : ""}` : ""; })()}</Chip></p>}
                {s.clarification && <p className="mt-1 text-[14px]"><span className="text-ink-3">توضيح المتدرب: </span>{s.clarification}</p>}
                {s.check && s.check !== "confirmed" && (s.attestedBy
                  ? <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-ok"><Check size={14} aria-hidden="true" /> أكّد {s.attestedBy} الحضور. تبقى نتيجة ناجز كما هي.</p>
                  : <button type="button" className="btn btn-soft btn-sm mt-2" onClick={() => { updateSession(report.id, s.id, { attestedBy: account.name }); void log({ actor: account.name, role: "office", action: "تأكيد المشرف حضور جلسة دون سجل في ناجز", refId: s.id, payload: { ref: s.najizRef } }); }}>
                      <Check size={14} aria-hidden="true" /> أؤكد حضوره بصفتي المشرف</button>)}
              </li>
            ))}
            {report.sessions.length === 0 && <li className="text-ink-3">لا جلسات هذا الشهر.</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-line p-4">
        {returning ? (
          <div>
            <label className="block"><span className="font-semibold">ملاحظتك للمتدرب (مطلوبة)</span>
              <textarea autoFocus className="field mt-1 min-h-20 py-2" placeholder="ما الذي يحتاج تعديلًا؟" value={note} onChange={(e) => setNote(e.target.value)} /></label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" disabled={!note.trim()} onClick={() => act(false)}>أعد التقرير بالملاحظة</button>
              <button type="button" className="btn btn-quiet" onClick={() => setReturning(false)}>إلغاء</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" onClick={() => act(true)}>اعتمد التقرير</button>
            <button type="button" className="btn btn-secondary" onClick={() => setReturning(true)}>أعد بملاحظة</button>
            <p className="text-[13px] text-ink-3">باعتمادك تؤكد أن ما ورد صحيح بحسب علمك.</p>
          </div>
        )}
      </div>
    </article>
  );
}
