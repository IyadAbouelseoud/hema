"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Check, MapPin } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { INSPECTION_CHECKLIST, OFFICES, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, OUTCOME_LABEL, dateLabel } from "@/lib/domain/rules";
import type { ChecklistItem, InspectionOutcome } from "@/lib/domain/types";
import { Chip, EmptyState, PageHeader } from "@/components/ui";

const ANSWERS: { k: NonNullable<ChecklistItem["answer"]>; label: string }[] = [{ k: "yes", label: "نعم" }, { k: "no", label: "لا" }, { k: "na", label: "لا ينطبق" }];
const OUTCOMES: { k: InspectionOutcome; body: string }[] = [
  { k: "compliant", body: "التدريب يسير وفق الخطة والعقد." },
  { k: "notes", body: "ملاحظات يعالجها المكتب دون زيارة جديدة." },
  { k: "follow_up", body: "يحتاج متابعة من الهيئة وزيارة لاحقة." },
];

export default function VisitPage() {
  const { id } = useParams<{ id: string }>();
  const account = useAccount()!;
  const { inspections, trainees, updateInspection, log } = useStore();
  const v = inspections.find((x) => x.id === id);
  const [items, setItems] = useState<ChecklistItem[]>(() => v?.checklist.length ? v.checklist : INSPECTION_CHECKLIST.map((q, i) => ({ id: `q${i + 1}`, question: q })));
  const [outcome, setOutcome] = useState<InspectionOutcome | undefined>(v?.outcome);
  const [findings, setFindings] = useState(v?.findings ?? "");
  const [tried, setTried] = useState(false);

  if (!v) return <EmptyState title="لم نجد هذه الزيارة" body="ربما أُلغيت أو نُقلت إلى مفتش آخر." action={<Link href="/inspector" className="btn btn-secondary">زيارات اليوم</Link>} />;
  const office = OFFICES.find((o) => o.id === v.officeId)!;
  const sups = SUPERVISORS.filter((s) => s.officeId === office.id);
  const count = trainees.filter((t) => t.officeId === office.id && t.stage === "training").length;
  const answered = items.filter((i) => i.answer).length;
  const noWithoutNote = items.filter((i) => i.answer === "no" && !i.note?.trim());
  const ready = answered === items.length && outcome && findings.trim().length > 5 && noWithoutNote.length === 0;
  const done = v.status === "done";

  const set = (qid: string, p: Partial<ChecklistItem>) => setItems(items.map((i) => i.id === qid ? { ...i, ...p } : i));
  const submit = () => {
    setTried(true);
    if (!ready) return;
    updateInspection(v.id, { status: "done", checklist: items, outcome, findings: findings.trim(), date: appNow().toISOString().slice(0, 10) });
    void log({ actor: account.name, role: "inspector", action: "إرسال نتيجة زيارة ميدانية", refId: v.id, payload: { outcome } });
    window.scrollTo({ top: 0 });
  };

  if (done) {
    return (
      <div>
        <PageHeader title={office.name} purpose="أُرسلت نتيجة الزيارة." back={{ href: "/inspector", label: "زيارات اليوم" }} />
        <div className="card overflow-hidden">
          <div className="h-1 bg-info" aria-hidden="true" />
          <div className="p-5">
            <Chip tone={v.outcome === "compliant" ? "ok" : v.outcome === "notes" ? "warn" : "risk"}>{OUTCOME_LABEL[v.outcome!]}</Chip>
            <p className="mt-3 text-[18px] font-bold">وصلت النتيجة إلى سجل المكتب لدى الهيئة</p>
            <p className="mt-1 text-ink-2">تُحدَّث درجة المتابعة للمكتب بناءً على نتيجتك، ويقرر مختص الهيئة أي إجراء لاحق.</p>
            <p className="mt-3"><span className="text-ink-3">الملاحظات: </span>{v.findings}</p>
          </div>
        </div>
        <Link href="/inspector" className="btn btn-secondary mt-4">العودة إلى زيارات اليوم</Link>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <PageHeader title={office.name} purpose="أجب عن كل بند بما تراه في المكتب، ثم اكتب النتيجة. تصل إلى الهيئة فور الإرسال." back={{ href: "/inspector", label: "زيارات اليوم" }} />

      <div className="card p-4">
        <p className="flex items-center gap-1 text-[14px] text-ink-2"><MapPin size={14} aria-hidden="true" /> {office.city} · ترخيص <span className="num" dir="ltr">{office.licenceNo}</span> · {dateLabel(v.date)}</p>
        <p className="mt-2"><span className="font-semibold">سبب الزيارة: </span>{v.reason}</p>
        <p className="mt-1 text-[14px] text-ink-2">المشرفون: {sups.map((s) => `${s.name} (الحد ${s.traineeCap})`).join("، ")} · المتدربون: <span className="num">{count}</span> · المجالات: {office.practiceAreas.map((a) => AREA_LABEL[a]).join("، ")}</p>
      </div>

      <h2 className="mt-6 flex items-center justify-between text-[18px] font-bold">قائمة التحقق <span className="num text-[14px] font-semibold text-ink-2">{answered} / {items.length}</span></h2>
      <ol className="mt-3 flex flex-col gap-3">
        {items.map((q, i) => (
          <li key={q.id} className={`card p-4 ${tried && !q.answer ? "border-risk" : ""}`}>
            <fieldset>
              <legend className="font-semibold"><span className="num text-ink-3">{i + 1}.</span> {q.question}</legend>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {ANSWERS.map((a) => (
                  <label key={a.k} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-ui border text-[15px] font-semibold ${q.answer === a.k ? (a.k === "no" ? "border-warn bg-warn-wash text-warn" : "border-primary bg-primary-wash text-primary") : "border-line"}`}>
                    <input type="radio" className="sr-only" name={q.id} checked={q.answer === a.k} onChange={() => set(q.id, { answer: a.k })} /> {a.label}
                  </label>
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

      <fieldset className="mt-6">
        <legend className="text-[18px] font-bold">النتيجة</legend>
        <div className="mt-3 grid gap-2">
          {OUTCOMES.map((o) => (
            <label key={o.k} className={`card flex min-h-12 cursor-pointer items-start gap-3 p-4 ${outcome === o.k ? "border-primary bg-primary-wash" : tried && !outcome ? "border-risk" : ""}`}>
              <input type="radio" name="outcome" className="mt-1" checked={outcome === o.k} onChange={() => setOutcome(o.k)} />
              <span><span className="block font-semibold">{OUTCOME_LABEL[o.k]}</span><span className="text-[14px] text-ink-2">{o.body}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-4 block"><span className="font-semibold">الملاحظات للهيئة</span>
        <textarea className={`field mt-1 min-h-24 py-2 ${tried && findings.trim().length <= 5 ? "border-risk" : ""}`} placeholder="صف ما رأيته كما هو، دون حكم على أشخاص." value={findings} onChange={(e) => setFindings(e.target.value)} /></label>
      {tried && !ready && <p role="alert" className="mt-3 rounded-ui bg-risk-wash p-3 font-semibold text-risk">أكمل البنود المعلّمة: أجب عن كل سؤال، واكتب ملاحظة لكل «لا»، واختر النتيجة، واكتب ملاحظاتك.</p>}

      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-surface/95 backdrop-blur lg:bottom-0">
        <div className="gutter flex items-center justify-between gap-3 py-3">
          <span className="text-[14px] text-ink-2"><span className="num">{answered}</span> من <span className="num">{items.length}</span> بنود</span>
          <button type="button" className="btn btn-primary" onClick={submit}><Check size={18} aria-hidden="true" /> أرسل النتيجة</button>
        </div>
      </div>
    </div>
  );
}
