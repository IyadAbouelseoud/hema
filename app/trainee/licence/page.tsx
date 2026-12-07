"use client";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, BadgeCheck, Building2, Check, CreditCard, Loader2, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { Attachments } from "@/components/attachments";
import { passportFor } from "@/lib/passport";
import { SUPERVISORS } from "@/lib/data/seed";
import { LICENCE_FEE, LICENCE_STEPS, LICENCE_YEARS, dateLabel, isoDay, licenceStepIndex } from "@/lib/domain/rules";
import type { LicenceApplication } from "@/lib/domain/types";
import { BrickBar, Chip, PageHeader, Ring, Section, Stepper, Star } from "@/components/ui";
import { CALLS, Dossier } from "@/components/licence";

const rnd = (n: number) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, "0");

export default function LicencePage() {
  const account = useAccount()!;
  const { trainees, reports, tasks, placements, licenceApps, upsertLicenceApp, updateTrainee, log } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const now = appNow();
  const app = licenceApps.find((a) => a.traineeId === t.id);
  const rows = passportFor(t, { reports, tasks, placements, licenceApps }, now);
  const done = rows.filter((r) => r.status === "done").length;
  const complete = done === rows.length;
  const sup = SUPERVISORS.find((s) => s.id === t.supervisorId);

  const [checking, setChecking] = useState<number | undefined>();
  const [checked, setChecked] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState("");

  const save = (patch: Partial<LicenceApplication>, action: string) => {
    const base: LicenceApplication = app ?? { id: `la-${t.id}`, traineeId: t.id, step: "ready", createdAt: now.toISOString() };
    upsertLicenceApp({ ...base, ...patch });
    void log({ actor: t.name, role: "trainee", action, refId: base.id, payload: patch });
  };
  const runChecks = async () => {
    setChecked({});
    for (let i = 0; i < rows.length; i++) {
      setChecking(i);
      const ms = 120 + Math.floor(Math.random() * 380);
      await new Promise((r) => setTimeout(r, Math.min(ms, 420)));
      setChecked((c) => ({ ...c, [rows[i].key]: ms }));
    }
    setChecking(undefined);
  };
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current || app?.step === "issued") return;
    ran.current = true;
    const id = setTimeout(() => { void runChecks(); }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const later = (key: string, fn: () => void) => { setBusy(key); setTimeout(() => { fn(); setBusy(""); }, 1000); };

  const requestRecord = () => later("cr", () => save({ criminalRecordRef: `MOJ-CR-${now.getUTCFullYear() % 100}-${rnd(6)}` }, "طلب شهادة خلو السوابق من وزارة العدل"));
  const step = app && complete ? licenceStepIndex(app.step) : -1;
  const started = app && app.step !== "ready";

  return (
    <div>
      <PageHeader title="الرخصة" purpose="ملف الرخصة من مصادره، وطلبها من وزارة العدل عبر ناجز"
        meta={<><Chip tone={complete ? "ok" : "neutral"}><span className="num">{done}</span> من <span className="num">{rows.length}</span> متطلبات</Chip>{app?.licenceNo && <Chip tone="brick">مرخّص</Chip>}</>} />

      {app?.step === "issued" ? <LicenceCard app={app} name={t.name} /> : (
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_360px]">
          <div className="min-w-0">
            {app?.step === "ready" && app.returnedNote && (
              <p role="status" className="card card-edge mb-4 p-4 text-[14px]" style={{ "--edge": "var(--color-warn)" } as React.CSSProperties}>
                <span className="block font-bold">أعاد {sup?.name} طلبك بملاحظة</span>«{app.returnedNote}» · عدّل ما يلزم ثم أرسل الطلب من جديد.
              </p>
            )}
            {complete && app && (
              <div className="card mb-5 p-4">
                <Stepper steps={LICENCE_STEPS} current={step} />
              </div>
            )}

            <Section title="المتطلبات" className="mt-0" count={rows.length - done || undefined}
              action={<button type="button" className="btn btn-soft btn-sm" onClick={runChecks} disabled={checking !== undefined}>
                {checking !== undefined ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <RefreshCw size={14} aria-hidden="true" />} تحقّق من المصادر الآن</button>}>
              <Dossier rows={rows} t={t} ctx={{ reports, tasks, placements, app }} checking={checking} checked={checked}
                actions={{
                  criminal_record: !app?.criminalRecordRef ? <button type="button" className="btn btn-primary btn-sm" onClick={requestRecord} disabled={busy === "cr"}>{busy === "cr" ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <ShieldCheck size={14} aria-hidden="true" />} اطلب الشهادة من وزارة العدل</button> : undefined,
                }} />
              <p className="mt-2 text-[12.5px] text-ink-3">وفق اللائحة التنفيذية لنظام المحاماة، المواد 28–34. افتح أي متطلب لترى ما أعادته الجهة.</p>
            </Section>
            {account && <div className="card mt-4 p-4"><Attachments refId={`licence:${t.id}`} account={account} canUpload title="مستندات الطلب" hint="شهادة البكالوريوس، الهوية، أو أي مستند تطلبه الهيئة. PDF أو صورة حتى 15 MB" /></div>}
          </div>

          <aside className="space-y-4 xl:sticky xl:top-20">
            {!complete ? (
              <div className="card p-5">
                <div className="flex items-center gap-4">
                  <Ring pct={(done / rows.length) * 100} size={64}><span className="num text-[15px] font-bold">{done}/{rows.length}</span></Ring>
                  <div><p className="font-bold">يُفتح الطلب عند اكتمال المتطلبات</p><p className="text-[12.5px] text-ink-3">تتحدث الحالة من مصادرها تلقائيًا</p></div>
                </div>
                <div className="mt-4"><BrickBar done={done} total={rows.length} courses={1} /></div>
                <ul className="mt-4 space-y-1.5 text-[13px]">
                  {rows.filter((r) => r.status !== "done").map((r) => <li key={r.key} className="flex justify-between gap-2"><span className="font-semibold">{r.title}</span><span className="shrink-0 text-ink-3">{r.detail}</span></li>)}
                </ul>
              </div>
            ) : (
              <StepCard app={app!} supName={sup?.name ?? "المشرف"} busy={busy}
                submit={() => save({ step: "supervisor" }, "إرسال طلب الرخصة إلى المشرف")}
                refresh={() => later("moj", () => save({ step: "payment", mojDecisionAt: new Date().toISOString(), sadadBill: `${rnd(10)}` }, "تحديث حالة طلب الرخصة من ناجز: موافقة لجنة قيد المحامين"))}
                pay={() => later("pay", () => {
                  const at = new Date();
                  const exp = new Date(at); exp.setUTCFullYear(exp.getUTCFullYear() + LICENCE_YEARS);
                  save({ step: "issued", paidAt: at.toISOString(), issuedAt: at.toISOString(), expiresAt: exp.toISOString(), licenceNo: `${41}/${rnd(5)}` }, "سداد رسوم الرخصة وإصدارها");
                  updateTrainee(t.id, { stage: "licensed" });
                })} />
            )}

            <div className="panel-deep p-4">
              <p className="text-[13px] font-bold">سجل الاتصال بالجهات</p>
              <ol className="mt-3 space-y-1.5 text-[12px] leading-relaxed">
                {rows.map((r, i) => {
                  const ms = checked[r.key];
                  return (
                    <li key={r.key} className={`flex items-center justify-between gap-2 ${ms === undefined && checking !== i ? "text-white/35" : "text-white/85"}`}>
                      <span className="truncate">{CALLS[r.key]}</span>
                      <span className="num shrink-0" dir="ltr">{checking === i ? "…" : ms !== undefined ? <><span className="text-[#7FD1AE]">200</span> {ms}ms</> : "—"}</span>
                    </li>
                  );
                })}
              </ol>
              {started && app && (
                <ol className="mt-3 space-y-1 border-t border-white/10 pt-3 text-[11.5px] text-white/70">
                  {app.supervisorSignedAt && <li>إقرار المشرف · <span className="num">{dateLabel(app.supervisorSignedAt)}</span></li>}
                  {app.certificateNo && <li>شهادة إتمام التدريب · <span className="num" dir="ltr">{app.certificateNo}</span></li>}
                  {app.najizRequestNo && <li>طلب ناجز · <span className="num" dir="ltr">{app.najizRequestNo}</span></li>}
                  {app.mojDecisionAt && <li>قرار لجنة قيد المحامين · <span className="num">{dateLabel(app.mojDecisionAt)}</span></li>}
                </ol>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function StepCard({ app, supName, busy, submit, refresh, pay }: { app: LicenceApplication; supName: string; busy: string; submit: () => void; refresh: () => void; pay: () => void }) {
  const wrap = (title: string, body: React.ReactNode, foot?: React.ReactNode, tone: "deep" | "plain" = "plain") => (
    <div className={tone === "deep" ? "panel-deep p-5" : "card card-edge p-5"} style={{ "--edge": "var(--color-brick)" } as React.CSSProperties}>
      <p className={`text-[12.5px] ${tone === "deep" ? "text-white/65" : "text-brick"} font-semibold`}>الخطوة الحالية</p>
      <p className="mt-1 text-[18px] font-bold">{title}</p>
      <div className={`mt-2 text-[13.5px] ${tone === "deep" ? "text-white/75" : "text-ink-2"}`}>{body}</div>
      {foot && <div className="mt-4">{foot}</div>}
    </div>
  );
  switch (app.step) {
    case "ready": return wrap("كل المتطلبات مكتملة",
      <>يُرسل الملف كما هو: يقرّ {supName} بإتمام التدريب، ثم تصدر الهيئة شهادة إتمام التدريب، ثم يُقدَّم طلب الترخيص في ناجز.</>,
      <button type="button" className="btn btn-light btn-lg w-full" onClick={submit}><Send size={16} aria-hidden="true" /> أرسل طلب الرخصة</button>, "deep");
    case "supervisor": return wrap(`بانتظار إقرار ${supName}`, <>يصل الطلب إلى المشرف في بوابة المكتب، ويقرّ بأن التدريب تمّ وفق الخطة المعتمدة.</>,
      <p className="flex items-center gap-2 text-[12.5px] text-ink-3"><Building2 size={14} aria-hidden="true" /> أُرسل {dateLabel(isoDay(appNow()))}</p>);
    case "authority": return wrap("بانتظار شهادة إتمام التدريب من الهيئة", <>يراجع مختص الهيئة الملف ويصدر الشهادة. بعدها يُقدَّم طلب الترخيص في ناجز تلقائيًا.</>);
    case "moj_review": return wrap("لدى لجنة قيد المحامين", <>طلب الترخيص رقم <span className="num font-semibold" dir="ltr">{app.najizRequestNo}</span> في ناجز، ومعه شهادة إتمام التدريب <span className="num" dir="ltr">{app.certificateNo}</span>.</>,
      <button type="button" className="btn btn-secondary w-full" onClick={refresh} disabled={busy === "moj"}>{busy === "moj" ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />} تحديث الحالة من ناجز</button>);
    case "payment": return wrap("وافقت اللجنة. سدّد رسوم الرخصة",
      <div className="card-sand mt-1 p-3 text-ink">
        <dl className="grid grid-cols-2 gap-2 text-[13px]">
          <div><dt className="text-ink-3">الجهة</dt><dd className="font-semibold">وزارة العدل</dd></div>
          <div><dt className="text-ink-3">المبلغ</dt><dd className="num font-bold">{LICENCE_FEE} ر.س</dd></div>
          <div className="col-span-2"><dt className="text-ink-3">رقم فاتورة سداد</dt><dd className="num text-[17px] font-bold tracking-wider" dir="ltr">{app.sadadBill}</dd></div>
        </dl>
        <p className="mt-2 text-[12px] text-ink-3">رخصة لمدة {LICENCE_YEARS} سنوات · تُسدَّد من تطبيق بنكك</p>
      </div>,
      <button type="button" className="btn btn-accent w-full" onClick={pay} disabled={busy === "pay"}>{busy === "pay" ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <CreditCard size={16} aria-hidden="true" />} سدّدت الفاتورة، تحقّق من سداد</button>);
    default: return null;
  }
}

function LicenceCard({ app, name }: { app: LicenceApplication; name: string }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="panel-deep rise p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[12.5px] text-[#E9B48F]">وزارة العدل · رخصة مزاولة مهنة المحاماة</p>
            <p className="mt-2 text-[28px] font-bold leading-tight">{name}</p>
            <p className="text-white/70">محامٍ ممارس</p>
          </div>
          <Star size={48} light />
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-4 text-[13px] sm:grid-cols-3">
          <div><dt className="text-white/55">رقم الرخصة</dt><dd className="num text-[18px] font-bold" dir="ltr">{app.licenceNo}</dd></div>
          <div><dt className="text-white/55">تاريخ الإصدار</dt><dd className="num font-semibold">{dateLabel(app.issuedAt!)}</dd></div>
          <div><dt className="text-white/55">تنتهي في</dt><dd className="num font-semibold">{dateLabel(app.expiresAt!)}</dd></div>
        </dl>
        <div className="mt-6 flex items-end justify-between gap-4 border-t border-white/10 pt-5">
          <p className="flex items-center gap-2 text-[13px] text-white/80"><BadgeCheck size={16} className="text-[#7FD1AE]" aria-hidden="true" /> عضوية الهيئة السعودية للمحامين مفعّلة</p>
          <span className="rounded-[8px] bg-white p-2"><QRCodeSVG value={`miras:licence:${app.licenceNo}`} size={76} /></span>
        </div>
      </div>
      <Section title="من التخرّج إلى الرخصة" className="mt-0">
        <ol className="card divide-y divide-line-soft">
          {LICENCE_STEPS.map((s) => (
            <li key={s.key} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
              <span className="grid size-6 place-items-center rounded-full bg-primary text-white"><Check size={13} aria-hidden="true" /></span>
              <span className="flex-1 font-semibold">{s.title}</span><span className="text-ink-3">{s.who}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-ink-3"><ArrowLeft size={13} aria-hidden="true" /> يُقيَّد الاسم في جدول المحامين الممارسين.</p>
      </Section>
    </div>
  );
}
