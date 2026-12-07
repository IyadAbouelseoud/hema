"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Check, CornerDownLeft, FileUp, Gavel, Play, Undo2 } from "lucide-react";
import { PlanTrack } from "@/components/progress";
import { Attachments, useAttachmentCount } from "@/components/attachments";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { PLANS, SUPERVISORS } from "@/lib/data/seed";
import { najiz } from "@/lib/integrations";
import {
  AREA_LABEL, SESSION_CHECK_LABEL, SESSION_ROLE_LABEL, YEAR_LABEL, dateLabel, dayName, deadline, isoDay, monthLabel,
  planProgress, taskDeadline, trainingYear,
} from "@/lib/domain/rules";
import type { Plan, Task, Trainee } from "@/lib/domain/types";
import { CHECK_TONE, Chip, EmptyState, IconBadge, PageHeader, Section } from "@/components/ui";
import { DeadlineChip, TimeBar, WeekStrip, dueText } from "@/components/deadlines";
import { CATEGORY } from "@/components/plan-icons";

type Tab = "tasks" | "sessions" | "plan";
const TABS: { k: Tab; label: string }[] = [{ k: "tasks", label: "المهام" }, { k: "sessions", label: "الجلسات" }, { k: "plan", label: "بنود الخطة" }];

export default function PlanPage() {
  const account = useAccount()!;
  const { trainees, tasks, reports } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const plan = PLANS.find((p) => p.id === t.planId);
  const q = useSearchParams();
  const [tab, setTab] = useState<Tab>((q.get("tab") as Tab) ?? "tasks");
  const now = appNow();

  if (!plan) return <EmptyState title="لا خطة بعد" body="تظهر خطتك بعد التعاقد مع مكتب واعتماد الهيئة للخطة." action={<Link href="/trainee/opportunities" className="btn btn-secondary">تصفّح الفرص</Link>} />;
  const mine = tasks.filter((k) => k.traineeId === t.id);
  const open = mine.filter((k) => k.status === "assigned" || k.status === "in_progress");

  return (
    <div>
      <PageHeader title="خطتي" purpose={`${plan.title} · اعتمدتها ${plan.approvedBy}`}
        meta={<><Chip tone="primary">{YEAR_LABEL[trainingYear(t, now)]}</Chip><Chip><span className="num">{open.length}</span> مهام مفتوحة</Chip></>} />
      <div className="tabs mb-5" role="tablist">
        {TABS.map((x) => <button key={x.k} type="button" role="tab" aria-selected={tab === x.k} onClick={() => setTab(x.k)}>{x.label}</button>)}
      </div>
      {tab === "tasks" && <Tasks t={t} plan={plan} tasks={mine} focus={q.get("task")} />}
      {tab === "sessions" && <Sessions t={t} />}
      {tab === "plan" && <Items t={t} plan={plan} tasks={mine} reports={reports.filter((r) => r.traineeId === t.id)} />}
    </div>
  );
}

