"use client";
import { useState } from "react";
import { Check, FileCheck2, Loader2, Stamp } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { Attachments } from "@/components/attachments";
import { passportFor } from "@/lib/passport";
import { OFFICES, SUPERVISORS } from "@/lib/data/seed";
import { LICENCE_STEPS, dateLabel, licenceStepIndex } from "@/lib/domain/rules";
import type { LicenceApplication } from "@/lib/domain/types";
import { Avatar, Chip, EmptyState, PageHeader, Section, Stepper, type Tone } from "@/components/ui";
import { Dossier } from "@/components/licence";

const rnd = (n: number) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, "0");
const STEP_TONE: Record<LicenceApplication["step"], Tone> = { ready: "neutral", supervisor: "info", authority: "warn", moj_review: "info", payment: "info", issued: "ok" };
const STEP_WORD: Record<LicenceApplication["step"], string> = {
  ready: "لم يُرسل", supervisor: "لدى المشرف", authority: "بانتظار الهيئة", moj_review: "لدى وزارة العدل", payment: "بانتظار السداد", issued: "صدرت الرخصة",
};

export default function LicenceQueue() {
  const account = useAccount()!;
  const { trainees, reports, tasks, placements, licenceApps, upsertLicenceApp, log } = useStore();
  const apps = [...licenceApps].sort((a, b) => licenceStepIndex(a.step) === licenceStepIndex("authority") ? -1 : licenceStepIndex(b.step) === licenceStepIndex("authority") ? 1 : 0);
  const [sel, setSel] = useState(apps.find((a) => a.step === "authority")?.id ?? apps[0]?.id);
  const [busy, setBusy] = useState(false);
  const app = licenceApps.find((a) => a.id === sel);
  const t = app && trainees.find((x) => x.id === app.traineeId);
  const now = appNow();
  const waiting = licenceApps.filter((a) => a.step === "authority").length;

  const endorse = () => {
    if (!app || !t) return;
    setBusy(true);
    setTimeout(() => {
      const cert = `SBA-TC-${now.getUTCFullYear()}-${rnd(5)}`;
      upsertLicenceApp({ ...app, step: "moj_review", authorityEndorsedAt: now.toISOString(), authorityBy: account.name, certificateNo: cert, najizRequestNo: `NJ-LIC-${rnd(8)}` });
      void log({ actor: account.name, role: "authority", action: "إصدار شهادة إتمام التدريب وإحالة طلب الترخيص إلى ناجز", refId: app.id, payload: { cert } });
      setBusy(false);
    }, 900);
  };

  return (
    <div>
      <PageHeader title="طلبات الرخصة" purpose="شهادة إتمام التدريب، ثم يُحال الطلب إلى وزارة العدل عبر ناجز"
        meta={<Chip tone={waiting ? "warn" : "neutral"}><span className="num">{waiting}</span> بانتظار الهيئة</Chip>} />
      {apps.length === 0 ? <EmptyState title="لا طلبات" body="يظهر الطلب هنا بعد إقرار المشرف بإتمام التدريب." /> : (
        <div className="grid items-start gap-5 xl:grid-cols-[300px_1fr]">
          <ul className="card divide-y divide-line-soft overflow-hidden">
            {apps.map((a) => {
              const x = trainees.find((y) => y.id === a.traineeId)!;
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => setSel(a.id)} aria-pressed={sel === a.id}
                    className={`flex w-full items-center gap-3 p-3 text-start ${sel === a.id ? "bg-primary-wash" : "hover:bg-bg"}`}>
                    <Avatar name={x.name} size={36} />
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{x.name}</span><span className="block truncate text-[12px] text-ink-3">{OFFICES.find((o) => o.id === x.officeId)?.name}</span></span>
                    <Chip tone={STEP_TONE[a.step]}>{STEP_WORD[a.step]}</Chip>
                  </button>
                </li>
              );
            })}
          </ul>

          {app && t && (
            <div className="min-w-0">
              <div className="card p-4"><Stepper steps={LICENCE_STEPS} current={licenceStepIndex(app.step)} /></div>
              {app.step === "authority" && (
                <div className="panel-deep mt-4 flex flex-wrap items-center gap-4 p-5">
                  <FileCheck2 size={34} strokeWidth={1.5} className="text-[#7FD1AE]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[18px] font-bold">شهادة إتمام التدريب لـ{t.name}</p>
                    <p className="text-[13px] text-white/70">أقرّ {SUPERVISORS.find((s) => s.id === t.supervisorId)?.name} بإتمام التدريب {app.supervisorSignedAt && dateLabel(app.supervisorSignedAt)}. راجع المتطلبات أدناه ثم أصدر الشهادة.</p>
                  </div>
                  <button type="button" className="btn btn-light btn-lg" onClick={endorse} disabled={busy}>{busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Stamp size={16} aria-hidden="true" />} أصدر الشهادة وأحل الطلب إلى ناجز</button>
                </div>
              )}
              {app.certificateNo && (
                <p className="mt-4 flex flex-wrap items-center gap-2 rounded-ui bg-ok-wash p-3 text-[13.5px] font-semibold text-ok"><Check size={16} aria-hidden="true" />
                  شهادة <span className="num" dir="ltr">{app.certificateNo}</span> · طلب ناجز <span className="num" dir="ltr">{app.najizRequestNo}</span>{app.authorityBy && <span className="font-normal text-ink-2">· {app.authorityBy}</span>}
                  {app.licenceNo && <span className="text-brick">· رخصة <span className="num" dir="ltr">{app.licenceNo}</span></span>}</p>
              )}
              <Section title="ملف المتطلبات" hint="كل متطلب كما أعادته جهته. افتح أي سطر لترى التفاصيل.">
                <Dossier rows={passportFor(t, { reports, tasks, placements, licenceApps }, now)} t={t} ctx={{ reports, tasks, placements, app }} />
              </Section>
              <Section title="مستندات الطلب" hint="ما رفعه المتدرب. اعتمد المستند أو أعده بملاحظة توضّح المطلوب.">
                <div className="card p-4"><Attachments refId={`licence:${t.id}`} account={account} canReview emptyText="لم يرفع المتدرب مستندات." /></div>
              </Section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
