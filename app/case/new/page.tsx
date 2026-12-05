"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Clause, Field, LedgerTable, Money, NumberValue, Sheet, SimBadge } from "@/components/ui";
import { attachmentFor } from "@/components/journey/attachments";
import { casePath, JourneyShell } from "@/components/journey/shell";
import { SARA_DEMO_START } from "@/lib/fixtures/sara";
import { useCaseStore } from "@/lib/store";
import type { Attachment, CaseFile, TrainingTrack } from "@/lib/types";

const titles = ["بيانات التدريب", "الأجر والعقد", "خطة التدريب", "الأدلة"];
const tracks: Record<TrainingTrack, string> = { office: "التدريب في مكتب محاماة", jtc_program: "برنامج مركز التدريب العدلي" };
const agreements = { written: "مكتوب", oral: "شفهي", unclear: "غير واضح", none: "لا يوجد" };
const funding = { office: "المكتب", tamheer: "تمهير", hrdf_support: "دعم صندوق تنمية الموارد البشرية" };
const splitItems = (text: string) => [...new Set(text.split(/[،,\n]/).map((item) => item.trim()).filter(Boolean))];

export default function NewCasePage() {
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState<number[]>([]);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [areas, setAreas] = useState("");
  const [track, setTrack] = useState<TrainingTrack>("office");
  const [registered, setRegistered] = useState("");
  const [contract, setContract] = useState("");
  const [contractDate, setContractDate] = useState("");
  const [registration, setRegistration] = useState("");
  const [payday, setPayday] = useState("");
  const [agreement, setAgreement] = useState<NonNullable<CaseFile["payAgreement"]>>("unclear");
  const [fundedBy, setFundedBy] = useState<NonNullable<CaseFile["fundedBy"]>>("office");
  const [plan, setPlan] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);

  function go(next: number) {
    setStep(next);
    heading.current?.focus();
  }

  function finishTask() {
    setDone((current) => [...new Set([...current, step])]);
    go(-1);
  }

  function save() {
    if (done.length !== titles.length || saving.current) return;
    saving.current = true;
    const now = new Date();
    const id = `c-${crypto.randomUUID().slice(0, 8)}`;
    useCaseStore.getState().upsertCase({
      id, traineeAlias: `${name.trim()} (افتراضي)`, track, city: city.trim(), practiceAreas: splitItems(areas),
      registeredWage: Number(registered), contractWage: Number(contract), contractDate, registrationDate: registration || undefined,
      expectedPayday: payday ? Number(payday) : undefined, payAgreement: agreement, fundedBy,
      trainingPlan: splitItems(plan), attachments, events: [], createdAt: now.toISOString(),
    });
    useCaseStore.getState().setActiveCase(id);
    router.push(casePath(id));
  }

  return <JourneyShell title="إعداد ملف جديد">
    <Sheet className="grid gap-4">
      <h2 ref={heading} tabIndex={-1} className="display text-[2rem]">{step < 0 ? "مهام الإعداد" : step === titles.length ? "راجع قبل التأكيد" : titles[step]}</h2>
      {step < 0 && <>
        <p>استخدم أسماء ومستندات افتراضية للعرض.</p>
        <ol className="divide-y divide-rule border-y border-rule">
          {titles.map((title, index) => <li key={title} className="flex items-center justify-between gap-2 py-1">
            <Button variant="text" onClick={() => go(index)}>{title}</Button>
            <span className="text-sm text-ink-2">{done.includes(index) ? "مكتمل" : "غير مكتمل"}</span>
          </li>)}
        </ol>
        <Button className="justify-self-start" onClick={() => go(titles.length)} disabled={done.length !== titles.length}>راجع قبل التأكيد</Button>
      </>}
      {step >= 0 && step < titles.length && <>
        <p className="text-sm text-ink-2">الخطوة <NumberValue value={step + 1} /> من <NumberValue value={titles.length} /> · قيد التنفيذ</p>
        <form className="grid max-w-xl gap-4" onSubmit={(e) => { e.preventDefault(); finishTask(); }}>
          {step === 0 && <>
            <Field id="alias" label="اسم مستعار للمتدرب">{(attrs) => <input {...attrs} className="field-input" required maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <Field id="track" label="مسار التدريب">{(attrs) => <select {...attrs} className="field-input" value={track} onChange={(e) => setTrack(e.target.value as TrainingTrack)}>{Object.entries(tracks).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>}</Field>
            <Field id="city" label="المدينة">{(attrs) => <input {...attrs} className="field-input" required maxLength={50} value={city} onChange={(e) => setCity(e.target.value)} />}</Field>
            <Field id="areas" label="مجالات الممارسة (اختياري)" hint="افصل بين المجالات بفاصلة.">{(attrs) => <input {...attrs} className="field-input" maxLength={180} value={areas} onChange={(e) => setAreas(e.target.value)} />}</Field>
          </>}
          {step === 1 && <>
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center gap-2"><Button variant="text" onClick={() => setRegistered(String(SARA_DEMO_START.registeredWage))}>تعبئة من التأمينات</Button><SimBadge body="المؤسسة العامة للتأمينات الاجتماعية" /></div>
              <div className="flex flex-wrap items-center gap-2"><Button variant="text" onClick={() => {
                setContract(String(SARA_DEMO_START.contractWage)); setContractDate(SARA_DEMO_START.contractDate); setAgreement("written");
              }}>تعبئة من قوى</Button><SimBadge body="وزارة الموارد البشرية والتنمية الاجتماعية" /></div>
            </div>
            <Field id="registered" label="الأجر المسجّل في التأمينات (ريال)">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="number" required min="0" step="0.01" value={registered} onChange={(e) => setRegistered(e.target.value)} />}</Field>
            <Field id="contract" label="الأجر المتفق عليه (ريال)">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="number" required min="0" step="0.01" value={contract} onChange={(e) => setContract(e.target.value)} />}</Field>
            <Field id="contract-date" label="تاريخ التعاقد">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="date" required value={contractDate} onChange={(e) => setContractDate(e.target.value)} />}</Field>
            <Field id="registration" label="تاريخ القيد (اختياري)">{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="date" value={registration} onChange={(e) => setRegistration(e.target.value)} />}</Field>
            <Field id="payday-date" label="يوم صرف الأجر (اختياري)" hint={<>يوم من <NumberValue value={1} /> إلى <NumberValue value={28} /> من الشهر.</>}>{(attrs) => <input {...attrs} className="field-input" dir="ltr" type="number" min={1} max={28} step={1} value={payday} onChange={(e) => setPayday(e.target.value)} />}</Field>
            <Field id="agreement" label="اتفاق الأجر">{(attrs) => <select {...attrs} className="field-input" value={agreement} onChange={(e) => setAgreement(e.target.value as keyof typeof agreements)}>{Object.entries(agreements).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>}</Field>
            <Field id="funding" label="جهة صرف الأجر">{(attrs) => <select {...attrs} className="field-input" value={fundedBy} onChange={(e) => setFundedBy(e.target.value as keyof typeof funding)}>{Object.entries(funding).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>}</Field>
          </>}
          {step === 2 && <Field id="plan" label="بنود خطة التدريب (اختياري)" hint="أضف بندًا في كل سطر. يمكنك المتابعة إن لم تتوفر خطة.">{(attrs) => <textarea {...attrs} className="field-input" rows={5} maxLength={1000} value={plan} onChange={(e) => setPlan(e.target.value)} />}</Field>}
          {step === 3 && <>
            <Field id="case-evidence" label="عقد أو بيان تأمينات افتراضي (اختياري)" hint="تُحفظ أسماء المستندات وبصماتها في الملف." error={error}>{(attrs) =>
              <input {...attrs} type="file" multiple accept=".pdf,.png,.jpg,.jpeg" className="field-input" disabled={reading} onChange={async (e) => {
                const files = [...(e.target.files ?? [])];
                if (!files.length) return;
                setReading(true);
                setError("");
                try {
                  const next = await Promise.all(files.map(attachmentFor));
                  setAttachments((current) => [...new Map([...current, ...next].map((a) => [a.sha256, a])).values()]);
                } catch {
                  setError("تعذّرت قراءة المستند. اختر الملف مرة أخرى.");
                } finally {
                  setReading(false);
                }
              }} />}</Field>
            {attachments.length > 0 && <ul className="grid gap-1">{attachments.map((a) => <li key={a.id} className="break-all"><bdi dir="auto">{a.name}</bdi></li>)}</ul>}
          </>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={reading || (step === 0 && (!name.trim() || !city.trim()))}>احفظ المهمة</Button>
            <Button variant="text" onClick={() => go(-1)}>إلى قائمة المهام</Button>
          </div>
        </form>
      </>}
      {step === titles.length && <>
        <Clause index={1}>بيانات الملف</Clause>
        <LedgerTable caption="مراجعة بيانات الملف">
          <tbody>{([
            ["الاسم المستعار", name.trim()], ["المسار والمدينة", `${tracks[track]} · ${city.trim()}`], ["مجالات الممارسة", splitItems(areas).join("، ")],
            ["أجر التأمينات", <Money key="registered" amount={Number(registered)} currency />], ["أجر العقد", <Money key="contract" amount={Number(contract)} currency />],
            ["تاريخ التعاقد", <bdi key="contract-date" dir="ltr">{contractDate}</bdi>], ["تاريخ القيد", registration && <bdi key="registration" dir="ltr">{registration}</bdi>],
            ["يوم الصرف", payday && <NumberValue key="payday" value={Number(payday)} />], ["اتفاق الأجر", agreements[agreement]], ["جهة الصرف", funding[fundedBy]],
            ["بنود الخطة", splitItems(plan).join("، ")], ["الأدلة", attachments.map((a) => a.name).join("، ")],
          ] as const).map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td className="break-words">{value || "—"}</td></tr>)}</tbody>
        </LedgerTable>
        <p className="text-sm text-ink-2">مصدر الرقم — البيانات التي راجعتها في الأجر والعقد.</p>
        <div className="flex flex-wrap gap-2"><Button onClick={save}>تأكيد إنشاء الملف</Button><Button variant="text" onClick={() => go(-1)}>تعديل المهام</Button></div>
      </>}
    </Sheet>
  </JourneyShell>;
}
