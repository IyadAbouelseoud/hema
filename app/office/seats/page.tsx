"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, TASK_STATUS_LABEL, dateLabel, isoDay } from "@/lib/domain/rules";
import { Chip, EmptyState, Explain, PageHeader, Section } from "@/components/ui";

const uid = () => Math.random().toString(36).slice(2, 9);

export default function SeatsAndPlans() {
  const account = useAccount()!;
  const { trainees, tasks, seats, matchRounds, addTask, setSeatRanks, log } = useStore();
  const supervisor = SUPERVISORS.find((s) => s.id === account.refId)!;
  const office = OFFICES.find((o) => o.id === supervisor.officeId)!;
  const mine = trainees.filter((t) => t.supervisorId === supervisor.id);
  const mySeats = seats.filter((s) => s.officeId === office.id);
  const round = matchRounds[0];
  const today = isoDay(appNow());

  const [form, setForm] = useState({ traineeId: mine[0]?.id ?? "", planItemId: "", title: "", due: "" });
  const [assigned, setAssigned] = useState("");
  const plan = PLANS.find((p) => p.id === mine.find((t) => t.id === form.traineeId)?.planId) ?? PLANS[0];
  const open = tasks.filter((k) => mine.some((t) => t.id === k.traineeId) && k.status === "assigned").sort((a, b) => a.due.localeCompare(b.due));

  const assign = () => {
    const id = `k-${uid()}`;
    addTask({ id, traineeId: form.traineeId, planItemId: form.planItemId, title: form.title.trim(), due: form.due, status: "assigned", month: form.due.slice(0, 7) });
    void log({ actor: account.name, role: "office", action: "إسناد مهمة من الخطة", refId: id, payload: form });
    setAssigned(mine.find((t) => t.id === form.traineeId)!.name);
    setForm({ ...form, title: "", due: "", planItemId: "" });
  };
  const valid = form.traineeId && form.planItemId && form.title.trim().length > 3 && form.due >= today;

  return (
    <div>
      <PageHeader title="المقاعد والخطط" purpose="أسند المهام من بنود الخطة المعتمدة، وراجع مقاعدك المنشورة ورتّب المتقدمين لدورة المطابقة." />

      <Section title="إسناد مهمة من الخطة" hint="المهمة خارج الخطة لا تُحتسب للمتدرب. اختر البند أولًا.">
        <div className="card p-4">
          {assigned && <p role="status" className="mb-3 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> أُسندت المهمة إلى {assigned}، وتظهر في صفحته الرئيسية.</p>}
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-[14px]"><span className="font-semibold">المتدرب</span>
              <select className="field mt-1" value={form.traineeId} onChange={(e) => setForm({ ...form, traineeId: e.target.value })}>
                {mine.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select></label>
            <label className="text-[14px]"><span className="font-semibold">بند الخطة</span>
              <select className="field mt-1" value={form.planItemId} onChange={(e) => setForm({ ...form, planItemId: e.target.value })}>
                <option value="">اختر البند</option>
                {plan.items.filter((i) => !i.caseType || office.practiceAreas.includes(i.caseType)).map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
              </select></label>
            <label className="text-[14px] md:col-span-2"><span className="font-semibold">المهمة</span>
              <input className="field mt-1" placeholder="مثال: إعداد مذكرة رد في دعوى تجارية" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="text-[14px]"><span className="font-semibold">الموعد</span>
              <input type="date" className="field num mt-1" dir="ltr" min={today} value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></label>
            <div className="flex items-end"><button type="button" className="btn btn-primary w-full md:w-auto" disabled={!valid} onClick={assign}>أسند المهمة</button></div>
          </div>
          <p className="mt-3 text-[13px] text-ink-3">أنواع القضايا التي لا يتعامل معها مكتبك لا تظهر هنا: تسند الهيئة حضورها لدى مكتب آخر، وتصلك جلساتها في تقرير المتدرب.</p>
        </div>
        <ul className="card mt-3 divide-y divide-line">
          {open.length === 0 && <li className="p-4 text-ink-2">لا مهام مفتوحة.</li>}
          {open.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <span><span className="block font-semibold">{k.title}</span><span className="text-[13px] text-ink-3">{trainees.find((t) => t.id === k.traineeId)?.name} · يُحتسب في: {PLANS[0].items.find((i) => i.id === k.planItemId)?.title} · {dateLabel(k.due)}</span></span>
              <Chip tone="info">{TASK_STATUS_LABEL[k.status]}</Chip>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="مقاعدك في دورة المطابقة" hint={round ? `${round.title} · يُغلق الترتيب ${dateLabel(round.closesAt)}` : undefined}
        action={<Explain term="ترتيب المتقدمين">رتّب من تقدّم لمقعدك بحسب تفضيلك. لا ترى ترتيبهم لمقعدك، ولا يرون ترتيبك لهم. تجري الهيئة المطابقة بعد الإغلاق.</Explain>}>
        {mySeats.length === 0 ? <EmptyState title="لا مقاعد منشورة" body="انشر مقعدًا بشروطه قبل الدورة القادمة لتظهر للخريجين." /> : (
          <ul className="grid gap-3">
            {mySeats.map((s) => {
              const applicants = round ? Object.entries(round.traineeRanks).filter(([, list]) => list.includes(s.id)).map(([id]) => id) : [];
              const ranked = (round?.seatRanks[s.id] ?? []).filter((id) => applicants.includes(id));
              const unranked = applicants.filter((id) => !ranked.includes(id));
              const order = [...ranked, ...unranked];
              const save = (next: string[]) => { setSeatRanks(round.id, s.id, next); };
              const move = (i: number, d: -1 | 1) => { const n = [...order]; [n[i], n[i + d]] = [n[i + d], n[i]]; save(n); };
              const locked = round?.status === "matched";
              return (
                <li key={s.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold">مقعد {s.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")} · {s.city}</p>
                      <p className="text-[14px] text-ink-2"><span className="num">{s.stipend.toLocaleString("en")}</span> ر.س شهريًا · <span className="num">{s.hoursPerWeek}</span> ساعة أسبوعيًا · <span className="num">{s.openings}</span> مقعد</p>
                    </div>
                    <Chip tone="neutral"><Lock size={13} aria-hidden="true" /> الشروط منشورة منذ {dateLabel(s.publishedAt)}</Chip>
                  </div>
                  <p className="mt-4 font-semibold">المتقدمون (<span className="num">{order.length}</span>)</p>
                  {order.length === 0 ? <p className="text-ink-2">لم يضف أحد هذا المقعد إلى ترتيبه بعد.</p> : (
                    <ol className="mt-2 flex flex-col gap-2">
                      {order.map((id, i) => {
                        const t = trainees.find((x) => x.id === id)!;
                        return (
                          <li key={id} className="flex items-center gap-3 rounded-ui border border-line p-2 ps-3">
                            <span className="num grid size-8 shrink-0 place-items-center rounded-[3px] bg-ink text-white font-bold">{i + 1}</span>
                            <span className="min-w-0 flex-1"><span className="block font-semibold">{t.name}</span><span className="text-[13px] text-ink-2">{t.city} · التدريب النظري <span className="num">{t.theoretical.progressPct}%</span>{t.gpa && <> · <span className="num" dir="ltr">{t.gpa}</span></>}</span></span>
                            {!locked && <>
                              <button type="button" className="btn btn-quiet px-2" disabled={i === 0} aria-label={`ارفع ${t.name}`} onClick={() => move(i, -1)}><ArrowUp size={18} aria-hidden="true" /></button>
                              <button type="button" className="btn btn-quiet px-2" disabled={i === order.length - 1} aria-label={`أنزل ${t.name}`} onClick={() => move(i, 1)}><ArrowDown size={18} aria-hidden="true" /></button>
                            </>}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  {unranked.length > 0 && !locked && <button type="button" className="btn btn-quiet mt-2" onClick={() => save(order)}>اعتمد هذا الترتيب</button>}
                  {locked && <p className="mt-2 text-[14px] text-ink-2">أُعلنت نتائج المطابقة. الشروط المعلنة هي شروط العقد.</p>}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section title="الخطة المعتمدة: سنتان" hint="السنة الأولى تأسيس شامل في كل أنواع القضايا، والسنة الثانية تخصص يختاره المتدرب.">
        {([[undefined, "في السنتين"], [1, "السنة الأولى: التأسيس الشامل"], [2, "السنة الثانية: التخصص"]] as const).map(([y, label]) => (
          <div key={label} className="mb-4">
            <p className="eyebrow mb-2">{label}</p>
            <ul className="card divide-y divide-line">
              {PLANS[0].items.filter((i) => i.year === y).map((i) => {
                const covered = !i.caseType || office.practiceAreas.includes(i.caseType);
                return (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                    <span className="font-semibold">{i.title} <span className="text-[13px] font-normal text-ink-3">· <span className="num">{i.requiredCount}</span> {i.unit}</span></span>
                    {i.specialization ? <Chip tone="primary">بحسب تخصص المتدرب</Chip>
                      : <Chip tone={covered ? "ok" : "brick"}>{covered ? "يغطيه المكتب" : "تدريب تكميلي لدى مكتب مضيف"}</Chip>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <p className="mt-1 text-[13px] text-ink-3">{PLANS[0].basis}</p>
        <p className="mt-2 text-[13px] text-ink-3">اعتمدتها {PLANS[0].approvedBy} في {PLANS[0].approvedAt && dateLabel(PLANS[0].approvedAt)}.</p>
      </Section>
    </div>
  );
}
