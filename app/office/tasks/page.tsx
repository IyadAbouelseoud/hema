"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CornerDownLeft, Gavel, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { Attachments } from "@/components/attachments";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { najiz } from "@/lib/integrations";
import { AREA_LABEL, DUE_SOON_HOURS, TASK_STATUS_LABEL, YEAR_LABEL, dateLabel, deadline, isoDay, taskDeadline, trainingYear } from "@/lib/domain/rules";
import type { Task } from "@/lib/domain/types";
import { Avatar, Chip, EmptyState, IconBadge, PageHeader, Section } from "@/components/ui";
import { DeadlineChip, TimeBar, dueText } from "@/components/deadlines";
import { CATEGORY } from "@/components/plan-icons";

const uid = () => Math.random().toString(36).slice(2, 9);
type Tab = "review" | "open" | "plan";
const TIMES = ["08:00", "09:00", "10:00", "12:00", "14:00", "16:00", "17:00", "23:59"];

export default function OfficeTasks() {
  const account = useAccount()!;
  const { trainees, tasks, addTask, updateTask, log } = useStore();
  const supervisor = SUPERVISORS.find((s) => s.id === account.refId)!;
  const office = OFFICES.find((o) => o.id === supervisor.officeId)!;
  const mine = trainees.filter((t) => t.supervisorId === supervisor.id && t.stage === "training");
  const now = appNow();
  const today = isoDay(now);
  const myTasks = tasks.filter((k) => mine.some((t) => t.id === k.traineeId));
  const review = myTasks.filter((k) => k.status === "done").sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const open = myTasks.filter((k) => k.status === "assigned" || k.status === "in_progress").sort((a, b) => taskDeadline(a).getTime() - taskDeadline(b).getTime());
  const late = open.filter((k) => deadline(k, now).state === "overdue").length;
  const [tab, setTab] = useState<Tab>(review.length ? "review" : "open");
  const q = useSearchParams();
  const [creating, setCreating] = useState(q.get("new") === "1");
  const [flash, setFlash] = useState("");

  const blank = { traineeId: mine[0]?.id ?? "", planItemId: "", title: "", brief: "", due: "", dueTime: "12:00", priority: "normal" as Task["priority"], najizRef: "" };
  const [f, setF] = useState(blank);
  const trainee = mine.find((t) => t.id === f.traineeId);
  const plan = PLANS.find((p) => p.id === trainee?.planId) ?? PLANS[0];
  const year = trainee ? trainingYear(trainee, now) : 1;
  const items = plan.items.filter((i) => (!i.year || i.year === year) && (!i.caseType || office.practiceAreas.includes(i.caseType)));
  const hearings = trainee ? najiz.upcoming(trainee.id, today) : [];
  const dueAt = f.due ? new Date(`${f.due}T${f.dueTime}:00+03:00`) : null;
  const hoursGiven = dueAt ? Math.round((dueAt.getTime() - now.getTime()) / 36e5) : 0;
  const valid = f.traineeId && f.planItemId && f.title.trim().length > 3 && f.due && dueAt && dueAt > now;

  const linkHearing = (ref: string) => {
    const h = hearings.find((x) => x.ref === ref);
    if (!h) return setF({ ...f, najizRef: "" });
    setF({ ...f, najizRef: ref, due: h.date, dueTime: h.time, planItemId: h.planItemId, title: f.title || `${h.role === "pleading" ? "المرافعة في" : "حضور"} جلسة ${h.court}` });
  };
  const assign = () => {
    const id = `k-${uid()}`;
    addTask({ id, traineeId: f.traineeId, planItemId: f.planItemId, title: f.title.trim(), brief: f.brief.trim() || undefined, due: f.due, dueTime: f.dueTime,
      priority: f.priority, najizRef: f.najizRef || undefined, status: "assigned", month: f.due.slice(0, 7), assignedAt: now.toISOString() });
    void log({ actor: account.name, role: "office", action: "إسناد مهمة من الخطة", refId: id, payload: f });
    setFlash(`أُسندت إلى ${trainee?.name}. تظهر في صفحته مع العدّ التنازلي للموعد.`);
    setF({ ...blank, traineeId: f.traineeId });
    setCreating(false);
    setTab("open");
  };
  const settleFiles = (k: Task, status: "approved" | "returned", note?: string) => {
    const at = appNow().toISOString();
    for (const a of useStore.getState().attachments) if (a.refId === `task:${k.id}` && a.status === "submitted") useStore.getState().reviewAttachment(a.id, status, account.name, at, note);
  };
  const approve = (k: Task) => { updateTask(k.id, { status: "approved" }); settleFiles(k, "approved"); void log({ actor: account.name, role: "office", action: "اعتماد مهمة", refId: k.id, payload: {} }); };
  const sendBack = (k: Task, note: string) => { updateTask(k.id, { status: "in_progress", feedback: note }); settleFiles(k, "returned", note); void log({ actor: account.name, role: "office", action: "إعادة مهمة بملاحظة", refId: k.id, payload: { note } }); };

  return (
    <div>
      <PageHeader title="المهام والخطة" purpose="كل مهمة من بند في الخطة المعتمدة، بموعد ووقت محددين"
        action={!creating ? <button type="button" className="btn btn-primary" onClick={() => { setCreating(true); setFlash(""); }}><Plus size={16} aria-hidden="true" /> مهمة جديدة</button> : undefined} />

      {flash && <p role="status" className="mb-4 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}

      {creating && (
        <section className="card mb-6 overflow-hidden" aria-label="مهمة جديدة">
          <p className="border-b border-line bg-bg px-4 py-2.5 font-bold">مهمة جديدة</p>
          <div className="grid gap-4 p-4 lg:grid-cols-[1fr_280px]">
            <div className="grid gap-3 md:grid-cols-2">
              <fieldset className="md:col-span-2"><legend className="text-[13.5px] font-semibold">المتدرب</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {mine.map((t) => <button key={t.id} type="button" className="pick" aria-pressed={f.traineeId === t.id} onClick={() => setF({ ...blank, traineeId: t.id })}><Avatar name={t.name} size={20} />{t.name}</button>)}
                </div></fieldset>
              {hearings.length > 0 && (
                <label className="text-[13.5px] md:col-span-2"><span className="flex items-center gap-1.5 font-semibold"><Gavel size={14} className="text-primary" aria-hidden="true" /> اربطها بجلسة من ناجز <span className="font-normal text-ink-3">(اختياري)</span></span>
                  <select className="field mt-1" value={f.najizRef} onChange={(e) => linkHearing(e.target.value)}>
                    <option value="">بدون جلسة</option>
                    {hearings.map((h) => <option key={h.ref} value={h.ref}>{dateLabel(h.date)} {h.time} · {h.court} · {h.ref}</option>)}
                  </select></label>
              )}
              <label className="text-[13.5px] md:col-span-2"><span className="font-semibold">بند الخطة</span>
                <select className="field mt-1" value={f.planItemId} onChange={(e) => setF({ ...f, planItemId: e.target.value })}>
                  <option value="">اختر البند</option>
                  {items.map((i) => <option key={i.id} value={i.id}>{i.title}{i.specialization && trainee?.specialization ? ` (${AREA_LABEL[trainee.specialization]})` : ""}</option>)}
                </select></label>
              <label className="text-[13.5px] md:col-span-2"><span className="font-semibold">المهمة</span>
                <input className="field mt-1" placeholder="مثال: إعداد مذكرة رد في دعوى تجارية" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
              <label className="text-[13.5px] md:col-span-2"><span className="font-semibold">التوجيه <span className="font-normal text-ink-3">(اختياري)</span></span>
                <textarea className="field mt-1 min-h-16 py-2" placeholder="ما الذي تتوقعه بالضبط؟" value={f.brief} onChange={(e) => setF({ ...f, brief: e.target.value })} /></label>
              <label className="text-[13.5px]"><span className="font-semibold">آخر موعد</span>
                <input type="date" dir="ltr" className="field num mt-1" min={today} value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></label>
              <fieldset><legend className="text-[13.5px] font-semibold">الساعة</legend>
                <select className="field num mt-1" dir="ltr" value={f.dueTime} onChange={(e) => setF({ ...f, dueTime: e.target.value })}>
                  {[...new Set([...TIMES, f.dueTime])].sort().map((x) => <option key={x}>{x}</option>)}
                </select></fieldset>
              <fieldset className="md:col-span-2"><legend className="text-[13.5px] font-semibold">الأولوية</legend>
                <div className="seg mt-1">
                  <button type="button" aria-pressed={f.priority === "normal"} onClick={() => setF({ ...f, priority: "normal" })}>عادية</button>
                  <button type="button" aria-pressed={f.priority === "high"} onClick={() => setF({ ...f, priority: "high" })}><span className="size-2 rounded-full bg-brick" />عالية</button>
                </div></fieldset>
            </div>
            <aside className="card-sand flex flex-col p-4">
              <p className="text-[12.5px] font-semibold text-gold">ما سيراه المتدرب</p>
              <p className="mt-2 font-bold">{f.title.trim() || "عنوان المهمة"}</p>
              <p className="text-[12.5px] text-ink-3">{plan.items.find((i) => i.id === f.planItemId)?.title ?? "بند الخطة"}</p>
              <div className="mt-4 rounded-ui bg-surface p-3">
                <p className="text-[12px] text-ink-3">المدة المتاحة</p>
                <p className="num text-[24px] font-bold leading-tight">{dueAt && hoursGiven > 0 ? (hoursGiven >= 48 ? `${Math.floor(hoursGiven / 24)} أيام` : `${hoursGiven} ساعة`) : "—"}</p>
                <p className="num text-[12px] text-ink-3">{f.due ? `${dateLabel(f.due)} · ${f.dueTime}` : "اختر الموعد"}</p>
                {dueAt && hoursGiven > 0 && hoursGiven < DUE_SOON_HOURS && <p className="mt-1 text-[12px] font-semibold text-warn">أقل من يومين: تظهر للمتدرب «قريبة».</p>}
              </div>
              <div className="mt-auto flex gap-2 pt-4">
                <button type="button" className="btn btn-primary flex-1" disabled={!valid} onClick={assign}>أسند المهمة</button>
                <button type="button" className="btn btn-quiet" onClick={() => setCreating(false)}>إلغاء</button>
              </div>
            </aside>
          </div>
        </section>
      )}

      <div className="tabs mb-4" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "review"} onClick={() => setTab("review")}>بانتظار اعتمادك {review.length > 0 && <span className="num rounded-full bg-info px-1.5 text-[11px] text-white">{review.length}</span>}</button>
        <button type="button" role="tab" aria-selected={tab === "open"} onClick={() => setTab("open")}>المفتوحة <span className="num text-ink-3">{open.length}</span>{late > 0 && <span className="num rounded-full bg-risk px-1.5 text-[11px] text-white">{late} متأخرة</span>}</button>
        <button type="button" role="tab" aria-selected={tab === "plan"} onClick={() => setTab("plan")}>الخطة المعتمدة</button>
      </div>

      {tab === "review" && (review.length === 0 ? <EmptyState title="لا مهام بانتظارك" body="حين يسلّم متدرب مهمة تظهر هنا لتعتمدها أو تعيدها بملاحظة." /> : (
        <ul className="grid gap-3 lg:grid-cols-2">{review.map((k) => <ReviewTask key={k.id} k={k} approve={() => approve(k)} sendBack={(n) => sendBack(k, n)} />)}</ul>
      ))}

      {tab === "open" && (open.length === 0 ? <EmptyState title="لا مهام مفتوحة" body="أسند مهمة من الخطة لتظهر هنا." /> : (
        <div className="card overflow-x-auto">
          <table className="dtable">
            <thead><tr><th>المهمة</th><th>المتدرب</th><th className="hide-sm">الموعد</th><th>الوقت المتبقي</th><th className="hide-sm">الحالة</th></tr></thead>
            <tbody>
              {open.map((k) => {
                const t = trainees.find((x) => x.id === k.traineeId)!;
                return (
                  <tr key={k.id}>
                    <td className="min-w-56"><span className="font-semibold">{k.priority === "high" && <span className="me-1.5 inline-block size-2 rounded-full bg-brick align-middle" />}{k.title}</span><span className="mt-1.5 block max-w-56"><TimeBar task={k} now={now} /></span></td>
                    <td><span className="flex items-center gap-2 whitespace-nowrap"><Avatar name={t.name} size={24} />{t.name.split(" ")[0]}</span></td>
                    <td className="hide-sm num whitespace-nowrap text-[13px] text-ink-2">{dueText(k)}</td>
                    <td><DeadlineChip task={k} now={now} /></td>
                    <td className="hide-sm"><Chip tone={k.status === "in_progress" ? "info" : "neutral"}>{TASK_STATUS_LABEL[k.status]}</Chip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}

      {tab === "plan" && (
        <div>
          {([[undefined, "في السنتين"], [1, YEAR_LABEL[1]], [2, YEAR_LABEL[2]]] as const).map(([y, label]) => (
            <Section key={label} title={label} className="mt-0 mb-5">
              <ul className="grid gap-2 md:grid-cols-2">
                {PLANS[0].items.filter((i) => i.year === y).map((i) => {
                  const covered = !i.caseType || office.practiceAreas.includes(i.caseType);
                  const cat = CATEGORY[i.category];
                  return (
                    <li key={i.id} className="card flex items-center gap-3 p-3">
                      <IconBadge icon={cat.icon} tone={cat.tone} size={32} />
                      <span className="min-w-0 flex-1"><span className="block font-semibold">{i.title}</span><span className="num text-[12.5px] text-ink-3">{i.requiredCount} {i.unit}</span></span>
                      {i.specialization ? <Chip tone="primary">بحسب التخصص</Chip> : <Chip tone={covered ? "ok" : "brick"}>{covered ? "يغطيه المكتب" : "تكميلي"}</Chip>}
                    </li>
                  );
                })}
              </ul>
            </Section>
          ))}
          <p className="text-[12.5px] text-ink-3">{PLANS[0].basis} · اعتمدتها {PLANS[0].approvedBy} في {PLANS[0].approvedAt && dateLabel(PLANS[0].approvedAt)}.</p>
        </div>
      )}
    </div>
  );
}

function ReviewTask({ k, approve, sendBack }: { k: Task; approve: () => void; sendBack: (note: string) => void }) {
  const account = useAccount();
  const { trainees } = useStore();
  const t = trainees.find((x) => x.id === k.traineeId)!;
  const item = PLANS[0].items.find((i) => i.id === k.planItemId);
  const cat = item ? CATEGORY[item.category] : CATEGORY.drafting;
  const [back, setBack] = useState(false);
  const [note, setNote] = useState("");
  const late = k.submittedAt && new Date(k.submittedAt) > taskDeadline(k);
  return (
    <li className="card p-4">
      <div className="flex items-start gap-3">
        <IconBadge icon={cat.icon} tone={cat.tone} />
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-snug">{k.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-ink-3"><span className="flex items-center gap-1.5"><Avatar name={t.name} size={18} />{t.name}</span>· {item?.title}</p>
        </div>
        <Chip tone={late ? "warn" : "ok"}>{late ? "بعد الموعد" : "في الموعد"}</Chip>
      </div>
      {k.submission && (
        <div className="mt-3 rounded-ui bg-bg p-3 text-[13.5px]">
          <p>{k.submission.note}</p>
          <p className="num mt-1.5 text-[11.5px] text-ink-3">سُلّمت {k.submittedAt && dateLabel(k.submittedAt)} · الموعد {dueText(k)}</p>
        </div>
      )}
      {account && <div className="mt-3"><Attachments refId={`task:${k.id}`} account={account} canReview title="ملفات التسليم" emptyText="سُلّمت دون ملف مرفق." /></div>}
      {back ? (
        <div className="mt-3">
          <textarea className="field min-h-16 py-2 text-[13.5px]" placeholder="ما الذي يحتاج تعديلًا؟" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="mt-2 flex gap-2">
            <button type="button" className="btn btn-warn btn-sm" disabled={note.trim().length < 3} onClick={() => sendBack(note.trim())}><CornerDownLeft size={14} aria-hidden="true" /> أعدها بالملاحظة</button>
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setBack(false)}>إلغاء</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn btn-primary btn-sm flex-1" onClick={approve}><Check size={14} aria-hidden="true" /> اعتمد</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setBack(true)}><CornerDownLeft size={14} aria-hidden="true" /> أعدها بملاحظة</button>
        </div>
      )}
    </li>
  );
}
