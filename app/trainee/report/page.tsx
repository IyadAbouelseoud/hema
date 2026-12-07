"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCheck, Paperclip, Plus, Trash2 } from "lucide-react";
import { CATEGORY } from "@/components/plan-icons";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { Attachments } from "@/components/attachments";
import { MODULES, OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { najiz } from "@/lib/integrations";
import {
  AREA_LABEL, REPORT_DUE_DAY, REPORT_STATUS_LABEL, SESSION_CHECK_LABEL, SESSION_ROLE_LABEL, SOURCE_LABEL, addMonths, checkSession, dateLabel,
  TASK_STATUS_LABEL, hostName, monthKey, monthLabel, monthName, planGaps, recommendModules, trainingYear,
} from "@/lib/domain/rules";
import { CoverageList } from "@/components/coverage";
import type { MonthlyReport, Placement, SessionClaim, SessionRole, Trainee } from "@/lib/domain/types";
import type { AssistResponse } from "@/lib/ai/assist";
import { BrickBar, CHECK_TONE, Chip, EmptyState, Explain, IconBadge, PageHeader, SourceTag } from "@/components/ui";

const STEPS = ["المهام", "الجلسات", "التغطية والإرسال"];
const uid = () => Math.random().toString(36).slice(2, 9);

export default function MonthlyReportPage() {
  const account = useAccount()!;
  const { trainees, tasks, reports, placements, upsertReport } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const now = appNow();
  const month = addMonths(monthKey(now), -1);
  const plan = PLANS.find((p) => p.id === t.planId);
  const office = OFFICES.find((o) => o.id === t.officeId);
  const supervisor = SUPERVISORS.find((s) => s.id === t.supervisorId);
  const existing = reports.find((r) => r.traineeId === t.id && r.month === month);

  const [draft, setDraft] = useState<MonthlyReport>(() => existing ?? {
    id: `r-${t.id}-${month}`, traineeId: t.id, month, taskIds: [], sessions: [], gaps: [], study: [], summary: "", status: "draft",
  });
  const [step, setStep] = useState(0);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  if (!plan || !office) {
    return <EmptyState title="لا يوجد تقرير شهري بعد" body="يبدأ التقرير الشهري بعد التعاقد مع مكتب وتسجيلك لدى المشرف في ناجز." action={<Link href="/trainee/opportunities" className="btn btn-secondary">تصفّح الفرص</Link>} />;
  }

  const locked = existing && (existing.status === "submitted" || existing.status === "approved") && !editing;
  if (locked) return <Sent report={existing} supervisor={supervisor?.name ?? "المشرف"} />;

  const save = (r: MonthlyReport) => { setDraft(r); upsertReport(r); };
  const unclarified = draft.sessions.filter((s) => s.check === "unavailable" && !s.clarification?.trim());

  const next = () => {
    setError("");
    if (step === 0 && draft.taskIds.length === 0) return setError("حدّد مهمة واحدة على الأقل أنجزتها هذا الشهر.");
    if (step === 1 && unclarified.length) return setError("أضف توضيحًا قصيرًا لكل جلسة بياناتها غير متاحة.");
    save({ ...draft, status: draft.status === "returned" ? "returned" : "draft" });
    setStep(step + 1);
    window.scrollTo({ top: 0 });
  };
  const submit = () => {
    const gaps = planGaps(plan, office).map((g) => g.caseType!).filter(Boolean);
    save({ ...draft, gaps, status: "submitted", submittedAt: now.toISOString() });
    setEditing(false);
    window.scrollTo({ top: 0 });
  };

  const daysLeft = Math.max(0, REPORT_DUE_DAY - now.getUTCDate());

  return (
    <div className="pb-24">
      <PageHeader title={`تقرير ${monthLabel(month)}`}
        purpose={`ما أنجزته في ${monthName(month)} وفق خطتك. يعتمده المشرف ${supervisor?.name ?? ""}، ويُرسل قبل ${REPORT_DUE_DAY} ${monthName(addMonths(month, 1))}${daysLeft ? ` (تبقّى ${daysLeft} ${daysLeft <= 2 ? (daysLeft === 1 ? "يوم" : "يومان") : "أيام"})` : ""}.`} />

      {draft.status === "returned" && draft.reviewNote && (
        <div className="card mb-5 border-warn/30 bg-warn-wash p-4">
          <p className="font-bold">أعاد المشرف التقرير بملاحظة</p>
          <p className="mt-1">«{draft.reviewNote}»</p>
          <p className="mt-1 text-[14px] text-ink-2">عدّل ما يلزم ثم أعد الإرسال. لا يُحذف شيء من سجلك.</p>
        </div>
      )}

      <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="خطوات التقرير">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <button type="button" disabled={i > step} onClick={() => setStep(i)} className="w-full text-start disabled:cursor-default">
              <span className={`block h-1.5 rounded-[2px] ${i < step ? "bg-primary" : i === step ? "bg-brick" : "bg-line"}`} />
              <span className={`mt-2 block text-[14px] font-semibold ${i === step ? "text-ink" : "text-ink-3"}`}><span className="num">{i + 1}</span>. {label}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_288px]">
      <div className="min-w-0">
      {step === 0 && <TasksStep draft={draft} setDraft={setDraft} tasks={tasks.filter((k) => k.traineeId === t.id && k.month === month)} plan={plan} />}
      {step === 1 && <SessionsStep draft={draft} setDraft={setDraft} t={t} month={month} plan={plan} year={trainingYear(t, now)} placements={placements.filter((p) => p.traineeId === t.id)} />}
      {step === 2 && <StudyStep draft={draft} setDraft={setDraft} plan={plan} office={office} tasks={tasks} t={t} placements={placements} reports={reports} year={trainingYear(t, now)} />}

      {error && <p role="alert" className="mt-4 rounded-ui bg-risk-wash p-3 font-semibold text-risk">{error}</p>}
      </div>
      <ReportSide draft={draft} month={month} now={now} supervisor={supervisor?.name ?? "المشرف"} tasks={tasks.filter((k) => k.traineeId === t.id && k.month === month)} reports={reports.filter((r) => r.traineeId === t.id)} start={t.startDate ?? month} />
      </div>

      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-surface/95 backdrop-blur lg:bottom-0">
        <div className="gutter flex items-center justify-between gap-3 py-3 lg:ps-[calc(14rem+2rem)]">
          {step > 0 ? <button type="button" className="btn btn-secondary" onClick={() => setStep(step - 1)}><ArrowRight size={18} aria-hidden="true" /> السابق</button> : <span className="text-[13px] text-ink-3">تُحفظ المسودة عند كل خطوة.</span>}
          {step < 2
            ? <button type="button" className="btn btn-primary" onClick={next}>التالي <ArrowLeft size={18} aria-hidden="true" /></button>
            : <button type="button" className="btn btn-primary" onClick={submit}>أرسل التقرير إلى المشرف</button>}
        </div>
      </div>
    </div>
  );

  function Sent({ report, supervisor }: { report: MonthlyReport; supervisor: string }) {
    const approved = report.status === "approved";
    return (
      <div>
        <PageHeader title={`تقرير ${monthLabel(report.month)}`} purpose="ما أرسلته هذا الشهر وحالته." />
        <div className="card relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-brick">
          <div className="p-5">
            <Chip tone={approved ? "ok" : "info"}>{REPORT_STATUS_LABEL[report.status]}</Chip>
            <p className="mt-3 text-[20px] font-bold">{approved ? "اعتُمد التقرير ووُضع حجر جديد في خطتك" : `أُرسل التقرير إلى ${supervisor}`}</p>
            <p className="mt-1 text-ink-2">{approved ? "الجلسات المؤكدة والمهام المعتمدة احتُسبت في بنود الخطة." : "سيعتمده أو يعيده بملاحظة. تصلك النتيجة في الرئيسية، ثم تطّلع الهيئة على التحقق من الجلسات."}</p>
            <div className="mt-4 max-w-sm"><BrickBar done={report.taskIds.length + report.sessions.length} total={report.taskIds.length + report.sessions.length} label="المهام والجلسات المرسلة" /></div>
            <dl className="mt-5 grid gap-3 text-[14px] sm:grid-cols-3">
              <div><dt className="text-ink-3">المهام</dt><dd className="num font-semibold">{report.taskIds.length}</dd></div>
              <div><dt className="text-ink-3">الجلسات</dt><dd className="font-semibold"><span className="num">{report.sessions.length}</span> · المؤكدة <span className="num">{report.sessions.filter((s) => s.check === "confirmed").length}</span></dd></div>
              <div><dt className="text-ink-3">ساعات الدراسة</dt><dd className="num font-semibold">{report.study.reduce((a, s) => a + s.hours, 0)}</dd></div>
            </dl>
            <ul className="mt-5 divide-y divide-line rounded-ui border border-line">
              {report.sessions.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-[14px]">
                  <span><span className="num font-semibold" dir="ltr">{s.najizRef}</span> · {s.court} · {SESSION_ROLE_LABEL[s.role]}</span>
                  {s.check && <Chip tone={CHECK_TONE[s.check]}>{SESSION_CHECK_LABEL[s.check]}</Chip>}
                </li>
              ))}
            </ul>
            <div className="mt-5"><ReportFiles reportId={report.id} canUpload={report.status !== "approved"} /></div>
            {report.status === "submitted" && (
              <button type="button" className="btn btn-quiet mt-4" onClick={() => { setDraft(report); setEditing(true); setStep(0); }}>عدّل قبل الاعتماد</button>
            )}
          </div>
        </div>
        <Link href="/trainee" className="btn btn-secondary mt-5">العودة إلى الرئيسية</Link>
      </div>
    );
  }
}

