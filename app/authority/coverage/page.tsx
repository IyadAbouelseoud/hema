"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS } from "@/lib/data/seed";
import {
  AREA_LABEL, SPECIALIZATION_PICK_MONTH, YEAR_LABEL, YEAR_ONE_MONTHS, dateLabel, hostOffices, isoDay, trainingMonth,
  trainingYear, yearOneCoverage,
} from "@/lib/domain/rules";
import type { PlanItem, Trainee } from "@/lib/domain/types";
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
  const uncovered = rows.flatMap((r) => r.cov.filter((c) => c.by === "none").map((c) => ({ ...r, item: c.item })));
  const placementsActive = s.placements.filter((p) => p.status !== "done").length;
  const noSpec = training.filter((t) => !t.specialization && trainingMonth(t, now) >= SPECIALIZATION_PICK_MONTH);

  const assign = (t: Trainee, item: PlanItem, hostId: string) => {
    const from = isoDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)));
    const to = isoDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 3, 0)));
    const id = `pl-${uid()}`;
    s.addPlacement({ id, traineeId: t.id, hostOfficeId: hostId, caseType: item.caseType!, planItemId: item.id, from, to, status: "scheduled", assignedBy: account.name });
    void s.log({ actor: account.name, role: "authority", action: "إسناد تدريب تكميلي", refId: id, payload: { trainee: t.id, host: hostId, item: item.id, assignedAt: isoDay(now) } });
    setFlash(`أُسند تدريب تكميلي لـ${t.name} في ${item.title} لدى ${OFFICES.find((o) => o.id === hostId)?.name} من ${dateLabel(from)}. وصل الإشعار للمتدرب والمكتبين.`);
  };

  return (
    <div>
      <PageHeader title="التأسيس الشامل" purpose={`تشترط الهيئة أن يحضر كل متدرب في سنته الأولى كل أنواع القضايا في الخطة عمليًا. ما لا يتعامل معه مكتبه تسنده هنا لمكتب آخر في مدينته.`} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={`متدربون في ${YEAR_LABEL[1].split(":")[0]}`} value={yearOne.length} source={`أول ${YEAR_ONE_MONTHS} شهرًا من التدريب · المصدر: ناجز (التسجيل)`} />
        <Stat label="أنواع قضايا دون تغطية" value={uncovered.length} tone={uncovered.length ? "risk" : undefined} source="ترفع درجة متابعة المكتب حتى تُسند" />
        <Stat label="تدريب تكميلي جارٍ أو مجدول" value={placementsActive} source="المصدر: بُنيان" />
      </div>

      {flash && <p role="status" className="mt-5 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}

      <Section title={`بانتظار إسنادك (${uncovered.length})`} hint="المكاتب المقترحة في مدينة المتدرب وتتعامل مع نوع القضية. القرار لك."
        action={<Explain term="التدريب التكميلي">فترة محددة (شهران عادةً) يحضر فيها المتدرب جلسات نوع من القضايا لدى مكتب آخر، دون أن ينتقل من مكتبه. تُحتسب جلساته في الخطة، ويراها المشرفان في التقرير.</Explain>}>
        {uncovered.length === 0 ? <EmptyState title="كل متدربي السنة الأولى مغطّون" body="كل نوع من القضايا في الخطة يغطيه المكتب أو تدريب تكميلي مسند." /> : (
          <ul className="flex flex-col gap-3">
            {uncovered.map(({ t, office, item }) => <AssignRow key={t.id + item.id} t={t} officeId={office.id} item={item} onAssign={assign} />)}
          </ul>
        )}
      </Section>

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

function AssignRow({ t, officeId, item, onAssign }: { t: Trainee; officeId: string; item: PlanItem; onAssign: (t: Trainee, item: PlanItem, hostId: string) => void }) {
  const hosts = hostOffices(item.caseType!, t.city, OFFICES, officeId);
  const [host, setHost] = useState(hosts[0]?.id ?? "");
  const office = OFFICES.find((o) => o.id === officeId)!;
  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p><span className="block font-bold">{t.name} · {item.title}</span><span className="text-[13px] text-ink-2">{office.name} لا يتعامل مع {AREA_LABEL[item.caseType!]} · المطلوب <span className="num">{item.requiredCount}</span> {item.unit}</span></p>
        <Chip tone="risk">غير مغطّى</Chip>
      </div>
      {hosts.length === 0 ? <p className="mt-3 text-[14px] text-warn">لا يوجد مكتب في {t.city} يتعامل مع هذا النوع. يُنسَّق حضور الجلسات مباشرة في المحكمة مع مشرف من الهيئة.</p> : (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="min-w-56 flex-1 text-[14px]"><span className="font-semibold">المكتب المضيف</span>
            <select className="field mt-1" value={host} onChange={(e) => setHost(e.target.value)}>
              {hosts.map((h) => <option key={h.id} value={h.id}>{h.name}{h.badge ? " · جهة تدريب معتمدة" : ""}</option>)}
            </select></label>
          <button type="button" className="btn btn-secondary border-primary text-primary" onClick={() => onAssign(t, item, host)}>أسند تدريبًا تكميليًا (شهران)</button>
        </div>
      )}
    </li>
  );
}
