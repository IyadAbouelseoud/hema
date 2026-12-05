"use client";

import { useRef, useState } from "react";
import { Button, Drawer, Field, Icon } from "@/components/ui";
import { ExtractSchema } from "@/lib/ai/schema";
import { useCaseStore } from "@/lib/store";
import type { Attachment, CaseFile, EventKind, EvidenceLevel, FactEvent, SourceType } from "@/lib/types";
import { attachmentFor, dataUrlFor, imageTypes, MAX_IMAGE_BYTES } from "./attachments";
import { downloadDemoReceipt } from "./demo-receipt";
import { confirmed, eventLabels, sourceLabels } from "./events";
import { dateKey } from "./shell";

const manualKinds = ["salary_deposit", "return_request", "return_executed", "outgoing_transfer", "task", "hours", "atm_withdrawal", "course_fee"] as const;
const evidenceLabels: Partial<Record<EvidenceLevel, string>> = { documented: "موثّق", message: "رسالة", statement: "إفادة" };
const sourceOptions: SourceType[] = ["trainee_statement", "bank_statement", "bank_receipt", "message_screenshot", "task_log", "course_receipt", "contract", "gosi_certificate"];

export function EventDrawer({ c, onClose, returnMonth }: { c: CaseFile; onClose: () => void; returnMonth?: string }) {
  const existingRequest = returnMonth ? confirmed(c).find((e) => e.kind === "return_request" && (e.month ?? e.date.slice(0, 7)) === returnMonth) : undefined;
  const [kind, setKind] = useState<EventKind>(returnMonth ? "return_request" : "salary_deposit");
  const [date, setDate] = useState(existingRequest?.date ?? dateKey(new Date()));
  const [month, setMonth] = useState(returnMonth ?? "");
  const [amount, setAmount] = useState(existingRequest?.amount?.toString() ?? "");
  const [method, setMethod] = useState<"" | "cash" | "transfer">("");
  const [counterparty, setCounterparty] = useState(existingRequest?.counterparty?.label ?? "");
  const [requestId, setRequestId] = useState("");
  const [task, setTask] = useState("");
  const [plan, setPlan] = useState("");
  const [hours, setHours] = useState("");
  const [source, setSource] = useState<SourceType>(existingRequest?.source.type ?? "trainee_statement");
  const [evidence, setEvidence] = useState<EvidenceLevel>(existingRequest?.source.evidence ?? "statement");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File>();
  const [attachment, setAttachment] = useState<Attachment>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [aiSuggested, setAiSuggested] = useState(false);
  const [mode, setMode] = useState("");
  const taskKind = kind === "task";
  const hoursKind = kind === "hours";
  const monetary = !taskKind && !hoursKind;
  const saving = useRef(false);

  async function selectImage(next?: File) {
    setFile(undefined);
    setAttachment(undefined);
    setAiSuggested(false);
    setError("");
    if (!next) return;
    if (!imageTypes.some((type) => next.type === type) || next.size > MAX_IMAGE_BYTES) {
      setError("اختر صورة بصيغة PNG أو JPEG بحجم لا يتجاوز 5 ميغابايت.");
      return;
    }
    setBusy(true);
    try {
      const meta = await attachmentFor(next);
      setFile(next);
      setAttachment(meta);
    } catch {
      setError("تعذّرت قراءة الصورة. أعد اختيارها أو أدخل الواقعة يدويًا.");
    } finally {
      setBusy(false);
    }
  }

  async function extract() {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      const data = await dataUrlFor(file);
      const response = await fetch("/api/extract", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, mime: file.type, base64: data.split(",")[1] }),
      });
      if (!response.ok) throw new Error();
      const payload = await response.json();
      const s = ExtractSchema.parse(payload.suggestion);
      const documentSource = { bank_statement: "bank_statement", bank_receipt: "bank_receipt", message: "message_screenshot", other: "trainee_statement" } as const;
      if (s.docType === "other" && s.amount === null && s.date === null && !s.mentionsReturnRequest && s.direction === "unknown") {
        setError("لم نتمكن من قراءة الصورة. جرّب صورة أوضح أو أدخل المبلغ يدويًا.");
        return;
      }
      if (s.mentionsReturnRequest) setKind("return_request");
      else if (s.direction === "in") setKind("salary_deposit");
      else if (s.direction === "out") setKind("outgoing_transfer");
      if (s.amount !== null) setAmount(String(s.amount));
      if (s.date && /^\d{4}-\d{2}-\d{2}$/.test(s.date)) setDate(s.date);
      if (s.counterpartyLabel) setCounterparty(s.counterpartyLabel);
      setMethod(s.direction === "unknown" ? "" : "transfer");
      setSource(documentSource[s.docType]);
      setEvidence(s.docType === "message" ? "message" : documentSource[s.docType] === "trainee_statement" ? "statement" : "documented");
      setMode(payload.mode);
      setAiSuggested(true);
    } catch {
      setError("لم نتمكن من قراءة الصورة. جرّب صورة أوضح أو أدخل المبلغ يدويًا.");
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (saving.current || (taskKind && !task.trim())) return;
    const event: FactEvent = {
      id: `ev-${crypto.randomUUID().slice(0, 8)}`, kind, date,
      month: monetary && kind !== "course_fee" && month ? month : undefined,
      amount: monetary ? Number(amount) : undefined,
      method: monetary && method ? method : undefined,
      counterparty: monetary && counterparty.trim() ? { label: counterparty.trim(), identitySource: "statement" } : undefined,
      linkedRequestId: kind === "return_executed" && requestId ? requestId : undefined,
      task: taskKind ? { title: task.trim(), inPlan: Boolean(plan), planItem: plan || undefined } : undefined,
      hours: hoursKind ? Number(hours) : undefined,
      source: { type: source, evidence, attachmentIds: attachment ? [attachment.id] : [], note: note.trim() || undefined },
      aiSuggested: aiSuggested || undefined, confirmedByUser: true,
    };
    saving.current = true;
    if (existingRequest && kind === "return_request" && !attachment && !note.trim() && !method &&
      existingRequest.date === date && existingRequest.amount === event.amount && existingRequest.source.type === source &&
      existingRequest.source.evidence === evidence && (existingRequest.counterparty?.label ?? "") === counterparty.trim()) {
      onClose();
      return;
    }
    useCaseStore.getState().addEvent(c.id, event, attachment);
    onClose();
  }

  return <Drawer open onClose={onClose} title="إضافة واقعة">
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field id="event-image" label="إرفاق مستند" hint="استخدم صورة افتراضية. يُحفظ اسم الصورة وبصمتها عند التأكيد." error={error}>{(attrs) =>
        <input {...attrs} className="field-input" type="file" accept={imageTypes.join(",")} disabled={busy}
          onChange={(e) => { void selectImage(e.target.files?.[0]); }} />}</Field>
      {c.id === "sara-demo" && <Button variant="text" className="justify-self-start px-0" onClick={downloadDemoReceipt}><Icon name="download" />تنزيل إيصال نوفمبر الافتراضي</Button>}
      {file && <Button variant="secondary" className="justify-self-start" disabled={busy} onClick={extract}>اقترح من الصورة الافتراضية</Button>}
      {busy && <p role="status" className="text-ink-2">جارٍ قراءة الصورة</p>}
      {aiSuggested && <div role="status" className="border border-rule bg-seal-wash p-3">
        <strong>اقتراح — راجِع وأكّد</strong>
        {mode === "fallback" && <p className="text-sm">اقتراح تجريبي من بيانات المستند الافتراضي.</p>}
        <p className="text-sm">راجع المبلغ والتاريخ ونوع الواقعة قبل الحفظ.</p>
      </div>}
      <Field id="event-kind" label="نوع الواقعة">{(attrs) => <select {...attrs} className="field-input" value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
        {manualKinds.map((key) => <option key={key} value={key}>{eventLabels[key]}</option>)}
      </select>}</Field>
      <Field id="event-date" label="تاريخ الواقعة">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
      {monetary && <>
        <Field id="event-amount" label="المبلغ (ريال)">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="number" min="0.01" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
        {kind !== "course_fee" && <Field id="event-month" label="شهر الراتب (اختياري)">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />}</Field>}
        <Field id="event-method" label="طريقة الدفع (اختياري)">{(attrs) => <select {...attrs} className="field-input" value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
          <option value="">غير محددة</option><option value="transfer">تحويل</option><option value="cash">نقدًا</option>
        </select>}</Field>
        <Field id="event-party" label="الطرف الآخر (اختياري)">{(attrs) => <input {...attrs} className="field-input" value={counterparty} maxLength={100} onChange={(e) => setCounterparty(e.target.value)} />}</Field>
        {kind === "return_executed" && <Field id="event-request" label="طلب الإرجاع المرتبط (اختياري)">{(attrs) =>
          <select {...attrs} className="field-input" value={requestId} onChange={(e) => setRequestId(e.target.value)}>
            <option value="">اختر من السجل</option>
            {confirmed(c).filter((e) => e.kind === "return_request").map((e) => <option key={e.id} value={e.id}>{e.date} · {e.amount?.toLocaleString("en-US")} ريال</option>)}
          </select>}</Field>}
      </>}
      {taskKind && <>
        <Field id="event-task" label="عنوان المهمة">{(attrs) => <input {...attrs} className="field-input" required maxLength={140} value={task} onChange={(e) => setTask(e.target.value)} />}</Field>
        <Field id="event-plan" label="بند الخطة">{(attrs) => <select {...attrs} className="field-input" value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="">خارج الخطة</option>{c.trainingPlan.map((item) => <option key={item}>{item}</option>)}
        </select>}</Field>
      </>}
      {hoursKind && <Field id="event-hours" label="ساعات الأسبوع">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="number" min="0" max="168" step="0.1" required value={hours} onChange={(e) => setHours(e.target.value)} />}</Field>}
      <Field id="event-source" label="المصدر">{(attrs) => <select {...attrs} className="field-input" value={source} onChange={(e) => setSource(e.target.value as SourceType)}>
        {sourceOptions.map((key) => <option key={key} value={key}>{sourceLabels[key]}</option>)}
      </select>}</Field>
      <Field id="event-evidence" label="درجة الإثبات">{(attrs) => <select {...attrs} className="field-input" value={evidence} onChange={(e) => setEvidence(e.target.value as EvidenceLevel)}>
        {Object.entries(evidenceLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>}</Field>
      <Field id="event-note" label="ملاحظة عن المصدر (اختياري)">{(attrs) => <textarea {...attrs} rows={2} className="field-input" value={note} maxLength={360} onChange={(e) => setNote(e.target.value)} />}</Field>
      <Button type="submit" disabled={busy || (taskKind && !task.trim())}>تأكيد</Button>
    </form>
  </Drawer>;
}
