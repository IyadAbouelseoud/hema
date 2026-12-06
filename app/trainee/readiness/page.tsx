"use client";
import Link from "next/link";
import { useState } from "react";
import { Award, Check, Circle, Loader2, RefreshCw } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { TRACK_MODULES } from "@/lib/data/seed";
import { SOURCE_LABEL, dateLabel, isoDay, profileChecks } from "@/lib/domain/rules";
import type { Trainee } from "@/lib/domain/types";
import { Chip, Explain, PageHeader, Ring, Section } from "@/components/ui";

const TRACKS: { key: "sba" | "jtc"; title: string; body: string }[] = [
  { key: "sba", title: "الاعتماد المهني السعودي للقانونيين", body: "برنامج الهيئة السعودية للمحامين. 10 وحدات، 100 ساعة." },
  { key: "jtc", title: "برنامج تطوير المحامين", body: "يقدّمه مركز التدريب العدلي. 10 وحدات، 100 ساعة." },
];

export default function ReadinessPage() {
  const account = useAccount()!;
  const { trainees, updateTrainee, log } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const track = t.theoretical.track;
  const now = appNow();
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [synced, setSynced] = useState<string | null>(null);

  const modules = TRACK_MODULES.filter((m) => m.track === track);
  const done = new Set(t.theoretical.doneModules ?? []);
  const hours = modules.filter((m) => done.has(m.id)).reduce((a, m) => a + m.hours, 0);
  const total = modules.reduce((a, m) => a + m.hours, 0);
  const current = modules.find((m) => !done.has(m.id));
  const complete = track !== "none" && !current;
  const profile = profileChecks(t);

  const pick = (k: "sba" | "jtc") => {
    updateTrainee(t.id, { theoretical: { track: k, progressPct: 0, doneModules: [] } });
    void log({ actor: t.name, role: "trainee", action: "التسجيل في مسار التدريب النظري", refId: t.id, payload: { track: k } });
  };
  // The provider reports completions; the platform only reads them. The current module completes when the provider says so.
  const sync = () => {
    setSyncing(true);
    setSynced(null);
    setTimeout(() => {
      if (current) {
        const next = [...done, current.id];
        updateTrainee(t.id, { theoretical: { track, progressPct: Math.round((next.length / modules.length) * 100), doneModules: next } });
        setSynced(current.title);
      }
      setLastSync(new Date().toISOString());
      setSyncing(false);
    }, 1100);
  };

  return (
    <div>
      <PageHeader title="مسار الجاهزية" purpose="الحد الأدنى من التدريب النظري، قبل التدريب العملي أو معه" />

      {track === "none" ? (
        <Section title="اختر مسارك" className="mt-0">
          <ul className="grid gap-3 md:grid-cols-2">
            {TRACKS.map((tr) => (
              <li key={tr.key}>
                <button type="button" onClick={() => pick(tr.key)} className="card card-link block w-full p-5 text-start">
                  <span className="block text-[16px] font-bold">{tr.title}</span>
                  <span className="mt-1 block text-[14px] text-ink-2">{tr.body}</span>
                  <span className="btn btn-soft btn-sm mt-4">سجّل في المسار</span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ) : (
        <>
          <div className="panel-deep flex flex-wrap items-center gap-6 p-5">
            <Ring pct={(hours / total) * 100} size={96} stroke={8} tone="light">
              <span className="text-center leading-tight"><span className="num block text-[22px] font-bold">{hours}</span><span className="text-[11px] text-white/70">من {total} ساعة</span></span>
            </Ring>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] text-white/65">المصدر: {SOURCE_LABEL[track]}</p>
              <p className="text-[20px] font-bold">{TRACKS.find((x) => x.key === track)?.title}</p>
              <p className="mt-1 text-[13.5px] text-white/70">
                {complete ? "اكتمل الحد الأدنى من التدريب النظري. يظهر في جواز الرخصة وفي ملفك للمكاتب." : <>الوحدة الحالية: <b className="text-white">{current?.title}</b></>}
              </p>
            </div>
            {!complete && (
              <button type="button" className="btn btn-light" onClick={sync} disabled={syncing}>
                {syncing ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />} تحديث من {SOURCE_LABEL[track].split(" ").slice(0, 2).join(" ")}
              </button>
            )}
          </div>
          {(lastSync || synced) && (
            <p role="status" className="mt-3 rounded-ui bg-ok-wash px-3 py-2 text-[13.5px] font-semibold text-ok">
              {synced ? <>وصل إتمام «{synced}» من {SOURCE_LABEL[track]}.</> : "لا جديد من مقدّم البرنامج."} <span className="font-normal text-ink-3">آخر تحديث {dateLabel(isoDay(now))}</span>
            </p>
          )}

          <div className="mt-2 grid items-start gap-x-6 xl:grid-cols-[1fr_320px]">
            <Section title="الوحدات" count={modules.length} action={<Explain term="من يسجّل الإتمام؟">يسجّله مقدّم البرنامج (الهيئة أو مركز التدريب العدلي)، وتقرؤه المنصة. لا يُعدَّل يدويًا.</Explain>}>
              <ol className="card divide-y divide-line-soft">
                {modules.map((m, i) => {
                  const isDone = done.has(m.id);
                  const isNow = current?.id === m.id;
                  return (
                    <li key={m.id} className={`flex items-center gap-3 px-4 py-3 ${isNow ? "bg-brick-wash/50" : ""}`}>
                      <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold ${isDone ? "bg-primary text-white" : isNow ? "bg-brick text-white pulse" : "border-2 border-dashed border-ink-3/40 text-ink-3"}`}>
                        {isDone ? <Check size={15} aria-hidden="true" /> : <span className="num">{i + 1}</span>}
                      </span>
                      <span className="min-w-0 flex-1"><span className={`block font-semibold ${isDone ? "text-ink-2" : ""}`}>{m.title}</span><span className="text-[12.5px] text-ink-3"><span className="num">{m.hours}</span> ساعات</span></span>
                      {isDone ? <Chip tone="ok">مكتملة</Chip> : isNow ? <Chip tone="brick">جارية</Chip> : <Circle size={14} className="text-line" aria-hidden="true" />}
                    </li>
                  );
                })}
              </ol>
            </Section>

            <div>
              {complete && (
                <Section title="الشهادة">
                  <div className="card-sand relative overflow-hidden p-5">
                    <Award size={56} strokeWidth={1.2} className="absolute -end-2 -top-2 text-gold/25" aria-hidden="true" />
                    <p className="text-[12.5px] text-gold">شهادة إتمام</p>
                    <p className="mt-1 font-bold">{TRACKS.find((x) => x.key === track)?.title}</p>
                    <p className="mt-2 text-[13px] text-ink-2"><span className="num">{total}</span> ساعة · {t.name}</p>
                    <p className="num mt-3 text-[12px] text-ink-3" dir="ltr">CERT-{track.toUpperCase()}-{t.id.toUpperCase()}-2026</p>
                  </div>
                </Section>
              )}
              <Section title="جاهزية ملفك للمكاتب">
                <ul className="card space-y-2 p-4 text-[13.5px]">
                  {profile.map((c) => (
                    <li key={c.key} className="flex items-center gap-2">
                      <span className={`grid size-5 place-items-center rounded-full ${c.done ? "bg-ok text-white" : "border-2 border-dashed border-ink-3/50"}`}>{c.done && <Check size={12} aria-hidden="true" />}</span>
                      <span className={c.done ? "text-ink-3" : "font-semibold"}>{c.label}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/trainee/profile" className="btn btn-soft btn-sm mt-3 w-full">أكمل سجلّك</Link>
              </Section>
              <ReadinessNote t={t} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ReadinessNote({ t }: { t: Trainee }) {
  if (t.stage !== "graduate") return null;
  return <p className="mt-4 text-[12.5px] text-ink-3">تظهر نسبة إكمالك للمكاتب في سجل المتدربين وفي قوائم المتقدمين لمقاعدها.</p>;
}
