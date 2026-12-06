"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { officeView, useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, SUPERVISORS } from "@/lib/data/seed";
import { ESCALATION_LABEL, escalation, monthLabel, AREA_LABEL } from "@/lib/domain/rules";
import type { EscalationStage } from "@/lib/domain/types";
import { Chip, Section, Stat, type Tone } from "@/components/ui";
import { isReady } from "@/components/shell/nav";

const STAGE_TONE: Record<EscalationStage, Tone> = { on_track: "ok", late: "warn", justification_requested: "warn", paused: "info", referred: "risk" };

export default function OfficeHome() {
  const account = useAccount()!;
  const data = officeView(useStore());              // confidential reports are not part of this view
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
      <h1 className="text-[24px] font-bold sm:text-[28px]">متابعة المتدربين</h1>

      <div className="card mt-4 overflow-hidden">
        <div className="h-1 bg-brick" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          {waiting.length ? (
            <div>
              <p className="text-[20px] font-bold">{waiting.length === 1 ? "تقرير واحد بانتظار اعتمادك" : `${waiting.length} تقارير بانتظار اعتمادك`}</p>
              <p className="text-ink-2">راجع ما أنجزه المتدرب وتحقق ناجز من الجلسات، ثم اعتمد أو أعد التقرير بملاحظة.</p>
            </div>
          ) : (
            <div>
              <p className="text-[20px] font-bold">لا توجد تقارير بانتظارك</p>
              <p className="text-ink-2">ستظهر هنا تقارير المتدربين فور إرسالها.</p>
            </div>
          )}
          {waiting.length > 0 && isReady("/office/trainees") && <Link href="/office/trainees" className="btn btn-primary">راجع التقارير <ArrowLeft size={18} aria-hidden="true" /></Link>}
        </div>
      </div>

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
