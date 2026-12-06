"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { ESCALATION_LABEL, escalation, hostName, monthLabel, trainingYear, yearOneCoverage, AREA_LABEL } from "@/lib/domain/rules";
import { Chip, NextStep, Section, STAGE_TONE, Stat } from "@/components/ui";
import { isReady } from "@/components/shell/nav";


export default function OfficeHome() {
  const account = useAccount()!;
  const data = useStore();
  const now = appNow();
  const supervisor = SUPERVISORS.find((s) => s.id === account.refId)!;
  const office = OFFICES.find((o) => o.id === supervisor.officeId)!;
  const trainees = data.trainees.filter((t) => t.supervisorId === supervisor.id);
  const waiting = data.reports.filter((r) => r.status === "submitted" && trainees.some((t) => t.id === r.traineeId));
  const seats = data.seats.filter((s) => s.officeId === office.id);
  const registryCount = data.trainees.filter((t) => t.registryVisible && t.stage === "graduate").length;

  return (
    <div>
      <p className="text-ink-2">{office.name} · {office.city}</p>
      <h1 className="text-[26px] font-bold tracking-tight sm:text-[30px]">متابعة المتدربين</h1>

      <NextStep
        status="التقارير الشهرية"
        title={waiting.length ? (waiting.length === 1 ? "تقرير واحد بانتظار اعتمادك" : `${waiting.length} تقارير بانتظار اعتمادك`) : "لا توجد تقارير بانتظارك"}
        body={waiting.length ? "راجع ما أنجزه المتدرب وتحقق ناجز من الجلسات، ثم اعتمد أو أعد التقرير بملاحظة." : "ستظهر هنا تقارير المتدربين فور إرسالها. في الأثناء، ابحث في سجل المتدربين عن مرشح لمقعدك."}
        action={waiting.length === 0
          ? (isReady("/office/registry") ? <Link href="/office/registry" className="btn btn-light">ابحث في السجل <ArrowLeft size={18} aria-hidden="true" /></Link> : undefined)
          : (isReady("/office/trainees") ? <Link href="/office/trainees" className="btn btn-light">راجع التقارير <ArrowLeft size={18} aria-hidden="true" /></Link> : undefined)}
      />

      {(() => {
        const rows = trainees.filter((t) => t.planId && trainingYear(t, now) === 1).flatMap((t) =>
          yearOneCoverage(t, PLANS.find((p) => p.id === t.planId)!, office, data.placements).filter((c) => c.by !== "office").map((c) => ({ t, c })));
        if (!rows.length) return null;
        return (
          <div className="card mt-4 p-4">
            <p className="font-bold">التأسيس الشامل لمتدربي السنة الأولى</p>
            <p className="text-[14px] text-ink-2">مكتبك لا يتعامل مع بعض أنواع القضايا في الخطة. يحضرها المتدرب لدى مكتب مضيف باتفاقية ثلاثية: يبقى موظفًا لديك وتستمر مكافأته، ويشرف عليه مشرف المكتب المضيف في تلك القضايا.</p>
            <ul className="mt-2 space-y-1 text-[14px]">
              {rows.map(({ t, c }) => (
                <li key={t.id + c.item.id} className="flex flex-wrap items-center gap-2">{t.name} · {c.item.title}
                  <Chip tone={c.by === "placement" ? "info" : c.placement ? "warn" : "risk"}>{c.by === "placement" ? `تكميلي لدى ${hostName(c.placement!, OFFICES)}` : c.placement ? `اتفاقية مع ${hostName(c.placement, OFFICES)}` : "بانتظار مكتب مضيف"}</Chip>
                  {c.placement?.status === "proposed" && !c.placement.agreement?.home && (
                    <button type="button" className="btn btn-secondary min-h-9 px-3 text-[14px]" onClick={() => {
                      data.updatePlacement(c.placement!.id, { agreement: { ...c.placement!.agreement!, home: true } });
                      void data.log({ actor: account.name, role: "office", action: "توقيع اتفاقية تدريب تكميلي (المكتب الأصلي)", refId: c.placement!.id, payload: { trainee: t.id } });
                    }}>وقّع بصفتك المكتب الأصلي</button>)}
                  {c.placement?.agreement?.home && c.placement.status === "proposed" && <span className="text-[13px] text-ok">وقّعت</span>}</li>
              ))}
            </ul>
          </div>
        );
      })()}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="المتدربون لديك" value={`${trainees.length} من ${supervisor.traineeCap}`} source="الحد الأقصى وفق المادة 30 من اللائحة التنفيذية" />
        <Stat label="مقاعد منشورة" value={seats.reduce((a, s) => a + s.openings, 0)} source="المصدر: بُنيان" />
        <Stat label="متاحون في سجل المتدربين" value={registryCount} source="خريجون أتاحوا ملفاتهم للمكاتب" />
      </div>

      <Section title="المتدربون">
        <ul className="card divide-y divide-line">
          {trainees.map((t) => {
            const e = escalation(t, data.reports, data.justifications, data.contacts, now);
            const last = data.reports.filter((r) => r.traineeId === t.id && r.status !== "draft").sort((a, b) => b.month.localeCompare(a.month))[0];
            return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="text-[13px] text-ink-3">آخر تقرير: {last ? monthLabel(last.month) : "لا يوجد"} · التدريب النظري {t.theoretical.progressPct}%</span>
                </span>
                <Chip tone={STAGE_TONE[e.stage]}>{ESCALATION_LABEL[e.stage]}</Chip>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="مقاعدك المنشورة" hint="الشروط تُعلن قبل المقابلة ولا تتغير بعد القبول.">
        <ul className="grid gap-3 md:grid-cols-2">
          {seats.map((s) => (
            <li key={s.id} className="card p-4">
              <p className="font-bold">مقعد تدريب · {s.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")}</p>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-[14px]">
                <div><dt className="text-ink-3">المكافأة</dt><dd className="num font-semibold">{s.stipend.toLocaleString("en")} ر.س</dd></div>
                <div><dt className="text-ink-3">الساعات</dt><dd className="num font-semibold">{s.hoursPerWeek} أسبوعيًا</dd></div>
                <div><dt className="text-ink-3">يغلق</dt><dd className="num font-semibold" dir="ltr">{s.closesAt}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