function Tasks({ t, plan, tasks, focus }: { t: Trainee; plan: Plan; tasks: Task[]; focus: string | null }) {
  const now = appNow();
  const [view, setView] = useState<"all" | "week" | "late">("all");
  const byDeadline = (a: Task, b: Task) => taskDeadline(a).getTime() - taskDeadline(b).getTime();
  const weekEnd = now.getTime() + 7 * 864e5;
  const filter = (k: Task) => view === "all" || (view === "late" ? deadline(k, now).state === "overdue" : taskDeadline(k).getTime() <= weekEnd);
  const cols: { title: string; tone: string; list: Task[] }[] = [
    { title: "للعمل", tone: "bg-brick", list: tasks.filter((k) => (k.status === "assigned" || k.status === "in_progress") && filter(k)).sort(byDeadline) },
    { title: "بانتظار اعتماد المشرف", tone: "bg-info", list: tasks.filter((k) => k.status === "done" && filter(k)).sort(byDeadline) },
    { title: "معتمدة", tone: "bg-ok", list: tasks.filter((k) => k.status === "approved" && view === "all").sort((a, b) => b.due.localeCompare(a.due)).slice(0, 6) },
  ];
  const late = tasks.filter((k) => deadline(k, now).state === "overdue").length;

  return (
    <div>
      <div className="card mb-5 p-4"><WeekStrip tasks={tasks} hearings={najiz.upcoming(t.id, isoDay(now))} now={now} /></div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="group" aria-label="عرض">
          <button type="button" aria-pressed={view === "all"} onClick={() => setView("all")}>الكل</button>
          <button type="button" aria-pressed={view === "week"} onClick={() => setView("week")}>هذا الأسبوع</button>
          <button type="button" aria-pressed={view === "late"} onClick={() => setView("late")}>متأخرة {late > 0 && <span className="num rounded-full bg-risk px-1.5 text-[11px] text-white">{late}</span>}</button>
        </div>
        <p className="text-[12.5px] text-ink-3">المهمة تُحتسب في بندها عند التسليم، وتُعتمد مع اعتماد المشرف.</p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-3">
        {cols.map((c) => (
          <section key={c.title} className="rounded-card bg-line-soft/60 p-2">
            <h2 className="flex items-center gap-2 px-2 pb-2 pt-1 text-[13.5px] font-bold"><span className={`size-2 rounded-full ${c.tone}`} aria-hidden="true" />{c.title}<span className="num text-ink-3">{c.list.length}</span></h2>
            <ul className="flex flex-col gap-2">
              {c.list.length === 0 && <li className="rounded-ui border border-dashed border-line bg-surface/60 p-4 text-center text-[13px] text-ink-3">لا شيء هنا</li>}
              {c.list.map((k) => <TaskCard key={k.id} k={k} t={t} plan={plan} highlight={focus === k.id} />)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function TaskCard({ k, t, plan, highlight }: { k: Task; t: Trainee; plan: Plan; highlight: boolean }) {
  const { updateTask, log } = useStore();
  const now = appNow();
  const item = plan.items.find((i) => i.id === k.planItemId);
  const cat = item ? CATEGORY[item.category] : CATEGORY.sessions;
  const [handing, setHanding] = useState(false);
  const [note, setNote] = useState("");
  const [file, setFile] = useState("");
  const account = useAccount();
  const hasFiles = useAttachmentCount(`task:${k.id}`) > 0;
  const sup = SUPERVISORS.find((s) => s.id === t.supervisorId)?.name ?? "المشرف";

  const start = () => { updateTask(k.id, { status: "in_progress", startedAt: now.toISOString() }); void log({ actor: t.name, role: "trainee", action: "بدء العمل على مهمة", refId: k.id, payload: {} }); };
  const hand = () => {
    updateTask(k.id, { status: "done", submittedAt: now.toISOString(), submission: { note: note.trim(), file: file || undefined }, feedback: undefined });
    void log({ actor: t.name, role: "trainee", action: "تسليم مهمة", refId: k.id, payload: { note, file } });
    setHanding(false);
  };
  const late = k.submittedAt && new Date(k.submittedAt) > taskDeadline(k);

  return (
    <li id={k.id} className={`card p-3 ${highlight ? "ring-2 ring-brick" : ""}`}>
      <div className="flex items-start gap-3">
        <IconBadge icon={cat.icon} tone={cat.tone} size={32} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{k.priority === "high" && <span className="me-1.5 inline-block size-2 rounded-full bg-brick align-middle" title="أولوية عالية" />}{k.title}</p>
          <p className="mt-0.5 text-[12px] text-ink-3">{item?.title}</p>
        </div>
      </div>
      {k.brief && <p className="mt-2 rounded-ui bg-bg px-2.5 py-1.5 text-[12.5px] text-ink-2">{k.brief}</p>}
      {k.feedback && <p className="mt-2 flex gap-1.5 rounded-ui bg-warn-wash px-2.5 py-1.5 text-[12.5px] text-warn"><CornerDownLeft size={14} className="mt-0.5 shrink-0" aria-hidden="true" />أعادها {sup}: «{k.feedback}»</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="num text-[12px] text-ink-3">{dueText(k)}</span>
        <DeadlineChip task={k} now={now} />
      </div>
      {(k.status === "assigned" || k.status === "in_progress") && <div className="mt-2"><TimeBar task={k} now={now} /></div>}
      {k.najizRef && <p className="mt-2 flex items-center gap-1.5 text-[12px] text-primary"><Gavel size={13} aria-hidden="true" /> جلسة في ناجز <span className="num" dir="ltr">{k.najizRef}</span></p>}
      {k.submission && k.status !== "assigned" && k.status !== "in_progress" && (
        <p className="mt-2 border-t border-line-soft pt-2 text-[12.5px] text-ink-2">{k.submission.note}
          {late && <span className="mt-1 block text-warn">سُلّمت بعد الموعد</span>}</p>
      )}
      {account && k.status !== "assigned" && !handing && hasFiles && <div className="mt-2"><Attachments refId={`task:${k.id}`} account={account} canUpload={k.status !== "approved"} title="ملفات التسليم" /></div>}

      {k.status === "assigned" && <button type="button" className="btn btn-soft btn-sm mt-3 w-full" onClick={start}><Play size={14} aria-hidden="true" /> ابدأ العمل</button>}
      {k.status === "in_progress" && !handing && <button type="button" className="btn btn-primary btn-sm mt-3 w-full" onClick={() => setHanding(true)}><FileUp size={14} aria-hidden="true" /> سلّم المهمة</button>}
      {handing && (
        <div className="mt-3 space-y-2 border-t border-line-soft pt-3">
          <label className="block text-[12.5px] font-semibold">ما الذي سلّمته؟
            <textarea className="field mt-1 min-h-16 py-2 text-[13.5px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: المسودة الأولى، وفيها نقطتان تحتاجان رأيك." /></label>
          {account && <Attachments refId={`task:${k.id}`} account={account} canUpload title="ملفات التسليم" hint="المسودة أو المذكرة أو صورة المستند، حتى 15 MB" onAttached={(a) => setFile(a.name)} />}
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary btn-sm flex-1" disabled={note.trim().length < 3} onClick={hand}><Check size={14} aria-hidden="true" /> أرسل إلى {sup.split(" ")[0]}</button>
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setHanding(false)}>إلغاء</button>
          </div>
        </div>
      )}
      {k.status === "done" && (
        <button type="button" className="btn btn-quiet btn-sm mt-2" onClick={() => updateTask(k.id, { status: "in_progress", submittedAt: undefined })}><Undo2 size={14} aria-hidden="true" /> اسحب التسليم</button>
      )}
    </li>
  );
}

function Sessions({ t }: { t: Trainee }) {
  const now = appNow();
  const { reports } = useStore();
  const upcoming = najiz.upcoming(t.id, isoDay(now));
  const past = reports.filter((r) => r.traineeId === t.id).sort((a, b) => b.month.localeCompare(a.month)).flatMap((r) => r.sessions.map((s) => ({ s, month: r.month }))).slice(0, 12);
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Section title="القادمة" count={upcoming.length} hint="جلسات المكتب المسجّل حضورك فيها. بعد انعقادها تظهر في تقريرك الشهري بحالة «حضور مؤكَّد». المصدر: ناجز." className="mt-0">
        {upcoming.length === 0 ? <EmptyState title="لا جلسات قادمة" body="تظهر هنا حين يسجّل المكتب حضورك في جلسة على ناجز." /> : (
          <ol className="relative space-y-3 border-s-2 border-line ps-5">
            {upcoming.map((h) => {
              const ms = new Date(`${h.date}T${h.time}:00+03:00`).getTime() - now.getTime();
              const days = Math.max(0, Math.floor(ms / 864e5));
              return (
                <li key={h.ref} className="relative">
                  <span className="absolute -start-[27px] top-4 size-3 rounded-full border-2 border-surface bg-primary" aria-hidden="true" />
                  <div className="card flex flex-wrap items-center gap-3 p-3">
                    <span className="grid w-14 shrink-0 place-items-center rounded-[8px] bg-deep py-1.5 text-white">
                      <span className="text-[10.5px] text-white/70">{dayName(h.date)}</span>
                      <span className="num text-[20px] font-bold leading-none">{Number(h.date.slice(8))}</span>
                      <span className="num text-[11px] text-white/70">{h.time}</span>
                    </span>
                    <span className="min-w-0 flex-1 text-[13px]">
                      <span className="block font-bold text-[14.5px]">{h.court}</span>
                      <span className="block text-ink-2">{h.circuit} · {AREA_LABEL[h.caseType]}</span>
                      <span className="num block text-[11.5px] text-ink-3" dir="ltr">{h.ref}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <Chip tone={h.role === "pleading" ? "brick" : "primary"}>{SESSION_ROLE_LABEL[h.role]}</Chip>
                      <span className="text-[12px] text-ink-3">{days === 0 ? "اليوم" : days === 1 ? "غدًا" : <>بعد <span className="num">{days}</span> أيام</>}</span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Section>
      <Section title="المسجّلة في تقاريرك" count={past.length} className="mt-0">
        <ul className="card divide-y divide-line-soft">
          {past.length === 0 && <li className="p-4 text-ink-3">لا جلسات بعد.</li>}
          {past.map(({ s, month }) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13.5px]">
              <span className="min-w-0"><span className="block truncate font-semibold">{s.court}</span><span className="text-[12px] text-ink-3">{monthLabel(month)} · {SESSION_ROLE_LABEL[s.role]} · <span className="num" dir="ltr">{s.najizRef}</span></span></span>
              {s.check && <Chip tone={CHECK_TONE[s.check]}>{SESSION_CHECK_LABEL[s.check]}</Chip>}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function Items({ t, plan, tasks, reports }: { t: Trainee; plan: Plan; tasks: Task[]; reports: ReturnType<typeof useStore.getState>["reports"] }) {
  const now = appNow();
  const year = trainingYear(t, now);
  const prog = planProgress(plan, tasks, reports);
  const groups: [string, (1 | 2 | undefined)][] = [["في السنتين", undefined], [YEAR_LABEL[1], 1], [YEAR_LABEL[2], 2]];
  return (
    <div className="space-y-6">
      {groups.map(([label, y]) => (
        <section key={label}>
          <h2 className="mb-2 flex items-center gap-2 text-[15px] font-bold">{label}{y === year && <Chip tone="brick">أنت هنا</Chip>}</h2>
          <ul className="grid gap-2 md:grid-cols-2">
            {prog.filter((p) => p.item.year === y).map(({ item, done, pct, countedViaStudy }) => {
              const cat = CATEGORY[item.category];
              const fromTasks = tasks.filter((k) => k.planItemId === item.id && k.status !== "assigned").length;
              return (
                <li key={item.id} className="card flex items-start gap-3 p-3.5">
                  <IconBadge icon={cat.icon} tone={cat.tone} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-2"><span className="truncate font-semibold">{item.title}{item.specialization && t.specialization ? ` (${AREA_LABEL[t.specialization]})` : ""}</span><span className="num shrink-0 text-[13px] text-ink-2" dir="ltr">{done}/{item.requiredCount} {item.unit}</span></p>
                    <div className="mt-1.5"><PlanTrack item={item} tasks={tasks} reports={reports} tone={pct >= 100 ? "ok" : "primary"} /></div>
                    <p className="mt-1 text-[11.5px] text-ink-3">{cat.label}{fromTasks ? ` · ${fromTasks} مهام` : ""}{countedViaStudy ? " · ساعات دراسة" : ""}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="text-[12.5px] text-ink-3">{plan.basis} · اعتُمدت {plan.approvedAt && dateLabel(plan.approvedAt)}</p>
    </div>
  );
}
