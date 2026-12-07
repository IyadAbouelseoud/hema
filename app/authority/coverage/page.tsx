"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Building2, Check, ChevronDown, Clock, Mail, ShieldAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { HOST_CASES, OFFICE_CLIENTS, OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import {
  AREA_LABEL, CLINIC_ID, CLINIC_NAME, OUTCOME_LABEL, PLACEMENT_MAX_MONTHS, SPECIALIZATION_PICK_MONTH, YEAR_LABEL, YEAR_ONE_MONTHS,
  agreementReady, conflictCheck, dateLabel, hostCandidates, hostName, isoDay, monthLabel, trainingMonth, trainingYear, yearOneEnd, yearOneMonthsLeft,
} from "@/lib/domain/rules";
import type { Office, Placement, PlanItem, Trainee } from "@/lib/domain/types";
import { CoverageList, coverageRows } from "@/components/coverage";
import { agreementNo } from "@/components/agreement";
import { Avatar, Chip, EmptyState, Explain, PageHeader, Section, Stat } from "@/components/ui";

const uid = () => Math.random().toString(36).slice(2, 8);
/** First day of the month on or after `iso`. */
const monthStart = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); return isoDay(d.getUTCDate() === 1 ? d : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))); };
const periodEnd = (from: string, months: number) => { const d = new Date(`${from}T12:00:00Z`); return isoDay(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 0))); };

interface Need { item: PlanItem; missing: number; short: boolean; placement?: Placement }

