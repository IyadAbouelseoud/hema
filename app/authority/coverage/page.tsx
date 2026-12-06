"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import {
  AREA_LABEL, CLINIC_ID, CLINIC_NAME, PLACEMENT_MAX_MONTHS, SPECIALIZATION_PICK_MONTH, YEAR_LABEL, YEAR_ONE_MONTHS,
  agreementReady, dateLabel, hostName, hostOffices, isoDay, trainingMonth, trainingYear, yearOneCoverage,
} from "@/lib/domain/rules";
import type { Placement, PlanItem, Trainee } from "@/lib/domain/types";
import { CoverageList } from "@/components/coverage";
import { Chip, EmptyState, Explain, PageHeader, Section, Stat } from "@/components/ui";

const uid = () => Math.random().toString(36).slice(2, 8);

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
    return { t, office, plan, cov: yearOneCoverage(t, plan, office, s.placements) };
  });
  const uncovered = rows.flatMap((r) => r.cov.filter((c) => c.by === "none" && !c.placement).map((c) => ({ ...r, item: c.item })));
  const proposed = s.placements.filter((p) => p.status === "proposed");
  const placementsActive = s.placements.filter((p) => p.status === "scheduled" || p.status === "active").length;
  const noSpec = training.filter((t) => !t.specialization && trainingMonth(t, now) >= SPECIALIZATION_PICK_MONTH);

  const propose = (t: Trainee, item: PlanItem, hostId: string) => {
    const from = isoDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)));
    const to = isoDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1 + PLACEMENT_MAX_MONTHS, 0)));
    const id = `pl-${uid()}`;
    const clinic = hostId === CLINIC_ID;
    const hostSupervisor = clinic ? "محامٍ متطوع لدى الهيئة" : SUPERVISORS.find((x) => x.officeId === hostId)?.name;
    // The clinic belongs to the authority: no host consent or conflict check with a competing firm is needed.
    const agreement = { home: false, host: clinic, trainee: false, conflictCleared: clinic };
    s.addPlacement({ id, traineeId: t.id, hostOfficeId: hostId, hostSupervisor, caseType: item.caseType!, planItemId: item.id, from, to, status: "proposed", assignedBy: account.name, agreement });
    void s.log({ actor: account.name, role: "authority", action: "اقتراح اتفاقية تدريب تكميلي", refId: id, payload: { trainee: t.id, host: hostId, item: item.id, at: isoDay(now) } });
    setFlash(`أُرسلت اتفاقية تدريب تكميلي لـ${t.name} في ${item.title} لدى ${clinic ? CLINIC_NAME : OFFICES.find((o) => o.id === hostId)?.name}. تعتمدها بعد توقيع الأطراف الثلاثة.`);
  };
  const record = (p: Placement, key: "host" | "conflictCleared", action: string) => {
    s.updatePlacement(p.id, { agreement: { ...p.agreement!, [key]: true } });
    void s.log({ actor: account.name, role: "authority", action, refId: p.id, payload: { host: p.hostOfficeId } });
  };
  const approve = (p: Placement) => {
    s.updatePlacement(p.id, { status: "scheduled" });
    void s.log({ actor: account.name, role: "authority", action: "اعتماد اتفاقية تدريب تكميلي", refId: p.id, payload: { trainee: p.traineeId, from: p.from } });
    setFlash(`اعتُمد التدريب التكميلي من ${dateLabel(p.from)}. وصل الإشعار للمتدرب والمكتبين.`);
  };

  return (
    <div>
      <PageHeader title="التأسيس الشامل" purpose="يحضر كل متدرب في سنته الأولى كل أنواع القضايا في الخطة عمليًا. ما لا يتعامل معه مكتبه يحضره لدى مكتب مضيف باتفاقية ثلاثية تعتمدها هنا." />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={`متدربون في ${YEAR_LABEL[1].split(":")[0]}`} value={yearOne.length} source={`أول ${YEAR_ONE_MONTHS} شهرًا من التدريب · المصدر: ناجز (التسجيل)`} />
        <Stat label="أنواع قضايا دون تغطية" value={uncovered.length} tone={uncovered.length ? "risk" : undefined} source="ترفع درجة متابعة المكتب حتى تُسند" />
        <Stat label="تدريب تكميلي معتمد" value={placementsActive} source={`${proposed.length} اتفاقية قيد التوقيع · المصدر: بُنيان`} />
      </div>

      {flash && <p role="status" className="mt-5 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}

      <Section title={`دون مكتب مضيف (${uncovered.length})`} hint="المكاتب المعروضة في مدينة المتدرب، تتعامل مع نوع القضية، وسجّلت نفسها مكتبًا مضيفًا ولديها مكان شاغر."
        action={<Explain term="التدريب التكميلي">فترة لا تتجاوز {PLACEMENT_MAX_MONTHS} شهرين لكل نوع قضية يحضر فيها المتدرب جلسات لدى مكتب مضيف دون أن ينتقل من مكتبه. يبقى عقد العمل مع مكتبه الأصلي وتستمر مكافأته، ويشرف عليه مشرف المكتب المضيف في تلك القضايا ويعتمد جلساتها. يوقّع الأطراف الثلاثة الاتفاقية، ويتعهد المتدرب بالسرية، ويتحقق المكتب المضيف من عدم تعارض المصالح قبل اعتمادها.</Explain>}>
        {uncovered.length === 0 ? <EmptyState title="لكل متدرب في السنة الأولى مسار تغطية" body="كل نوع من القضايا في الخطة يغطيه المكتب أو اتفاقية تدريب تكميلي." /> : (
          <ul className="flex flex-col gap-3">
            {uncovered.map(({ t, office, item }) => <AssignRow key={t.id + item.id} t={t} officeId={office.id} item={item} placements={s.placements} onPropose={propose} />)}
          </ul>
        )}
      </Section>

      {proposed.length > 0 && (
        <Section title={`اتفاقيات قيد التوقيع (${proposed.length})`} hint="تعتمد الاتفاقية بعد اكتمال التوقيعات الثلاثة وفحص تعارض المصالح. لا يبدأ التدريب قبل اعتمادك.">
          <ul className="flex flex-col gap-3">
            {proposed.map((p) => {
              const t = s.trainees.find((x) => x.id === p.traineeId)!;
              const a = p.agreement!;
              const clinic = p.hostOfficeId === CLINIC_ID;
              const steps: { done: boolean; label: string; act?: () => void; actLabel?: string }[] = [
                { done: a.home, label: `توقيع المكتب الأصلي (${OFFICES.find((o) => o.id === t.officeId)?.name}): يبقى صاحب العمل ويستمر في دفع المكافأة` },
                { done: a.trainee, label: `موافقة ${t.name} وتعهده بالسرية` },
                { done: a.host, label: clinic ? `${CLINIC_NAME} تابعة للهيئة` : `توقيع المكتب المضيف ومشرفه ${p.hostSupervisor ?? ""}`, act: () => record(p, "host", "استلام توقيع المكتب المضيف"), actLabel: "سجّل توقيع المضيف" },
                { done: a.conflictCleared, label: clinic ? "لا تعارض: العيادة لا تمثل أطرافًا تجارية" : "فحص تعارض المصالح لدى المكتب المضيف", act: () => record(p, "conflictCleared", "استلام نتيجة فحص تعارض المصالح"), actLabel: "سجّل خلو التعارض" },
              ];
              return (
                <li key={p.id} className="card p-4">
                  <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                    <p><span className="block font-bold">{t.name} · {AREA_LABEL[p.caseType]}</span><span className="text-[13px] text-ink-2">لدى {hostName(p, OFFICES)} · {dateLabel(p.from)} إلى {dateLabel(p.to)}</span></p>
                    <Chip tone="warn">قيد التوقيع</Chip>
                  </div>
                  <ul className="space-y-2 text-[14px]">
                    {steps.map((st) => (
                      <li key={st.label} className="flex flex-wrap items-center justify-between gap-2">
                        <span className={st.done ? "text-ok" : "text-ink-2"}>{st.done ? "✓ " : "○ "}{st.label}</span>
                        {!st.done && st.act && <button type="button" className="btn btn-secondary min-h-9 px-3 text-[13px]" onClick={st.act}>{st.actLabel}</button>}
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="btn btn-primary mt-3" disabled={!agreementReady(p)} onClick={() => approve(p)}>اعتمد الاتفاقية</button>
                  {!agreementReady(p) && <p className="mt-1 text-[13px] text-ink-3">يتاح الاعتماد بعد اكتمال البنود الأربعة.</p>}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="متدربو السنة الأولى">
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map(({ t, office, plan }) => (
            <div key={t.id} className="card p-4">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <p><span className="block font-bold">{t.name}</span><span className="text-[13px] text-ink-2">{office.name} · {office.city}</span></p>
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

function AssignRow({ t, officeId, item, placements, onPropose }: { t: Trainee; officeId: string; item: PlanItem; placements: Placement[]; onPropose: (t: Trainee, item: PlanItem, hostId: string) => void }) {
  const hosts = hostOffices(item.caseType!, t.city, OFFICES, officeId, placements);
  const [host, setHost] = useState(hosts[0]?.id ?? "");
  const office = OFFICES.find((o) => o.id === officeId)!;
  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p><span className="block font-bold">{t.name} · {item.title}</span><span className="text-[13px] text-ink-2">{office.name} لا يتعامل مع {AREA_LABEL[item.caseType!]} · المطلوب <span className="num">{item.requiredCount}</span> {item.unit}</span></p>
        <Chip tone="risk">غير مغطّى</Chip>
      </div>
      {hosts.length === 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px] text-warn">لا يوجد مكتب مضيف شاغر في {t.city} لهذا النوع. يحضره المتدرب لدى {CLINIC_NAME} بإشراف محامٍ متطوع.</p>
          <button type="button" className="btn btn-secondary border-primary text-primary" onClick={() => onPropose(t, item, CLINIC_ID)}>أرسل اتفاقية العيادة</button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="min-w-56 flex-1 text-[14px]"><span className="font-semibold">المكتب المضيف</span>
            <select className="field mt-1" value={host} onChange={(e) => setHost(e.target.value)}>
              {hosts.map((h) => <option key={h.id} value={h.id}>{h.name} · شاغر {h.hosting!.capacity - placements.filter((p) => p.hostOfficeId === h.id && p.status !== "done").length}{h.badge ? " · جهة تدريب معتمدة" : ""}</option>)}
            </select></label>
          <button type="button" className="btn btn-secondary border-primary text-primary" onClick={() => onPropose(t, item, host)}>أرسل الاتفاقية للأطراف</button>
        </div>
      )}
    </li>
  );
}
