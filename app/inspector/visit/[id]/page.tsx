"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Check, ClipboardList, FileText, MapPin, MessageSquare, Play, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { Attachments } from "@/components/attachments";
import { INSPECTION_CHECKLIST, INSPECTION_SECTIONS, OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, OUTCOME_LABEL, REPORT_STATUS_LABEL, dateLabel, monthLabel, riskScore } from "@/lib/domain/rules";
import type { ChecklistItem, InspectionOutcome } from "@/lib/domain/types";
import { Avatar, Chip, EmptyState, IconBadge, Meter, PageHeader, Section } from "@/components/ui";

const ANSWERS: { k: NonNullable<ChecklistItem["answer"]>; label: string }[] = [{ k: "yes", label: "نعم" }, { k: "no", label: "لا" }, { k: "na", label: "لا ينطبق" }];
const OUTCOMES: { k: InspectionOutcome; body: string }[] = [
  { k: "compliant", body: "التدريب يسير وفق الخطة والعقد." },
  { k: "notes", body: "ملاحظات يعالجها المكتب دون زيارة جديدة." },
  { k: "follow_up", body: "يحتاج متابعة من الهيئة وزيارة لاحقة." },
];
const DOCS = ["عقد التدريب الموقّع", "كشف الحضور الداخلي", "ملفات قضايا شارك فيها المتدرب", "اتفاقية التدريب التكميلي", "سجل المهام والاعتماد"];
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });

