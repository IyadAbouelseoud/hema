"use client";

import { useState } from "react";
import { Button, Clause, DocRef, EmptyState, Field, Sheet, Skeleton } from "@/components/ui";
import { activeCaseKey, JourneyShell, useJourneyReady } from "@/components/journey/shell";
import { ACTOR_BY_ROLE, usePlatformStore } from "@/lib/platform-store";
import { useCaseStore } from "@/lib/store";
import type { TicketStatus } from "@/lib/types";

const FAQ = [
  { title: "كيف أرفق مستندًا؟", match: /^(كيف\s+)?(أرفق|ارفق|أرفع|ارفع|أضيف|اضيف)\s+(مستند[ًاا]*|صورة|دليل[ًاا]*|إيصال[ًاا]*|كشف الحساب)[؟?]?$/u,
    answer: "افتح «سجل الوقائع»، ثم اختر «إضافة واقعة» وأرفق صورة افتراضية. راجع الحقول واضغط «تأكيد» لحفظ الواقعة وبصمة الصورة." },
  { title: "كيف أسجّل الحضور؟", match: /^(كيف\s+)?(أسجّل|أسجل|اسجل)\s+الحضور[؟?]?$/u,
    answer: "افتح «اليوم» واختر «سجّل حضورك» للتحقق من نطاق المكتب أو «تسجيل يدوي» لإقرار الحضور بنفسك." },
  { title: "كيف أنزّل ملف الوقائع؟", match: /^(كيف\s+)?(أنزّل|أنزل|انزل|أحمّل|احمل|أطبع|اطبع)\s+(ملف الوقائع|الملف)[؟?]?$/u,
    answer: "افتح «ملف الوقائع» من سجل ملفك. اختر تنزيل نسخة البيانات أو طباعة الملف." },
];

const sensitive = /خاف|خوف|انتقام|تهديد|هدد|فصل|طرد|أجر|اجر|راتب|مالي|مال\b|مبلغ|ريال|خصم|حسم|قانون|محاماة|استشارة|نظامي|حق[يو]|salary|wage|money|legal|fear|retaliat|threat/iu;
const statuses: Record<TicketStatus, string> = { open: "مفتوح", pending_user: "بانتظار ردك", escalated: "لدى موظف مختص", resolved: "مُغلق" };

export default function HelpPage() {
  const ready = useJourneyReady();
  const c = useCaseStore((s) => s.cases[activeCaseKey(s)]);
  const alias = c?.traineeAlias ?? ACTOR_BY_ROLE.trainee;
  const tickets = usePlatformStore((s) => s.tickets);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [handoff, setHandoff] = useState("");
  const [opened, setOpened] = useState<string>();
  const [error, setError] = useState("");

  function ask() {
    const text = question.trim();
    if (!text) return;
    setError("");
    setOpened(undefined);
    const faq = !sensitive.test(text) && FAQ.find((item) => item.title === text || item.match.test(text));
    setHandoff(faq ? "" : text);
    setAnswer(faq ? faq.answer : "");
  }

  function openTicket() {
    if (!handoff || opened) return;
    const result = usePlatformStore.getState().openTicket({
      fromAlias: alias,
      role: "trainee",
      subjectAr: "سؤال من صفحة المساعدة",
      priority: sensitive.test(handoff) ? "high" : "normal",
      textAr: handoff,
    });
    if (!result.ok) {
      setError(result.errorAr);
      return;
    }
    setOpened(result.id);
    setHandoff("");
    setQuestion("");
  }

  return <JourneyShell title="كيف نساعدك؟" quickExit caseFile={ready ? c : undefined}>
    {!ready ? <Skeleton /> : <>
      <Sheet className="grid gap-4">
        <Clause index={1}>أسئلة شائعة</Clause>
        <div className="divide-y divide-rule border-y border-rule">
          {FAQ.map((item) => <details key={item.title} className="py-1">
            <summary className="min-h-11 cursor-pointer py-2 font-medium">{item.title}</summary>
            <p className="pb-3">{item.answer}</p>
          </details>)}
        </div>
        <form className="grid max-w-xl gap-3" onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <Field id="help-question" label="اكتب سؤالك" hint="استخدم بيانات افتراضية عند تجربة الدعم." error={error}>{(attrs) =>
            <textarea {...attrs} className="field-input" rows={3} value={question} required maxLength={1200} onChange={(e) => {
              setQuestion(e.target.value); setAnswer(""); setHandoff(""); setOpened(undefined); setError("");
            }} />}</Field>
          <Button type="submit" className="justify-self-start" disabled={!question.trim()}>اعرض جواب المساعدة</Button>
        </form>
        {answer && <p role="status" className="border border-rule bg-paper p-3">{answer}</p>}
        {handoff && <div className="grid gap-2 border border-rule bg-paper p-3">
          <p role="status" className="font-semibold">سنحوّلك لموظف مختص</p>
          <p>يمكنك حفظ سؤالك ليظهر لموظف الدعم في المنصة التجريبية.</p>
          <Button className="justify-self-start" onClick={openTicket}>تأكيد فتح طلب دعم</Button>
        </div>}
        {opened && <p role="status">فُتح طلب الدعم · <DocRef label="الطلب" index={opened} /></p>}
      </Sheet>
      <Sheet className="grid gap-3">
        <Clause index={2}>طلبات الدعم</Clause>
        {tickets.some((t) => t.fromAlias === alias) ? <ul className="divide-y divide-rule">
          {tickets.filter((t) => t.fromAlias === alias).map((t) => <li key={t.id} className="grid gap-2 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <strong>{t.subjectAr}</strong><DocRef label="الطلب" index={t.id} /><span className="tag border-rule bg-paper">{statuses[t.status]}</span>
            </div>
            <details><summary className="min-h-11 w-fit cursor-pointer py-2 text-diwan underline">عرض المحادثة</summary>
              <ul className="grid gap-2">{t.messages.map((m, index) => <li key={`${m.at}-${index}`} className="border-b border-rule pb-2">
                <strong>{m.by}</strong><p className="whitespace-pre-wrap break-words">{m.textAr}</p>
              </li>)}</ul>
            </details>
          </li>)}
        </ul> : <EmptyState title="لا توجد طلبات دعم">اكتب سؤالك أعلاه إذا احتجت للمساعدة.</EmptyState>}
      </Sheet>
    </>}
  </JourneyShell>;
}
