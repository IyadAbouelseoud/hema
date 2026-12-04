"use client";

import { useEffect, useState } from "react";
import { Button, DocRef, Drawer, EmptyState, EvidenceChip, Field, Icon, LedgerTable, Money, Seal, SeverityTag, Sheet, SimBadge, Skeleton, StepHeader, ZoneBadge } from "@/components/ui";
import { sha256Hex } from "@/lib/crypto/hash";

export default function UiPage() {
  const [open, setOpen] = useState(false);
  const [verified, setVerified] = useState<boolean>();

  useEffect(() => {
    sha256Hex("نموذج افتراضي").then(
      (hash) => setVerified(hash === "02661f8fbd9c25674b0b6d715272bc3342a057b6c4866259106dd5f7ebe350f3"),
      () => setVerified(false),
    );
  }, []);

  return (
    <main className="page-gutter grid max-w-4xl gap-6 py-8">
      <StepHeader step={2} total={4} title="مراجعة مكوّنات واجهة إنصاف" />
      <Sheet aria-label="الأزرار والحقول" className="grid gap-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setOpen(true)}>افتح اللوحة</Button>
          <Button variant="secondary" onClick={() => setOpen(true)}>راجع الوقائع</Button>
          <Button variant="text" onClick={() => setOpen(true)}>اعرض التفاصيل</Button>
          <Button disabled>جارٍ الحفظ</Button>
        </div>
        <Field id="empty" label="اسم المتدرب" hint="استخدم اسمًا افتراضيًا">
          {(attributes) => <input className="field-input" {...attributes} />}
        </Field>
        <Field id="filled" label="الأجر المسجّل" hint="بالريال السعودي">
          {(attributes) => <input className="field-input" defaultValue="4000" dir="ltr" inputMode="decimal" {...attributes} />}
        </Field>
        <Field id="error" label="تاريخ القيد" hint="اختر التاريخ من التقويم" error="أضف تاريخ القيد أو اتركه فارغًا.">
          {(attributes) => <input className="field-input" type="date" {...attributes} />}
        </Field>
      </Sheet>
      <Sheet aria-label="الحالات" className="grid gap-4">
        <div className="flex flex-wrap gap-2">
          {(["documented", "message", "circumstantial", "statement"] as const).map((level) => <EvidenceChip key={level} level={level} />)}
          {(["info", "warn", "high"] as const).map((severity) => <SeverityTag key={severity} severity={severity} />)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ZoneBadge zone="green" score={82} />
          <ZoneBadge zone="yellow" score={51} provisional />
          <ZoneBadge zone="red" score={38} />
          <SimBadge body="هيئة الحكومة الرقمية" />
        </div>
        <p className="text-sm text-ink-2">مصدر الأرقام — قيم افتراضية لمراجعة الواجهة</p>
        {verified === undefined && <Skeleton label="جارٍ التحقق من بصمة النموذج" rows={1} />}
        {verified === true && <p className="flex items-center gap-2 text-green-ink"><Seal /> بصمة النموذج مطابقة</p>}
        {verified === false && <p className="flex items-center gap-2 text-zone-red"><Icon name="alert" /> تعذّر التحقق من بصمة النموذج. أعد تحميل الصفحة.</p>}
      </Sheet>
      <Sheet aria-label="سجل الوقائع" className="grid gap-4">
        <EmptyState title="لم تُضف وقائع بعد" action={<Button variant="text" onClick={() => setOpen(true)}>أضف واقعة</Button>} />
        <Skeleton label="جارٍ تحميل الوقائع" />
        <p className="flex items-center gap-2 text-zone-red"><Icon name="alert" /> تعذّر عرض السجل. افتح اللوحة للمراجعة.</p>
        <LedgerTable caption="سجل الوقائع">
          <thead className="bg-paper"><tr><th scope="col">الواقعة</th><th scope="col">المبلغ</th><th scope="col">الدليل</th></tr></thead>
          <tbody><tr><td><DocRef index={7} /></td><td><Money amount={4000} currency /><span className="block text-sm text-ink-2">مصدر الرقم — كشف نموذجي</span></td><td><EvidenceChip level="documented" /></td></tr></tbody>
        </LedgerTable>
      </Sheet>
      <Drawer open={open} onClose={() => setOpen(false)} title="مراجعة الواقعة">
        <p className="mb-4">استعرض تفاصيل الواقعة قبل تأكيدها.</p>
        <Button onClick={() => setOpen(false)}>تمّت المراجعة</Button>
      </Drawer>
    </main>
  );
}
