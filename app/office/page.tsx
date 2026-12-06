"use client";
import Link from "next/link";
import { Armchair, ArrowLeft, ClipboardCheck, Search, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { ESCALATION_LABEL, escalation, hostName, monthLabel, trainingYear, yearOneCoverage, AREA_LABEL } from "@/lib/domain/rules";
import { Chip, Meter, NextStep, PageHeader, Section, STAGE_TONE, Stat } from "@/components/ui";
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
      <PageHeader title="متابعة المتدربين"
        meta={<><Chip dot={false}>{office.name}</Chip><Chip dot={false}>{office.city}</Chip>{office.badge === "accredited" && <Chip tone="ok">مكتب معتمد</Chip>}</>}
        action={<>
          {isReady("/office/registry") && <Link href="/office/registry" className="btn btn-secondary"><Search size={16} aria-hidden="true" /> البحث في السجل</Link>}
          {isReady("/office/trainees") && <Link href="/office/trainees" className="btn btn-primary"><ClipboardCheck size={16} aria-hidden="true" /> مراجعة التقارير</Link>}
        </>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ClipboardCheck} tone={waiting.length ? "warn" : undefined} label="بانتظار اعتمادك" value={waiting.length} source="تقارير شهرية مرسلة" href="/office/trainees" />
        <Stat icon={Users} label="المتدربون لديك" value={<>{trainees.length}<span className="text-[15px] text-ink-3">/{supervisor.traineeCap}</span></>} source="الحد وفق المادة 30 من اللائحة التنفيذية" />
        <Stat icon={Armchair} label="مقاعد منشورة" value={seats.reduce((a, s) => a + s.openings, 0)} source="المصدر: بُنيان" href="/office/seats" />
        <Stat icon={Search} label="متاحون في السجل" value={registryCount} source="خريجون أتاحوا ملفاتهم" href="/office/registry" />
      </div>

      {waiting.length > 0 && <NextStep
        status="التقارير الشهرية"
        title={waiting.length ? (waiting.length === 1 ? "تقرير واحد بانتظار اعتمادك" : `${waiting.length} تقارير بانتظار اعتمادك`) : "لا توجد تقارير بانتظارك"}
        figure={{ value: waiting.length, label: "تقارير" }}
        body={waiting.length ? "المهام · جلسات ناجز · اعتماد أو إعادة بملاحظة" : undefined}
        action={waiting.length === 0
          ? (isReady("/office/registry") ? <Link href="/office/registry" className="btn btn-light">ابحث في السجل <ArrowLeft size={18} aria-hidden="true" /></Link> : undefined)
          : (isReady("/office/trainees") ? <Link href="/office/trainees" className="btn btn-light">راجع التقارير <ArrowLeft size={16} aria-hidden="true" /></Link> : undefined)}
      />}

      {(() => {
        const rows = trainees.filter((t) => t.planId && trainingYear(t, now) === 1).flatMap((t) =>
          yearOneCoverage(t, PLANS.find((p) => p.id === t.planId)!, office, data.placements).filter((c) => c.by !== "office").map((c) => ({ t, c })));
        if (!rows.length) return null;
        return (
          <Section title="التأسيس الشامل: قضايا خارج مكتبك" count={rows.length} hint="يحضرها المتدرب لدى مكتب مضيف باتفاقية ثلاثية: يبقى موظفًا لديك، ويوقّع المشرف المضيف على جلساته، وتعتمد الهيئة الاتفاقية.">
            <ul className="card divide-y divide-line-soft text-[14px]">
              {rows.map(({ t, c }) => (
                <li key={t.id + c.item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"><span><b>{t.name}</b> · {c.item.title}</span>
                  <span className="flex flex-wrap items-center gap-2">
                  <Chip tone={c.by === "placement" ? "info" : c.placement ? "warn" : "risk"}>{c.by === "placement" ? `تكميلي لدى ${hostName(c.placement!, OFFICES)}` : c.placement ? `اتفاقية مع ${hostName(c.placement, OFFICES)}` : "بانتظار اتفاقية"}</Chip>
                  {c.placement?.status === "proposed" && !c.placement.agreement?.home && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                      data.updatePlacement(c.placement!.id, { agreement: { ...c.placement!.agreement!, home: true } });
                      void data.log({ actor: account.name, role: "office", action: "توقيع اتفاقية تدريب تكميلي (المكتب الأصلي)", refId: c.placement!.id, payload: { trainee: t.id } });
                    }}>وقّع بصفتك المكتب الأصلي</button>)}
                  {c.placement?.agreement?.home && c.placement.status === "proposed" && <Chip tone="ok">وقّعت</Chip>}
                  </span></li>
              ))}
            </ul>
          </Section>
        );
      })()}


      <Section title="المتدربون" count={trainees.length} action={isReady("/office/trainees") ? <Link href="/office/trainees" className="btn btn-quiet btn-sm">الكل <ArrowLeft size={14} aria-hidden="true" /></Link> : undefined}>
        <div className="card overflow-x-auto">
          <table className="dtable">
            <thead><tr><th>المتدرب</th><th>آخر تقرير</th><th className="hide-sm">النظري</th><th>الحالة</th></tr></thead>
            <tbody>
              {trainees.map((t) => {
                const e = escalation(t, data.reports, data.justifications, data.contacts, now);
                const last = data.reports.filter((r) => r.traineeId === t.id && r.status !== "draft").sort((a, b) => b.month.localeCompare(a.month))[0];
                return (
                  <tr key={t.id}>
                    <td className="font-semibold">{t.name}</td>
                    <td className="text-ink-2">{last ? monthLabel(last.month) : "لا يوجد"}</td>
                    <td className="hide-sm w-32"><span className="num text-[12px] text-ink-3">{t.theoretical.progressPct}%</span><Meter pct={t.theoretical.progressPct} /></td>
                    <td><Chip tone={STAGE_TONE[e.stage]}>{ESCALATION_LABEL[e.stage]}</Chip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="مقاعدك المنشورة" count={seats.length} action={isReady("/office/seats") ? <Link href="/office/seats" className="btn btn-quiet btn-sm">إدارة المقاعد <ArrowLeft size={14} aria-hidden="true" /></Link> : undefined} hint="الشروط تُعلن قبل المقابلة ولا تتغير بعد القبول.">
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