type StepProps = { draft: MonthlyReport; setDraft: (r: MonthlyReport) => void };

function TasksStep({ draft, setDraft, tasks, plan }: StepProps & { tasks: ReturnType<typeof useStore.getState>["tasks"]; plan: (typeof PLANS)[number] }) {
  const toggle = (id: string) => setDraft({ ...draft, taskIds: draft.taskIds.includes(id) ? draft.taskIds.filter((x) => x !== id) : [...draft.taskIds, id] });
  const handed = tasks.filter((k) => k.status === "done" || k.status === "approved").map((k) => k.id);
  const allHanded = handed.length > 0 && handed.every((id) => draft.taskIds.includes(id));
  return (
    <section aria-labelledby="s1">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="s1" className="text-[18px] font-bold">ما المهام التي أنجزتها؟</h2>
          <p className="text-[14px] text-ink-2">مهام هذا الشهر من خطتك. المسلَّمة تُحتسب في بندها بعد اعتماد المشرف.</p>
        </div>
        {handed.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" disabled={allHanded}
            onClick={() => setDraft({ ...draft, taskIds: Array.from(new Set([...draft.taskIds, ...handed])) })}>
            <CheckCheck size={16} aria-hidden="true" /> {allHanded ? "حُدّدت كل المسلَّمة" : `حدّد المسلَّمة (${handed.length})`}
          </button>
        )}
      </div>
      {tasks.length === 0 ? (
        <div className="mt-4"><EmptyState title="لا مهام مسندة لهذا الشهر" body="إن أنجزت عملًا من الخطة، اطلب من المشرف إسناده لك ليُحتسب." /></div>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {tasks.map((k) => {
            const on = draft.taskIds.includes(k.id);
            const item = plan.items.find((i) => i.id === k.planItemId);
            const cat = item ? CATEGORY[item.category] : CATEGORY.sessions;
            const open = k.status === "assigned" || k.status === "in_progress";
            return (
              <li key={k.id}>
                <label className={`card flex h-full cursor-pointer flex-col gap-3 p-4 transition-colors ${on ? "border-primary bg-primary-wash/60 shadow-[inset_0_0_0_1px_var(--color-primary)]" : "hover:border-ink-3/40"}`}>
                  <span className="flex items-start gap-3">
                    <IconBadge icon={cat.icon} tone={cat.tone} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{k.title}</span>
                      <span className="text-[13px] text-ink-2">{item?.title}</span>
                    </span>
                    <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--color-primary)]" checked={on} onChange={() => toggle(k.id)} aria-label={`أنجزت: ${k.title}`} />
                  </span>
                  {k.submission?.note && (
                    <span className="rounded-ui bg-bg px-3 py-2 text-[13px] text-ink-2">
                      {k.submission.note}
                      {k.submission.file && <span className="mt-1 flex items-center gap-1 text-ink-3"><Paperclip size={13} aria-hidden="true" /><span dir="ltr">{k.submission.file}</span></span>}
                    </span>
                  )}
                  <span className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-2 text-[12.5px] text-ink-3">
                    <span>الموعد <span className="num">{dateLabel(k.due)}</span></span>
                    <Chip tone={k.status === "approved" ? "ok" : k.status === "done" ? "info" : "warn"}>{TASK_STATUS_LABEL[k.status]}</Chip>
                  </span>
                  {open && on && <span className="text-[12.5px] text-warn">لم تسلّمها بعد في «خططي ومهامي». سلّمها ليراها المشرف مع التقرير.</span>}
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const STATE_TILE: Record<string, { cls: string; word: string }> = {
  approved: { cls: "bg-primary text-white", word: "معتمد" },
  submitted: { cls: "bg-info-wash text-info border border-info/30", word: "مرسل" },
  returned: { cls: "bg-warn-wash text-warn border border-warn/30", word: "أُعيد" },
  draft: { cls: "bg-bg text-ink-2 border border-dashed border-line", word: "مسودة" },
  missing: { cls: "bg-risk-wash text-risk border border-risk/30", word: "لم يُرسل" },
};

function ReportSide({ draft, month, now, supervisor, tasks, reports, start }: {
  draft: MonthlyReport; month: string; now: Date; supervisor: string; tasks: { id: string }[]; reports: MonthlyReport[]; start: string;
}) {
  const day = now.getUTCDate();
  const by = { confirmed: 0, review: 0, unavailable: 0 } as Record<string, number>;
  draft.sessions.forEach((s) => { if (s.check) by[s.check] = (by[s.check] ?? 0) + 1; });
  const hours = draft.study.reduce((a, s) => a + s.hours, 0);
  const firstMonth = start.slice(0, 7);
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5)).filter((m) => m >= firstMonth);
  const total = draft.sessions.length || 1;
  return (
    <aside className="lg:sticky lg:top-4 lg:self-start" aria-label="ملخص التقرير">
      <div className="card overflow-hidden">
        <div className="border-b border-line bg-sand px-4 py-3">
          <p className="text-[12px] text-ink-3">يُرسل قبل</p>
          <p className="font-bold"><span className="num">{REPORT_DUE_DAY}</span> {monthName(addMonths(month, 1))}</p>
          <div className="mt-2 flex gap-[3px]" aria-hidden="true">
            {Array.from({ length: REPORT_DUE_DAY }, (_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-[2px] ${i < day ? (REPORT_DUE_DAY - day <= 2 ? "bg-warn" : "bg-brick") : "bg-line"}`} />
            ))}
          </div>
          <p className="mt-1 text-[12px] text-ink-2">مضى <span className="num">{Math.min(day, REPORT_DUE_DAY)}</span> من <span className="num">{REPORT_DUE_DAY}</span> أيام</p>
        </div>
        <dl className="divide-y divide-line-soft text-[14px]">
          <div className="flex items-center justify-between px-4 py-2.5"><dt className="text-ink-2">المهام المحددة</dt><dd className="num font-bold">{draft.taskIds.length}<span className="font-normal text-ink-3"> / {tasks.length}</span></dd></div>
          <div className="px-4 py-2.5">
            <div className="flex items-center justify-between"><dt className="text-ink-2">الجلسات</dt><dd className="num font-bold">{draft.sessions.length}</dd></div>
            {draft.sessions.length > 0 && (
              <>
                <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                  <span className="bg-ok" style={{ width: `${(by.confirmed / total) * 100}%` }} />
                  <span className="bg-warn" style={{ width: `${(by.review / total) * 100}%` }} />
                  <span className="bg-ink-3/50" style={{ width: `${(by.unavailable / total) * 100}%` }} />
                </div>
                <p className="mt-1.5 text-[12px] text-ink-3">مؤكَّد <span className="num">{by.confirmed}</span> · مراجعة <span className="num">{by.review}</span> · غير متاحة <span className="num">{by.unavailable}</span></p>
              </>
            )}
          </div>
          <div className="flex items-center justify-between px-4 py-2.5"><dt className="text-ink-2">ساعات الدراسة</dt><dd className="num font-bold">{hours}</dd></div>
          <div className="px-4 py-2.5"><dt className="text-ink-2">يذهب إلى</dt><dd className="font-semibold">{supervisor} <span className="font-normal text-ink-3">ثم تطّلع الهيئة على التحقق</span></dd></div>
        </dl>
      </div>
      {months.length > 1 && (
        <div className="card mt-3 p-4">
          <p className="mb-2 text-[13px] font-bold">تقاريرك السابقة</p>
          <ol className="grid grid-cols-3 gap-1.5">
            {months.map((m) => {
              const r = m === month ? draft : reports.find((x) => x.month === m);
              const key = r ? r.status : m === month ? "draft" : "missing";
              const st = STATE_TILE[key];
              return (
                <li key={m} title={`${monthLabel(m)}: ${st.word}`} className={`rounded-[6px] px-2 py-1.5 text-center ${st.cls} ${m === month ? "ring-2 ring-brick ring-offset-1" : ""}`}>
                  <span className="block text-[12px] font-semibold">{monthName(m)}</span>
                  <span className="block text-[10.5px] opacity-80">{st.word}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 text-[12px] text-ink-3">المحاط بإطار هو هذا التقرير.</p>
        </div>
      )}
      <SourceTag source="najiz" />
    </aside>
  );
}

function SessionsStep({ draft, setDraft, t, month, plan, year, placements }: StepProps & { t: Trainee; month: string; plan: (typeof PLANS)[number]; year: 1 | 2; placements: Placement[] }) {
  const traineeId = t.id;
  const spec = t.specialization ? ` (${AREA_LABEL[t.specialization]})` : "";
  const sessionItems = plan.items.filter((i) => (i.category === "sessions" || i.category === "pleading") && (!i.year || i.year === year))
    .map((i) => ({ ...i, title: i.specialization ? `${i.title}${spec}` : i.title }));
  const placementFor = (date: string, planItemId: string) => placements.find((p) => p.status !== "proposed" && p.planItemId === planItemId && date >= p.from && date <= p.to);
  const found = najiz.sessionsFor(traineeId, month);
  const added = new Set(draft.sessions.map((s) => s.najizRef));
  const [form, setForm] = useState({ najizRef: "", date: `${month}-`, court: "", role: "listener" as SessionRole, planItemId: "i1" });
  const [paste, setPaste] = useState("");
  const [ai, setAi] = useState<AssistResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const add = (c: Omit<SessionClaim, "id" | "check" | "checkNote">) => {
    const r = checkSession(c, traineeId, najiz.records());
    const pl = placementFor(c.date, c.planItemId);
    setDraft({ ...draft, sessions: [...draft.sessions, { ...c, id: uid(), check: r.check, checkNote: r.note, placementId: pl?.id }] });
  };
  const patch = (id: string, p: Partial<SessionClaim>) => setDraft({ ...draft, sessions: draft.sessions.map((s) => {
    if (s.id !== id) return s;
    const next = { ...s, ...p };
    return { ...next, placementId: placementFor(next.date, next.planItemId)?.id };
  }) });
  const remove = (id: string) => setDraft({ ...draft, sessions: draft.sessions.filter((s) => s.id !== id) });
  const defaultItem = (court: string) => year === 2 && t.specialization ? "i11"
    : court.includes("التجارية") ? "i4" : court.includes("العمالية") ? "i5" : court.includes("الأحوال") ? "i6" : court.includes("الجزائية") ? "i9" : court.includes("الإدارية") ? "i10" : "i1";

  const extract = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/assist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "extract", text: paste, month }) });
      setAi(res.ok ? await res.json() : null);
    } finally { setBusy(false); }
  };

  return (
    <section aria-labelledby="s2">
      <h2 id="s2" className="flex flex-wrap items-center gap-x-3 text-[18px] font-bold">الجلسات التي حضرتها <Explain term="حضور مؤكَّد">نطابق رقم الجلسة وتاريخها مع سجلات ناجز. «حضور مؤكَّد» يعني سجلًا مطابقًا. «تحتاج مراجعة» يعني اختلافًا تراجعه الهيئة. «بيانات التحقق غير متاحة» لا يعني رفضًا: أضف توضيحًا قصيرًا.</Explain></h2>

      {found.some((r) => !added.has(r.ref)) && (
        <div className="card mt-4 p-4">
          <p className="font-semibold">جلسات مسجّلة باسمك في ناجز خلال {monthName(month)}</p>
          <ul className="mt-2 divide-y divide-line">
            {found.filter((r) => !added.has(r.ref)).map((r) => (
              <li key={r.ref} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><span className="num font-semibold" dir="ltr">{r.ref}</span><span className="block text-[13px] text-ink-2">{r.court} · {dateLabel(r.date)}</span></span>
                <button type="button" className="btn btn-secondary" onClick={() => add({ najizRef: r.ref, date: r.date, court: r.court, role: r.attendees.find((a) => a.traineeId === traineeId)?.capacity ?? "assisting", planItemId: defaultItem(r.court) })}>
                  <Plus size={18} aria-hidden="true" /> أضف
                </button>
              </li>
            ))}
          </ul>
          <SourceTag source="najiz" />
        </div>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {draft.sessions.map((s) => (
          <li key={s.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p><span className="num font-bold" dir="ltr">{s.najizRef}</span> · {SESSION_ROLE_LABEL[s.role]}</p>
                <p className="text-[13px] text-ink-2">{s.court || "—"} · {dateLabel(s.date)}</p>
              </div>
              <div className="flex items-center gap-2">
                {s.check && <Chip tone={CHECK_TONE[s.check]}>{s.check === "confirmed" && <Check size={14} aria-hidden="true" />}{SESSION_CHECK_LABEL[s.check]}</Chip>}
                <button type="button" aria-label={`احذف الجلسة ${s.najizRef}`} className="btn btn-quiet px-2 text-ink-3" onClick={() => remove(s.id)}><Trash2 size={18} aria-hidden="true" /></button>
              </div>
            </div>
            <p className="mt-2 text-[14px] text-ink-2">{s.checkNote}</p>
            {s.placementId && <p className="mt-1"><Chip tone="info">ضمن التدريب التكميلي لدى {(() => { const p = placements.find((x) => x.id === s.placementId); return p ? hostName(p, OFFICES) : ""; })()}</Chip></p>}
            <label className="mt-3 block text-[14px]">
              <span className="font-semibold">يُحتسب في بند</span>
              <select className="field mt-1" value={s.planItemId} onChange={(e) => patch(s.id, { planItemId: e.target.value })}>
                {sessionItems.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
              </select>
            </label>
            {s.check !== "confirmed" && (
              <label className="mt-3 block text-[14px]">
                <span className="font-semibold">توضيح {s.check === "unavailable" ? "(مطلوب)" : "(اختياري)"}</span>
                <textarea className="field mt-1 min-h-20 py-2" placeholder="مثال: حضرت مستمعًا مع المشرف، ويمكنه التأكيد." value={s.clarification ?? ""} onChange={(e) => patch(s.id, { clarification: e.target.value })} />
              </label>
            )}
          </li>
        ))}
      </ul>

      <details className="card mt-4 p-4">
        <summary className="cursor-pointer font-semibold text-primary">أضف جلسة غير ظاهرة أعلاه</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-[14px]"><span className="font-semibold">رقم الجلسة في ناجز</span>
            <input className="field num mt-1" dir="ltr" placeholder="JD-4471-21002" value={form.najizRef} onChange={(e) => setForm({ ...form, najizRef: e.target.value.toUpperCase() })} /></label>
          <label className="text-[14px]"><span className="font-semibold">التاريخ</span>
            <input type="date" className="field num mt-1" dir="ltr" min={`${month}-01`} max={`${month}-31`} value={form.date.length === 10 ? form.date : ""} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label className="text-[14px]"><span className="font-semibold">المحكمة</span>
            <input className="field mt-1" placeholder="المحكمة العامة بجدة" value={form.court} onChange={(e) => setForm({ ...form, court: e.target.value })} /></label>
          <label className="text-[14px]"><span className="font-semibold">صفتك في الجلسة</span>
            <select className="field mt-1" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as SessionRole })}>
              {(Object.keys(SESSION_ROLE_LABEL) as SessionRole[]).map((r) => <option key={r} value={r}>{SESSION_ROLE_LABEL[r]}</option>)}
            </select></label>
          <label className="text-[14px] sm:col-span-2"><span className="font-semibold">يُحتسب في بند</span>
            <select className="field mt-1" value={form.planItemId} onChange={(e) => setForm({ ...form, planItemId: e.target.value })}>
              {sessionItems.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
            </select></label>
        </div>
        <button type="button" className="btn btn-secondary mt-3" disabled={!form.najizRef.trim() || form.date.length !== 10}
          onClick={() => { add({ ...form, najizRef: form.najizRef.trim() }); setForm({ ...form, najizRef: "", court: "" }); }}>
          <Plus size={18} aria-hidden="true" /> تحقّق وأضف
        </button>
      </details>

      <details className="card mt-3 p-4">
        <summary className="cursor-pointer font-semibold text-primary">لديك ملخص مكتوب؟ الصقه لنستخرج الجلسات</summary>
        <textarea className="field mt-3 min-h-28 py-2" placeholder="الصق ملاحظاتك عن جلسات الشهر كما كتبتها." value={paste} onChange={(e) => setPaste(e.target.value)} />
        <button type="button" className="btn btn-secondary mt-2" disabled={!paste.trim() || busy} onClick={extract}>{busy ? "جارٍ الاستخراج…" : "استخرج الجلسات"}</button>
        {ai && (
          <div className="mt-3 rounded-ui border border-info/30 bg-info-wash p-3">
            <p className="text-[13px] font-semibold text-info">اقتراح آلي — يحتاج تأكيدك{ai.mode === "rules" ? " (استخراج بالقواعد)" : ""}</p>
            {ai.sessions.length === 0 ? <p className="mt-1">لم نجد أرقام جلسات في النص.</p> : (
              <ul className="mt-2 divide-y divide-info/20">
                {ai.sessions.filter((s) => !added.has(s.najizRef)).map((s) => (
                  <li key={s.najizRef} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span><span className="num font-semibold" dir="ltr">{s.najizRef}</span> · {s.court || "المحكمة غير مذكورة"} · {dateLabel(s.date)} · {SESSION_ROLE_LABEL[s.role]}</span>
                    <button type="button" className="btn btn-secondary" onClick={() => add({ ...s, planItemId: defaultItem(s.court) })}>أكّد وأضف</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </details>
    </section>
  );
}

function StudyStep({ draft, setDraft, plan, office, tasks, t, placements, reports, year }: StepProps & {
  plan: (typeof PLANS)[number]; office: (typeof OFFICES)[number]; tasks: ReturnType<typeof useStore.getState>["tasks"];
  t: Trainee; placements: Placement[]; reports: MonthlyReport[]; year: 1 | 2;
}) {
  const recs = useMemo(() => recommendModules(planGaps(plan, office), MODULES), [plan, office]);
  const studyItem = plan.items.find((i) => i.category === "study")!;
  const hoursFor = (moduleId: string) => draft.study.find((s) => s.moduleId === moduleId)?.hours ?? 0;
  const setHours = (moduleId: string, hours: number) => {
    const rest = draft.study.filter((s) => s.moduleId !== moduleId);
    setDraft({ ...draft, study: hours > 0 ? [...rest, { moduleId, planItemId: studyItem.id, hours, note: "" }] : rest });
  };
  const confirmed = draft.sessions.filter((s) => s.check === "confirmed").length;
  const inPlacement = draft.sessions.filter((s) => s.placementId).length;
  // Show this month's draft in the coverage counts.
  const withDraft = [...reports.filter((r) => r.id !== draft.id), draft];

  return (
    <section aria-labelledby="s3">
      {year === 1 ? (
        <>
          <h2 id="s3" className="flex flex-wrap items-center gap-x-3 text-[18px] font-bold">التأسيس الشامل <Explain term="التدريب التكميلي">في السنة الأولى تحضر كل أنواع القضايا في الخطة عمليًا. ما لا يتعامل معه مكتبك تسند لك الهيئة حضوره لدى مكتب آخر في مدينتك لفترة محددة، وتُحتسب جلساته في البند نفسه.</Explain></h2>
          
          <div className="mt-4"><CoverageList t={t} plan={plan} office={office} placements={placements} tasks={tasks} reports={withDraft} /></div>
        </>
      ) : (
        <>
          <h2 id="s3" className="text-[18px] font-bold">السنة الثانية: {t.specialization ? AREA_LABEL[t.specialization] : "التخصص"}</h2>
          
        </>
      )}

      {recs.length > 0 && (
        <details className="card mt-6 p-4">
          <summary className="cursor-pointer font-semibold text-primary">مواد داعمة للأنواع التي تحضرها خارج مكتبك (اختياري)</summary>
          <p className="mt-2 text-[14px] text-ink-2">تدعم الحضور العملي ولا تغني عنه. ساعاتها تُحتسب في: {studyItem.title}.</p>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {recs.flatMap(({ modules }) => modules).map((m) => (
              <li key={m.id} className={`rounded-ui border p-3 ${hoursFor(m.id) ? "border-primary" : "border-line"}`}>
                <p className="font-semibold">{m.title}</p>
                <p className="text-[13px] text-ink-2">{SOURCE_LABEL[m.provider]} · <span className="num">{m.hours}</span> ساعة · {AREA_LABEL[m.caseType]}</p>
                <label className="mt-2 flex items-center gap-2 text-[14px]">
                  <span className="font-semibold">ساعات هذا الشهر</span>
                  <input type="number" inputMode="numeric" min={0} max={m.hours} className="field num w-24" dir="ltr" value={hoursFor(m.id) || ""}
                    onChange={(e) => setHours(m.id, Math.max(0, Math.min(m.hours, Number(e.target.value) || 0)))} />
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}

      <label className="mt-6 block">
        <span className="font-semibold">ملخص الشهر <span className="font-normal text-ink-3">(اختياري، سطران)</span></span>
        <textarea className="field mt-1 min-h-24 py-2" placeholder="أبرز ما تعلمته، أو ما تحتاج دعمًا فيه." value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
      </label>

      <div className="mt-6"><ReportFiles reportId={draft.id} canUpload /></div>

      <div className="card mt-6 p-4">
        <p className="font-bold">قبل الإرسال</p>
        <ul className="mt-2 grid gap-1 text-[15px]">
          <li><span className="num">{draft.taskIds.length}</span> مهام منجزة: {draft.taskIds.map((id) => tasks.find((k) => k.id === id)?.title).filter(Boolean).join("، ") || "—"}</li>
          <li><span className="num">{draft.sessions.length}</span> جلسات، منها <span className="num">{confirmed}</span> {SESSION_CHECK_LABEL.confirmed}{inPlacement > 0 && <> و<span className="num">{inPlacement}</span> ضمن التدريب التكميلي</>}</li>
          <li><span className="num">{draft.study.reduce((a, s) => a + s.hours, 0)}</span> ساعة دراسة تُحتسب في: {studyItem.title}</li>
        </ul>
      </div>
    </section>
  );
}

/** Supporting documents for the month: hearing minutes, court letters, a supervisor's signed sheet. */
function ReportFiles({ reportId, canUpload }: { reportId: string; canUpload: boolean }) {
  const account = useAccount();
  if (!account) return null;
  return <Attachments refId={`report:${reportId}`} account={account} canUpload={canUpload} title="مستندات داعمة" hint="محضر جلسة، خطاب محكمة، أو كشف حضور موقّع. PDF أو صورة حتى 15 MB" emptyText="لا مستندات داعمة." />;
}
