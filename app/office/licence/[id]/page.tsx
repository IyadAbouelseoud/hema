"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Check, CornerDownLeft, FileText, Gavel } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS } from "@/lib/data/seed";
import { passportFor } from "@/lib/passport";
import { AREA_LABEL, REPORT_STATUS_LABEL, SESSION_ROLE_LABEL, dateLabel, hostName, monthLabel, monthName, planProgress } from "@/lib/domain/rules";
import { CoverageList } from "@/components/coverage";
import { PlanTrack } from "@/components/progress";
import { Dossier } from "@/components/licence";
import { Avatar, Chip, EmptyState, Meter, PageHeader } from "@/components/ui";

const SECTIONS = [
  { key: "reports", title: "التقارير الشهرية" },
  { key: "plan", title: "بنود الخطة" },
  { key: "sessions", title: "الجلسات" },
  { key: "coverage", title: "التأسيس الشامل" },
  { key: "tasks", title: "المهام المعتمدة" },
  { key: "dossier", title: "المتطلبات" },
] as const;
type Key = (typeof SECTIONS)[number]["key"];

export default function LicenceReview() {
  const { id } = useParams<{ id: string }>();
  const account = useAccount()!;
  const s = useStore();
  const now = appNow();
  const app = s.licenceApps.find((a) => a.id === id);
  const t = s.trainees.find((x) => x.id === app?.traineeId);
  const [tab, setTab] = useState<Key>("reports");
  const [seen, setSeen] = useState<Key[]>(app?.supervisorReview?.sections as Key[] ?? []);
  const [declare, setDeclare] = useState(false);
  const [back, setBack] = useState(false);
  const [note, setNote] = useState("");
  const [month, setMonth] = useState<string | null>(null);
  if (!app || !t) return <EmptyState title="لا يوجد طلب بهذا الرقم" body="ارجع إلى الرئيسية." action={<Link href="/office" className="btn btn-secondary mt-2">الرئيسية</Link>} />;

  const office = OFFICES.find((o) => o.id === t.officeId)!;
  const plan = PLANS.find((p) => p.id === t.planId)!;
  const reports = s.reports.filter((r) => r.traineeId === t.id).sort((a, b) => a.month.localeCompare(b.month));
  const tasks = s.tasks.filter((k) => k.traineeId === t.id && k.status === "approved");
  const sessions = reports.flatMap((r) => r.sessions);
  const confirmed = sessions.filter((x) => x.check === "confirmed").length;
  const prog = planProgress(plan, s.tasks.filter((k) => k.traineeId === t.id), reports);
  const placements = s.placements.filter((p) => p.traineeId === t.id);
  const rows = passportFor(t, s, now);
  const pending = app.step === "supervisor";
  const allSeen = SECTIONS.every((x) => seen.includes(x.key));
  const mark = (k: Key) => setSeen((xs) => xs.includes(k) ? xs : [...xs, k]);
  const open = (k: Key) => { setTab(k); };
  const byCourt = Object.entries(sessions.reduce<Record<string, number>>((a, x) => ({ ...a, [x.court]: (a[x.court] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const byRole = Object.entries(sessions.reduce<Record<string, number>>((a, x) => ({ ...a, [SESSION_ROLE_LABEL[x.role]]: (a[SESSION_ROLE_LABEL[x.role]] ?? 0) + 1 }), {}));
  const sel = reports.find((r) => r.month === month);

  const certify = () => {
    s.upsertLicenceApp({ ...app, step: "authority", supervisorSignedAt: now.toISOString(), supervisorReview: { sections: seen }, returnedNote: undefined });
    void s.log({ actor: account.name, role: "office", action: "إقرار المشرف بإتمام التدريب بعد مراجعة الملف", refId: app.id, payload: { trainee: t.id, sections: seen } });
  };
  const sendBack = () => {
    s.upsertLicenceApp({ ...app, step: "ready", returnedNote: note.trim(), supervisorReview: { sections: seen, note: note.trim() } });
    void s.log({ actor: account.name, role: "office", action: "إعادة طلب الرخصة إلى المتدرب بملاحظة", refId: app.id, payload: { note } });
  };

  return (
    <div>
      <PageHeader title={`ملف تدريب ${t.name}`} purpose="راجع السجل كاملًا قبل الإقرار بإتمام التدريب" back={{ href: "/office", label: "الرئيسية" }}
        meta={<><Chip tone={pending ? "warn" : app.step === "ready" ? "neutral" : "ok"}>{pending ? "بانتظار إقرارك" : app.step === "ready" ? (app.returnedNote ? "أُعيد للمتدرب" : "لم يُرسل بعد") : "أقررت بإتمام التدريب"}</Chip><Chip>{office.name}</Chip><Chip>من <span className="num">{dateLabel(t.startDate!)}</span></Chip></>} />

      <div className="kpis" style={{ "--n": 5 } as React.CSSProperties}>
        {[
          ["أشهر التدريب", "24", "ناجز (التسجيل)"],
          ["تقارير معتمدة", `${reports.filter((r) => r.status === "approved").length}/${reports.length}`, "مِراس"],
          ["جلسات مؤكدة", `${confirmed}/${sessions.length}`, "ناجز"],
          ["مهام معتمدة", `${tasks.length}`, "مِراس"],
          ["تدريب تكميلي", `${placements.length}`, "اتفاقيات معتمدة"],
        ].map(([l, v, src]) => <div key={l} className="card p-4"><p className="text-[13px] text-ink-2">{l}</p><p className="num mt-1.5 text-[24px] font-semibold leading-none">{v}</p><p className="mt-2 text-[11.5px] text-ink-3">المصدر: {src}</p></div>)}
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div className="tabs" role="tablist" aria-label="أقسام الملف">
            {SECTIONS.map((x) => (
              <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} onClick={() => open(x.key)}>
                {seen.includes(x.key) && <Check size={14} className="text-ok" aria-label="رُوجع" />}{x.title}
              </button>
            ))}
          </div>

          <div className="card mt-3 p-4" role="tabpanel">
            {tab === "reports" && (
              <>
                {[0, 1].map((y) => (
                  <div key={y} className="mb-4">
                    <p className="eyebrow mb-1.5">{y === 0 ? "السنة الأولى: التأسيس الشامل" : `السنة الثانية: التخصص (${t.specialization ? AREA_LABEL[t.specialization] : ""})`}</p>
                    <ol className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12">
                      {reports.slice(y * 12, y * 12 + 12).map((r) => {
                        const c = r.sessions.filter((x) => x.check === "confirmed").length;
                        return (
                          <li key={r.id}>
                            <button type="button" aria-pressed={month === r.month} onClick={() => setMonth(month === r.month ? null : r.month)}
                              className={`w-full rounded-[6px] px-1 py-2 text-center transition-colors ${month === r.month ? "bg-deep text-white" : r.status === "approved" ? "bg-primary-wash text-primary-strong hover:bg-mint" : "bg-warn-wash text-warn"}`}>
                              <span className="block text-[11px]">{monthName(r.month)}</span>
                              <span className="num block text-[13px] font-bold">{r.month.slice(2, 4)}</span>
                              <span className="num block text-[10.5px] opacity-80">{c} جلسة</span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))}
                {sel ? (
                  <div className="rise rounded-ui border border-line bg-bg/60 p-3 text-[13.5px]">
                    <p className="flex flex-wrap items-center justify-between gap-2 font-bold">تقرير {monthLabel(sel.month)} <Chip tone="ok">{REPORT_STATUS_LABEL[sel.status]}{sel.reviewedAt ? ` · ${dateLabel(sel.reviewedAt)}` : ""}</Chip></p>
                    <ul className="mt-2 space-y-1">
                      {sel.sessions.map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-2 border-b border-dashed border-line pb-1"><span><Gavel size={13} className="me-1 inline text-primary" aria-hidden="true" />{x.court} · {SESSION_ROLE_LABEL[x.role]} · {PLANS[0].items.find((i) => i.id === x.planItemId)?.title}</span><span className="num" dir="ltr">{x.najizRef}</span></li>)}
                      {s.tasks.filter((k) => sel.taskIds.includes(k.id)).map((k) => <li key={k.id} className="flex justify-between gap-2 border-b border-dashed border-line pb-1"><span><FileText size={13} className="me-1 inline text-brick" aria-hidden="true" />{k.title}</span><span className="text-ink-3">معتمدة</span></li>)}
                    </ul>
                  </div>
                ) : <p className="text-[13px] text-ink-3">اختر شهرًا لترى جلساته ومهامه.</p>}
              </>
            )}

            {tab === "plan" && (
              <table className="dtable">
                <caption className="sr-only">بنود الخطة</caption>
                <thead><tr><th scope="col">البند</th><th scope="col">المنجز</th><th scope="col" className="w-40">التقدّم</th></tr></thead>
                <tbody>{prog.map((p) => <tr key={p.item.id}><td><span className="font-semibold">{p.item.title}</span>{p.item.year && <span className="block text-[12px] text-ink-3">السنة {p.item.year === 1 ? "الأولى" : "الثانية"}</span>}</td><td className="num">{p.done} / {p.item.requiredCount} {p.item.unit}</td><td className="min-w-40"><PlanTrack item={p.item} tasks={s.tasks.filter((k) => k.traineeId === t.id)} reports={reports} tone={p.pct >= 100 ? "ok" : "primary"} expandable={false} /></td></tr>)}</tbody>
              </table>
            )}

            {tab === "sessions" && (
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="eyebrow mb-2">بحسب المحكمة</p>
                  <ul className="space-y-2">{byCourt.map(([c, n]) => <li key={c}><span className="mb-1 flex justify-between text-[13px]"><span>{c}</span><span className="num font-semibold">{n}</span></span><Meter pct={(n / byCourt[0][1]) * 100} /></li>)}</ul>
                </div>
                <div>
                  <p className="eyebrow mb-2">بحسب الصفة</p>
                  <ul className="space-y-2 text-[13.5px]">{byRole.map(([r, n]) => <li key={r} className="flex justify-between rounded-ui bg-bg px-3 py-2"><span>{r}</span><span className="num font-bold">{n}</span></li>)}</ul>
                  <p className="mt-3 rounded-ui bg-ok-wash p-3 text-[13px] text-ok"><span className="num font-bold">{confirmed}</span> من <span className="num">{sessions.length}</span> جلسة مؤكدة بسجل مطابق في ناجز.</p>
                </div>
              </div>
            )}

            {tab === "coverage" && (
              <>
                <CoverageList compact t={t} plan={plan} office={office} placements={s.placements} tasks={s.tasks} reports={s.reports} />
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {placements.map((p) => <li key={p.id}><Link href={`/office/agreements/${p.id}`} className="card card-link block p-3 text-[13px]"><span className="block font-semibold">{AREA_LABEL[p.caseType]} لدى {hostName(p, OFFICES)}</span><span className="text-ink-3">{p.hostSupervisor} · وقّع الأطراف الثلاثة · <span className="num">{dateLabel(p.from)}</span></span></Link></li>)}
                </ul>
              </>
            )}

            {tab === "tasks" && (
              <ul className="divide-y divide-line-soft text-[13.5px]">
                {tasks.map((k) => <li key={k.id} className="flex flex-wrap justify-between gap-2 py-2"><span><span className="font-semibold">{k.title}</span><span className="block text-[12px] text-ink-3">{PLANS[0].items.find((i) => i.id === k.planItemId)?.title}</span></span><span className="num text-ink-3">{monthLabel(k.month)}</span></li>)}
              </ul>
            )}

            {tab === "dossier" && <Dossier rows={rows} t={t} ctx={{ reports: s.reports, tasks: s.tasks, placements: s.placements, app }} />}

            {pending && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <p className="text-[12.5px] text-ink-3">علّم القسم بعد مراجعته؛ يتاح الإقرار بعد مراجعة الأقسام الستة.</p>
                {seen.includes(tab) ? <Chip tone="ok">رُوجع</Chip> : <button type="button" className="btn btn-soft btn-sm" onClick={() => { mark(tab); const next = SECTIONS.find((x) => !seen.includes(x.key) && x.key !== tab); if (next) setTab(next.key); }}><Check size={14} aria-hidden="true" /> راجعت هذا القسم</button>}
              </div>
            )}
          </div>
        </div>

        <aside className="xl:sticky xl:top-20">
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line bg-sand p-4"><Avatar name={t.name} size={40} /><span><span className="block font-bold">{t.name}</span><span className="text-[12.5px] text-ink-3">طلب الرخصة · {dateLabel(app.createdAt)}</span></span></div>
            <ol className="space-y-1.5 p-4 text-[13.5px]">
              {SECTIONS.map((x) => (
                <li key={x.key}>
                  <button type="button" onClick={() => open(x.key)} className="flex w-full items-center gap-2 rounded-ui px-1 py-0.5 text-start hover:bg-bg">
                    <span className={`grid size-5 shrink-0 place-items-center rounded-full ${seen.includes(x.key) ? "bg-primary text-white" : "border-2 border-dashed border-ink-3/50"}`}>{seen.includes(x.key) && <Check size={12} aria-hidden="true" />}</span>
                    <span className={seen.includes(x.key) ? "" : "text-ink-2"}>{x.title}</span>
                  </button>
                </li>
              ))}
            </ol>
            {pending ? (
              <div className="border-t border-line p-4">
                {back ? (
                  <>
                    <label className="block text-[13px] font-semibold">ما يحتاج المتدرب إلى إكماله<textarea className="field mt-1 min-h-24 py-2 font-normal" value={note} onChange={(e) => setNote(e.target.value)} /></label>
                    <div className="mt-2 flex gap-2"><button type="button" className="btn btn-secondary" disabled={!note.trim()} onClick={sendBack}>أعد الطلب</button><button type="button" className="btn btn-quiet" onClick={() => setBack(false)}>إلغاء</button></div>
                  </>
                ) : (
                  <>
                    <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" className="mt-1 size-4" checked={declare} disabled={!allSeen} onChange={(e) => setDeclare(e.target.checked)} />
                      <span>أقرّ بأن {t.name} أتمّ مدة التدريب العملي وفق خطة التدريب المعتمدة، وأن ما راجعته يطابق ما أعرفه عن تدريبه.</span></label>
                    <button type="button" className="btn btn-accent mt-3 w-full" disabled={!allSeen || !declare} onClick={certify}><Check size={16} aria-hidden="true" /> أقرّ بإتمام التدريب</button>
                    <p className="mt-2 text-[12px] text-ink-3">{allSeen ? "يصل الإقرار إلى الهيئة لإصدار شهادة إتمام التدريب." : `راجعت ${seen.length} من ${SECTIONS.length} أقسام.`}</p>
                    <button type="button" className="btn btn-quiet btn-sm mt-2" onClick={() => setBack(true)}><CornerDownLeft size={14} aria-hidden="true" /> أعد الطلب بملاحظة</button>
                  </>
                )}
              </div>
            ) : (
              <p role="status" className={`border-t border-line p-4 text-[13.5px] font-semibold ${app.step === "ready" && !app.returnedNote ? "text-ink-2" : "text-ok"}`}>
                {app.step === "ready" ? (app.returnedNote ? `أُعيد الطلب إلى ${t.name}: «${app.returnedNote}»` : `لم يرسل ${t.name} طلب الرخصة بعد. يمكنك مراجعة الملف الآن، ويتاح الإقرار حين يصل الطلب.`) : `أقررت بإتمام التدريب${app.supervisorSignedAt ? ` في ${dateLabel(app.supervisorSignedAt)}` : ""}. الطلب الآن لدى الهيئة.`}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