export default function CoveragePage() {
  const account = useAccount()!;
  const s = useStore();
  const now = appNow();
  const [flash, setFlash] = useState("");
  const training = s.trainees.filter((t) => t.stage === "training" && t.planId && t.officeId);
  const yearOne = training.filter((t) => trainingYear(t, now) === 1);
  const yearTwo = training.filter((t) => trainingYear(t, now) === 2);
  const rows = yearOne.map((t) => {
    const office = OFFICES.find((o) => o.id === t.officeId)!;
    const plan = PLANS.find((p) => p.id === t.planId)!;
    const cov = coverageRows(t, plan, office, s.placements, s.tasks, s.reports);
    const needs: Need[] = cov.filter((c) => c.state === "none" || c.state === "short").map((c) => ({ item: c.item, missing: c.missing, short: c.state === "short", placement: c.placement }));
    return { t, office, plan, needs };
  });
  const waiting = rows.filter((r) => r.needs.length);
  const needCount = waiting.reduce((a, r) => a + r.needs.length, 0);
  const proposed = s.placements.filter((p) => p.status === "proposed");
  const placementsActive = s.placements.filter((p) => p.status === "scheduled" || p.status === "active").length;
  const noSpec = training.filter((t) => !t.specialization && trainingMonth(t, now) >= SPECIALIZATION_PICK_MONTH);

  const propose = (t: Trainee, item: PlanItem, hostId: string, from: string, to: string) => {
    const id = `pl-${uid()}`;
    const clinic = hostId === CLINIC_ID;
    const hostSupervisor = clinic ? "محامٍ متطوع لدى الهيئة" : SUPERVISORS.find((x) => x.officeId === hostId)?.name;
    // The clinic belongs to the authority: no host consent or conflict check with a competing firm is needed.
    const agreement = { home: false, host: clinic, trainee: false, conflictCleared: clinic };
    s.addPlacement({ id, traineeId: t.id, hostOfficeId: hostId, hostSupervisor, caseType: item.caseType!, planItemId: item.id, from, to, status: "proposed", assignedBy: account.name, agreement });
    void s.log({ actor: account.name, role: "authority", action: "اقتراح اتفاقية تدريب تكميلي", refId: id, payload: { trainee: t.id, host: hostId, item: item.id, from, to } });
    setFlash(`أُرسلت اتفاقية ${t.name} في ${item.title} لدى ${clinic ? CLINIC_NAME : OFFICES.find((o) => o.id === hostId)?.name} للتوقيع. تعتمدها بعد اكتمال التوقيعات وسجل التعارض.`);
  };
  const inviteHost = (o: Office, item: PlanItem) => {
    const id = `th-${uid()}`;
    const at = now.toISOString();
    s.addThread({ id, kind: "general", subject: `دعوة للتسجيل مكتبًا مضيفًا في ${item.title}`, officeId: o.id, parties: ["office"], createdAt: at, createdBy: account.name, refIds: [item.caseType!], status: "open" },
      { id: `m-${uid()}`, threadId: id, from: account.name, role: "authority", at, kind: "request",
        body: `يحتاج متدربو السنة الأولى في ${o.city} إلى مكتب مضيف في ${item.title}. يمكن لمكتبكم التسجيل مكتبًا مضيفًا وتحديد عدد الأماكن. يبقى المتدرب موظفًا لدى مكتبه، ويقتصر دوركم على الإشراف على جلسات هذا النوع.` });
    void s.log({ actor: account.name, role: "authority", action: "دعوة مكتب للاستضافة", refId: o.id, payload: { caseType: item.caseType } });
    setFlash(`أُرسلت دعوة الاستضافة إلى ${o.name}. يصلك ردّه في المراسلات.`);
  };

  return (
    <div>
      <PageHeader title="التأسيس الشامل" purpose="تغطية أنواع القضايا لمتدربي السنة الأولى" />

      <div className="kpis" style={{ "--n": 3 } as React.CSSProperties}>
        <Stat label={`متدربون في ${YEAR_LABEL[1].split(":")[0]}`} value={yearOne.length} source={`أول ${YEAR_ONE_MONTHS} شهرًا من التدريب · المصدر: ناجز (التسجيل)`} />
        <Stat label="أنواع قضايا تحتاج مكتبًا مضيفًا" value={needCount} tone={needCount ? "risk" : undefined} source={`لدى ${waiting.length} ${waiting.length === 1 ? "متدرب" : "متدربين"} · المصدر: مِراس`} />
        <Stat label="تدريب تكميلي معتمد" value={placementsActive} source={`${proposed.length} اتفاقية قيد التوقيع · المصدر: مِراس`} />
      </div>

      {flash && <p role="status" className="mt-5 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}

      <Section title="يحتاجون مكتبًا مضيفًا" count={waiting.length} hint="لكل متدرب: ما ينقصه، والوقت المتبقي من سنته الأولى، والمكاتب التي تناسبه في مدينته."
        action={<Explain term="التدريب التكميلي">فترة لا تتجاوز {PLACEMENT_MAX_MONTHS} شهرين لكل نوع قضية يحضر فيها المتدرب جلسات لدى مكتب مضيف دون أن ينتقل من مكتبه. يبقى عقد العمل مع مكتبه الأصلي وتستمر مكافأته، ويشرف عليه مشرف المكتب المضيف في تلك القضايا ويعتمد جلساتها. يمكن أن تتزامن فترتان لأنواع مختلفة، فالمتدرب يحضر أيام الجلسات فقط.</Explain>}>
        {waiting.length === 0 ? <EmptyState title="لكل متدرب في السنة الأولى مسار تغطية" body="كل نوع من القضايا في الخطة يغطيه المكتب أو اتفاقية تدريب تكميلي." /> : (
          <ul className="flex flex-col gap-4">
            {waiting.map(({ t, office, needs }) => <TraineePlanner key={t.id} t={t} office={office} needs={needs} placements={s.placements} onPropose={propose} onInvite={inviteHost} />)}
          </ul>
        )}
      </Section>

      {proposed.length > 0 && (
        <Section title="اتفاقيات قيد التوقيع" count={proposed.length} hint="تعتمد الاتفاقية بعد التوقيعات الثلاثة وسجل التعارض. لا يبدأ التدريب قبل اعتمادك.">
          <ul className="card divide-y divide-line-soft">
            {proposed.map((p) => {
              const t = s.trainees.find((x) => x.id === p.traineeId)!;
              const a = p.agreement!;
              const marks: [string, boolean][] = [["المكتب الأصلي", a.home], ["المتدرب", a.trainee], ["المضيف", a.host], ["سجل التعارض", a.conflictCleared]];
              const ready = agreementReady(p);
              return (
                <li key={p.id}>
                  <Link href={`/authority/coverage/${p.id}`} className="grid gap-3 px-4 py-3.5 hover:bg-bg md:grid-cols-[1fr_auto_auto] md:items-center">
                    <span className="min-w-0">
                      <span className="block font-bold">{t.name} · {AREA_LABEL[p.caseType]}</span>
                      <span className="block text-[12.5px] text-ink-3">لدى {hostName(p, OFFICES)} · <span className="num">{dateLabel(p.from)}</span> إلى <span className="num">{dateLabel(p.to)}</span> · <span className="num" dir="ltr">{agreementNo(p)}</span></span>
                    </span>
                    <ol className="flex flex-wrap gap-1.5" aria-label="التوقيعات">
                      {marks.map(([l, ok]) => <li key={l} className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[12px] font-semibold ${ok ? "bg-ok-wash text-ok" : "border border-dashed border-ink-3/40 text-ink-3"}`}>{ok && <Check size={12} aria-hidden="true" />}{l}</li>)}
                    </ol>
                    <span className={`btn btn-sm ${ready ? "btn-primary" : "btn-secondary"}`}>{ready ? "راجع واعتمد" : "افتح الاتفاقية"} <ArrowLeft size={14} aria-hidden="true" /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="متدربو السنة الأولى" count={rows.length}>
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map(({ t, office, plan }) => (
            <div key={t.id} className="card p-4">
              <div className="mb-1 flex flex-wrap items-start justify-between gap-2 border-b border-line-soft pb-3">
                <p className="flex items-center gap-2.5"><Avatar name={t.name} size={34} /><span><span className="block font-bold">{t.name}</span><span className="text-[12.5px] text-ink-3">{office.name} · {office.city}</span></span></p>
                <Chip tone="primary">الشهر <span className="num">{trainingMonth(t, now)}</span> من <span className="num">{YEAR_ONE_MONTHS}</span></Chip>
              </div>
              <CoverageList compact t={t} plan={plan} office={office} placements={s.placements} tasks={s.tasks} reports={s.reports} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="السنة الثانية: التخصص" hint={`يختار المتدرب تخصصه من الشهر ${SPECIALIZATION_PICK_MONTH}.`}>
        <ul className="card divide-y divide-line">
          {[...yearTwo, ...noSpec.filter((t) => !yearTwo.includes(t))].map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <span><span className="block font-semibold">{t.name}</span><span className="text-[13px] text-ink-3">{OFFICES.find((o) => o.id === t.officeId)?.name} · الشهر <span className="num">{trainingMonth(t, now)}</span></span></span>
              {t.specialization ? <Chip tone="ok">{AREA_LABEL[t.specialization]}</Chip> : <Chip tone="warn">لم يختر بعد</Chip>}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

/** One trainee: the time left in year one, what is missing, and a host picker for each missing case type. */
function TraineePlanner({ t, office, needs, placements, onPropose, onInvite }: {
  t: Trainee; office: Office; needs: Need[]; placements: Placement[];
  onPropose: (t: Trainee, item: PlanItem, hostId: string, from: string, to: string) => void; onInvite: (o: Office, item: PlanItem) => void;
}) {
  const now = appNow();
  const month = trainingMonth(t, now);
  const left = yearOneMonthsLeft(t, now);
  const end = yearOneEnd(t);
  const tight = needs.length > Math.max(1, left) * 2;
  const [open, setOpen] = useState<string | null>(needs[0]?.item.id ?? null);
  return (
    <li className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 border-b border-line bg-bg/60 p-4">
        <Avatar name={t.name} size={42} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">{t.name}</p>
          <p className="text-[12.5px] text-ink-3">{office.name} · {office.city} · يتعامل مع: {office.practiceAreas.filter((a) => a !== "general").map((a) => AREA_LABEL[a]).join("، ")}</p>
        </div>
        <div className="w-full sm:w-64">
          <p className="mb-1 flex justify-between text-[12px] text-ink-2"><span>الشهر <span className="num">{month}</span> من <span className="num">{YEAR_ONE_MONTHS}</span></span><span>تنتهي <span className="num">{dateLabel(end)}</span></span></p>
          <span className="flex gap-[2px]" role="img" aria-label={`الشهر ${month} من ${YEAR_ONE_MONTHS}`}>
            {Array.from({ length: YEAR_ONE_MONTHS }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-[1px] ${i < month - 1 ? "bg-primary" : i === month - 1 ? "bg-brick" : "bg-line"}`} />)}
          </span>
        </div>
      </div>
      {tight && <p className="flex items-center gap-2 border-b border-warn/20 bg-warn-wash px-4 py-2 text-[13px] text-warn"><ShieldAlert size={15} aria-hidden="true" /> {needs.length} أنواع ناقصة و{left === 0 ? "لم يبقَ" : `بقي ${left === 1 ? "شهر واحد" : left === 2 ? "شهران" : `${left} أشهر`}`} من السنة الأولى: اقترح فترات متزامنة لدى أكثر من مكتب.</p>}
      <ul className="divide-y divide-line-soft">
        {needs.map((n) => (
          <li key={n.item.id}>
            <button type="button" aria-expanded={open === n.item.id} onClick={() => setOpen(open === n.item.id ? null : n.item.id)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-start hover:bg-bg">
              <span className="font-semibold">{n.item.title}</span>
              <Chip tone={n.short ? "warn" : "risk"}>{n.short ? `انتهت الفترة · ينقص ${n.missing}` : "غير مغطّى"}</Chip>
              <span className="text-[12.5px] text-ink-3">{n.short && n.placement ? `كانت لدى ${hostName(n.placement, OFFICES)} حتى ${dateLabel(n.placement.to)}` : `المطلوب ${n.item.requiredCount} ${n.item.unit}`}</span>
              <ChevronDown size={16} className={`ms-auto text-ink-3 transition-transform ${open === n.item.id ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {open === n.item.id && <HostPicker t={t} office={office} need={n} placements={placements} onPropose={onPropose} onInvite={onInvite} />}
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Radio cards for every office in the trainee's city that practises the case type, then the clinic. */
function HostPicker({ t, office, need, placements, onPropose, onInvite }: {
  t: Trainee; office: Office; need: Need; placements: Placement[];
  onPropose: (t: Trainee, item: PlanItem, hostId: string, from: string, to: string) => void; onInvite: (o: Office, item: PlanItem) => void;
}) {
  const s = useStore();
  const now = appNow();
  const today = isoDay(now);
  const cands = hostCandidates(need.item.caseType!, t.city, OFFICES, office.id, placements, today);
  const firstOk = cands.find((c) => c.status !== "not_hosting");
  const [host, setHost] = useState(firstOk?.office.id ?? CLINIC_ID);
  const [months, setMonths] = useState(need.short ? 1 : PLACEMENT_MAX_MONTHS);
  const chosen = cands.find((c) => c.office.id === host);
  // In the last month of year one a short period can start tomorrow; otherwise periods start on the first of a month.
  const left = yearOneMonthsLeft(t, now);
  const tomorrow = isoDay(new Date(now.getTime() + 864e5));
  const earliest = left === 0 ? tomorrow : monthStart(tomorrow);
  const free = chosen?.freesAt && chosen.freesAt > earliest ? (left === 0 ? chosen.freesAt : monthStart(chosen.freesAt)) : earliest;
  const from = host === CLINIC_ID ? earliest : free;
  const to = from.endsWith("-01") ? periodEnd(from, months) : isoDay(new Date(new Date(`${periodEnd(from, months + 1).slice(0, 8)}${from.slice(8)}T12:00:00Z`).getTime() - 864e5));
  const end = yearOneEnd(t);
  const conflicts = chosen ? conflictCheck(HOST_CASES[chosen.office.id] ?? [], OFFICE_CLIENTS[office.id] ?? []) : [];
  const invited = (o: Office) => s.threads.some((x) => x.officeId === o.id && x.subject.startsWith("دعوة للتسجيل") && x.refIds?.includes(need.item.caseType!));

  return (
    <div className="border-t border-line-soft bg-bg/50 px-4 pb-4 pt-3">
      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold text-ink-2">المكاتب في {t.city} التي تتعامل مع {AREA_LABEL[need.item.caseType!]}</legend>
        <div className="grid gap-2 md:grid-cols-2">
          {cands.map((c) => {
            const sup = SUPERVISORS.find((x) => x.officeId === c.office.id);
            const disabled = c.status === "not_hosting";
            return (
              <label key={c.office.id} className={`relative flex gap-3 rounded-card border bg-surface p-3.5 transition-colors ${disabled ? "border-dashed border-line" : "cursor-pointer border-line hover:border-[#BFC6C1] has-[:checked]:border-primary has-[:checked]:shadow-[0_0_0_3px_rgb(10_92_69/0.12)]"}`}>
                <input type="radio" name={`host-${t.id}-${need.item.id}`} className="mt-1 size-4 shrink-0" disabled={disabled} checked={host === c.office.id} onChange={() => setHost(c.office.id)} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5 font-bold">{c.office.name}{c.office.badge && <Chip tone="ok">جهة تدريب معتمدة</Chip>}</span>
                  <span className="block text-[12.5px] text-ink-3">{sup ? `${sup.name} · ${sup.yearsPractice} سنوات في المهنة` : ""}{c.office.lastInspection ? ` · آخر زيارة: ${OUTCOME_LABEL[c.office.lastInspection.outcome]}` : ""}</span>
                  {c.status === "not_hosting" ? (
                    <span className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-2">
                      <span>لم يسجّل مكتبًا مضيفًا</span>
                      {invited(c.office) ? <Chip tone="info">أُرسلت الدعوة</Chip>
                        : <button type="button" className="btn btn-secondary btn-sm" onClick={(e) => { e.preventDefault(); onInvite(c.office, need.item); }}><Mail size={14} aria-hidden="true" /> ادعُه للاستضافة</button>}
                    </span>
                  ) : (
                    <span className="mt-2 flex items-center gap-2 text-[12.5px]">
                      <span className="flex gap-0.5" aria-hidden="true">{Array.from({ length: c.capacity }, (_, i) => <span key={i} className={`h-2.5 w-4 rounded-[2px] ${i < c.load ? "bg-ink-3/50" : "bg-primary"}`} />)}</span>
                      {c.status === "available" ? <span className="font-semibold text-primary"><span className="num">{c.capacity - c.load}</span> {c.capacity - c.load === 1 ? "مكان شاغر" : "أماكن شاغرة"} من <span className="num">{c.capacity}</span></span>
                        : <span className="flex items-center gap-1 font-semibold text-warn"><Clock size={13} aria-hidden="true" /> ممتلئ · يتوفر من <span className="num">{dateLabel(c.freesAt!)}</span></span>}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
          <label className="relative flex cursor-pointer gap-3 rounded-card border border-line bg-surface p-3.5 hover:border-[#BFC6C1] has-[:checked]:border-primary has-[:checked]:shadow-[0_0_0_3px_rgb(10_92_69/0.12)]">
            <input type="radio" name={`host-${t.id}-${need.item.id}`} className="mt-1 size-4 shrink-0" checked={host === CLINIC_ID} onChange={() => setHost(CLINIC_ID)} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 font-bold"><Building2 size={15} className="text-brick" aria-hidden="true" />{CLINIC_NAME}</span>
              <span className="block text-[12.5px] text-ink-3">بإشراف محامٍ متطوع · قضايا مساعدة قانونية في {t.city}</span>
              <span className="mt-2 block text-[12.5px] font-semibold text-ink-2">متاحة دائمًا · لا يلزم فحص تعارض</span>
            </span>
          </label>
        </div>
      </fieldset>

      <div className="mt-3 grid gap-3 rounded-card border border-line bg-surface p-3.5 md:grid-cols-[auto_1fr_auto] md:items-center">
        <div className="seg" role="group" aria-label="مدة الفترة">
          {[1, PLACEMENT_MAX_MONTHS].map((m) => <button key={m} type="button" aria-pressed={months === m} onClick={() => setMonths(m)}>{m === 1 ? "شهر" : "شهران"}</button>)}
        </div>
        <div className="text-[13px]">
          <p><span className="text-ink-3">الفترة: </span><span className="num font-semibold">{dateLabel(from)}</span> إلى <span className="num font-semibold">{dateLabel(to)}</span></p>
          {to > end ? <p className="text-warn">تتجاوز نهاية السنة الأولى ({dateLabel(end)}) · {monthLabel(to.slice(0, 7))}</p> : <p className="text-ink-3">داخل السنة الأولى · تنتهي {dateLabel(end)}</p>}
          {host !== CLINIC_ID && chosen && <p className={conflicts.some((c) => c.match === "potential") ? "text-warn" : "text-ink-3"}>فحص مبدئي: <span className="num">{conflicts.length}</span> قضية مفتوحة لدى المضيف · <span className="num">{conflicts.filter((c) => c.match === "potential").length}</span> احتمال تعارض مع عملاء {office.name}. يقرر المضيف فيها قبل التوقيع.</p>}
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onPropose(t, need.item, host, from, to)}>أرسل الاتفاقية للتوقيع</button>
      </div>
    </div>
  );
}