export default function VisitPage() {
  const { id } = useParams<{ id: string }>();
  const account = useAccount()!;
  const s = useStore();
  const v = s.inspections.find((x) => x.id === id);
  const [items, setItems] = useState<ChecklistItem[]>(() => v?.checklist.length ? v.checklist : INSPECTION_CHECKLIST.map((q, i) => ({ id: `q${i + 1}`, question: q })));
  const [notes, setNotes] = useState<Record<string, string>>(() => Object.fromEntries((v?.interviews ?? []).map((x) => [x.traineeId, x.note])));
  const [requests, setRequests] = useState<string[]>(v?.requests ?? []);
  const [outcome, setOutcome] = useState<InspectionOutcome | undefined>(v?.outcome);
  const [findings, setFindings] = useState(v?.findings ?? "");
  const [tried, setTried] = useState(false);

  if (!v) return <EmptyState title="لم نجد هذه الزيارة" body="ربما أُلغيت أو نُقلت إلى مفتش آخر." action={<Link href="/inspector" className="btn btn-secondary">زياراتي</Link>} />;
  const now = appNow();
  const office = OFFICES.find((o) => o.id === v.officeId)!;
  const sups = SUPERVISORS.filter((x) => x.officeId === office.id);
  const mine = s.trainees.filter((t) => t.officeId === office.id && t.stage === "training");
  const risk = riskScore({ office, trainees: s.trainees, reports: s.reports, justifications: s.justifications, contacts: s.contacts, inspections: s.inspections, now, plans: PLANS, placements: s.placements });
  const last = s.inspections.filter((i) => i.officeId === office.id && i.status === "done" && i.id !== v.id).sort((a, b) => b.date.localeCompare(a.date))[0];
  const answered = items.filter((i) => i.answer).length;
  const noWithoutNote = items.filter((i) => i.answer === "no" && !i.note?.trim());
  const ready = answered === items.length && outcome && findings.trim().length > 5 && noWithoutNote.length === 0;
  const done = v.status === "done";
  const started = v.startedAt;

  const set = (qid: string, p: Partial<ChecklistItem>) => setItems(items.map((i) => i.id === qid ? { ...i, ...p } : i));
  const start = () => {
    s.updateInspection(v.id, { startedAt: appNow().toISOString() });
    void s.log({ actor: account.name, role: "inspector", action: "بدء زيارة ميدانية", refId: v.id, payload: {} });
  };
  const submit = () => {
    setTried(true);
    if (!ready) return;
    const interviews = Object.entries(notes).filter(([, n]) => n.trim()).map(([traineeId, note]) => ({ traineeId, note: note.trim() }));
    s.updateInspection(v.id, { status: "done", checklist: items, outcome, findings: findings.trim(), interviews, requests, date: appNow().toISOString().slice(0, 10) });
    void s.log({ actor: account.name, role: "inspector", action: "إرسال نتيجة زيارة ميدانية", refId: v.id, payload: { outcome, requests: requests.length } });
    window.scrollTo({ top: 0 });
  };

  if (done) {
    return (
      <div>
        <PageHeader title={office.name} purpose="أُرسلت نتيجة الزيارة إلى الهيئة" back={{ href: "/inspector", label: "زياراتي" }} />
        <div className="card-edge card p-5" style={{ ["--edge" as string]: "var(--color-info)" }}>
          <Chip tone={v.outcome === "compliant" ? "ok" : v.outcome === "notes" ? "warn" : "risk"}>{OUTCOME_LABEL[v.outcome!]}</Chip>
          <p className="mt-3">{v.findings}</p>
          <div className="mt-4"><Attachments refId={`inspection:${v.id}`} account={account} title="ملفات المحضر" /></div>
          <dl className="mt-4 grid gap-3 text-[13.5px] sm:grid-cols-3">
            <div><dt className="text-ink-3">البنود</dt><dd><b className="num">{v.checklist.filter((c) => c.answer === "yes").length}</b> نعم · <b className="num">{v.checklist.filter((c) => c.answer === "no").length}</b> لا</dd></div>
            <div><dt className="text-ink-3">مقابلات المتدربين</dt><dd className="num font-semibold">{v.interviews?.length ?? 0}</dd></div>
            <div><dt className="text-ink-3">مستندات مطلوبة</dt><dd className="font-semibold">{v.requests?.length ? v.requests.join("، ") : "لا شيء"}</dd></div>
          </dl>
          {v.decision ? <p className="mt-4 rounded-ui bg-bg p-3 text-[13.5px]">قرار الهيئة: <b>{v.decision.action === "close" ? "إغلاق" : v.decision.action === "notice" ? "إشعار المكتب" : "زيارة لاحقة"}</b> · {v.decision.by}</p>
            : <p className="mt-4 text-[13px] text-ink-3">القرار لمختص الهيئة بعد مراجعة النتيجة.</p>}
        </div>
        <Link href="/inspector" className="btn btn-secondary mt-4">العودة إلى زياراتي</Link>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <PageHeader title={office.name} purpose={started ? `بدأت الزيارة ${time(started)}` : "اطّلع على الملخص قبل الدخول"} back={{ href: "/inspector", label: "زياراتي" }}
        meta={<Chip tone={v.riskAtAssign >= 60 ? "risk" : "warn"}>مخاطر <span className="num">{v.riskAtAssign}</span></Chip>} />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="card p-4">
          <p className="flex items-center gap-1 text-[14px] text-ink-2"><MapPin size={14} aria-hidden="true" /> {office.city} · ترخيص <span className="num" dir="ltr">{office.licenceNo}</span> · {dateLabel(v.date)}</p>
          <p className="mt-2"><span className="font-semibold">سبب الزيارة: </span>{v.reason}</p>
          <p className="mt-1 text-[14px] text-ink-2">المشرفون: {sups.map((x) => `${x.name} (الحد ${x.traineeCap})`).join("، ")} · المجالات: {office.practiceAreas.map((a) => AREA_LABEL[a]).join("، ")}</p>
          <h3 className="mt-4 flex items-center gap-2 text-[14px] font-bold"><AlertTriangle size={15} className="text-warn" aria-hidden="true" /> مؤشرات المخاطر</h3>
          <ul className="mt-2 grid gap-1.5">
            {risk.factors.map((f) => (
              <li key={f.label} className="grid grid-cols-[1fr_90px] items-center gap-3 text-[13.5px]"><span>{f.label}</span><Meter pct={Math.min(100, f.points * 2)} tone="warn" /></li>
            ))}
            {risk.factors.length === 0 && <li className="text-[13px] text-ink-3">لا مؤشرات حالية.</li>}
          </ul>
          <p className="mt-3 text-[12.5px] text-ink-3">آخر زيارة: {last ? `${dateLabel(last.date)} · ${OUTCOME_LABEL[last.outcome!]}` : "لا زيارة سابقة"}</p>
        </div>
        <div className={started ? "card p-4" : "panel-deep p-5"}>
          {started ? (
            <>
              <p className="text-[13px] text-ink-3">تقدّم الزيارة</p>
              <p className="num mt-1 text-[28px] font-bold">{answered}<span className="text-[15px] text-ink-3"> / {items.length}</span></p>
              <Meter pct={(answered / items.length) * 100} tone="ok" />
              <p className="mt-3 text-[12.5px] text-ink-3">يُسجَّل وقت البدء فقط. لا يُسجَّل الموقع.</p>
            </>
          ) : (
            <>
              <p className="text-[18px] font-bold">جاهز للدخول؟</p>
              <p className="mt-1 text-[13px] text-white/70">يُسجَّل وقت البدء في سجل الزيارة. لا يُسجَّل الموقع.</p>
              <button type="button" className="btn btn-light btn-lg mt-4 w-full" onClick={start}><Play size={16} aria-hidden="true" /> بدء الزيارة</button>
            </>
          )}
        </div>
      </div>

      <Section title="المتدربون في المكتب" count={mine.length} hint="آخر تقرير لكل متدرب. اكتب ملاحظة من حديثك معه على انفراد.">
        <ul className="card divide-y divide-line-soft">
          {mine.map((t) => {
            const r = s.reports.filter((x) => x.traineeId === t.id).sort((a, b) => b.month.localeCompare(a.month))[0];
            return (
              <li key={t.id} className="p-3">
                <div className="flex items-center gap-3">
                  <Avatar name={t.name} size={32} />
                  <span className="min-w-0 flex-1 font-semibold">{t.name}</span>
                  <span className="text-[12.5px] text-ink-3">{r ? `${monthLabel(r.month)} · ${REPORT_STATUS_LABEL[r.status]}` : "لا تقرير"}</span>
                </div>
                {started && (
                  <label className="mt-2 flex items-center gap-2"><MessageSquare size={15} className="text-ink-3" aria-hidden="true" /><span className="sr-only">ملاحظة المقابلة</span>
                    <input className="field" placeholder="ملاحظة المقابلة" value={notes[t.id] ?? ""} onChange={(e) => setNotes({ ...notes, [t.id]: e.target.value })} /></label>
                )}
              </li>
            );
          })}
          {mine.length === 0 && <li className="p-4 text-[14px] text-ink-3">لا متدربين في التدريب حاليًا.</li>}
        </ul>
      </Section>

      {started && (
        <>
          {INSPECTION_SECTIONS.map((sec) => {
            const qs = sec.items.map((i) => items[i]).filter(Boolean);
            const n = qs.filter((q) => q.answer).length;
            return (
              <Section key={sec.title} title={sec.title} action={<span className={`num text-[13px] font-semibold ${n === qs.length ? "text-ok" : "text-ink-3"}`}>{n === qs.length && <Check size={14} className="inline" aria-hidden="true" />} {n}/{qs.length}</span>}>
                <ol className="flex flex-col gap-3">
                  {qs.map((q) => (
                    <li key={q.id} className={`card p-4 ${tried && !q.answer ? "border-risk" : ""}`}>
                      <fieldset>
                        <legend className="font-semibold">{q.question}</legend>
                        <div className="seg mt-3 w-full">
                          {ANSWERS.map((a) => (
                            <button key={a.k} type="button" aria-pressed={q.answer === a.k} className="flex-1" onClick={() => set(q.id, { answer: a.k })}>{a.label}</button>
                          ))}
                        </div>
                        {(q.answer === "no" || q.note) && (
                          <label className="mt-3 block text-[14px]"><span className="font-semibold">ملاحظة {q.answer === "no" ? "(مطلوبة)" : ""}</span>
                            <input className={`field mt-1 ${tried && q.answer === "no" && !q.note?.trim() ? "border-risk" : ""}`} placeholder="ما الذي رأيته؟" value={q.note ?? ""} onChange={(e) => set(q.id, { note: e.target.value })} /></label>
                        )}
                      </fieldset>
                    </li>
                  ))}
                </ol>
              </Section>
            );
          })}

          <Section title="مستندات يرفعها المكتب بعد الزيارة">
            <div className="flex flex-wrap gap-2">
              {DOCS.map((d) => (
                <button key={d} type="button" className="pick" aria-pressed={requests.includes(d)} onClick={() => setRequests(requests.includes(d) ? requests.filter((x) => x !== d) : [...requests, d])}>
                  <FileText size={14} aria-hidden="true" /> {d}</button>
              ))}
            </div>
          </Section>

          <Section title="مرفقات الزيارة" hint="صور المستندات أو المحضر الموقّع. لا صور للأشخاص.">
            <div className="card p-4"><Attachments refId={`inspection:${v.id}`} account={account} canUpload title="ملفات المحضر" hint="محضر موقّع، صورة سجل المشرف، أو عقد. PDF أو صورة حتى 15 MB" /></div>
          </Section>

          <Section title="الخلاصة">
            <div className="card-sand grid gap-3 p-4 text-[14px] sm:grid-cols-3">
              <p className="flex items-center gap-2"><IconBadge icon={ClipboardList} size={30} /><span><b className="num">{items.filter((i) => i.answer === "yes").length}</b> نعم · <b className="num text-warn">{items.filter((i) => i.answer === "no").length}</b> لا</span></p>
              <p className="flex items-center gap-2"><IconBadge icon={Users} size={30} /><span><b className="num">{Object.values(notes).filter((n) => n.trim()).length}</b> مقابلة</span></p>
              <p className="flex items-center gap-2"><IconBadge icon={FileText} size={30} /><span><b className="num">{requests.length}</b> مستند مطلوب</span></p>
            </div>
            <fieldset className="mt-4">
              <legend className="font-bold">النتيجة</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {OUTCOMES.map((o) => (
                  <label key={o.k} className={`card flex cursor-pointer items-start gap-3 p-4 ${outcome === o.k ? "border-primary bg-primary-wash" : tried && !outcome ? "border-risk" : ""}`}>
                    <input type="radio" name="outcome" className="mt-1" checked={outcome === o.k} onChange={() => setOutcome(o.k)} />
                    <span><span className="block font-semibold">{OUTCOME_LABEL[o.k]}</span><span className="text-[13px] text-ink-2">{o.body}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="mt-4 block"><span className="font-semibold">الملاحظات للهيئة</span>
              <textarea className={`field mt-1 min-h-24 py-2 ${tried && findings.trim().length <= 5 ? "border-risk" : ""}`} placeholder="صف ما رأيته كما هو، دون حكم على أشخاص." value={findings} onChange={(e) => setFindings(e.target.value)} /></label>
            {tried && !ready && <p role="alert" className="mt-3 rounded-ui bg-risk-wash p-3 font-semibold text-risk">أجب عن كل بند، واكتب ملاحظة لكل «لا»، واختر النتيجة، واكتب ملاحظاتك.</p>}
          </Section>

          <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-surface/95 backdrop-blur lg:bottom-0">
            <div className="gutter flex items-center justify-between gap-3 py-3">
              <span className="text-[14px] text-ink-2"><span className="num">{answered}</span> من <span className="num">{items.length}</span> بنود</span>
              <button type="button" className="btn btn-primary" onClick={submit}><Check size={18} aria-hidden="true" /> أرسل النتيجة</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
