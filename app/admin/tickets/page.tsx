"use client";
import { useId, useState } from "react";
import type { SupportTicket } from "@/lib/types";
import { Button, Clause, DualDate, EmptyState, Field, LedgerTable, NumberValue, Sheet } from "@/components/ui";
import { PRIORITY_AR, PRIORITY_RANK, TICKET_STATUS_AR, ROLE_AR, fmtDateTime, useNow } from "@/components/console/data";
import { ActionError, ConsoleTitle, SlaChip } from "@/components/console/shell";
import { usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. Support desk (blueprint-v2 §4.5, research Q6): priority SLAs, fear/retaliation pinned first,
// AI drafts are suggestions a human edits or approves before anything is sent.

const FEAR = /أخاف|خوف|انتقام|يوقفون|تهديد|يعرف إني|يعرف اني|فصل/;
const isFearTicket = (t: SupportTicket) => t.messages.some((m) => m.role === "trainee" && FEAR.test(m.textAr)) || FEAR.test(t.subjectAr);

const MACROS = [
  { id: "m-anon", label: "الاسم محجوب", textAr: "اسمك محجوب عن المكتب افتراضيًا، ولا يظهر إلا إذا وافقت أنت. أي فتح للاسم داخل المنصة يُسجَّل بسببه في سجل لا يمكن تعديله." },
  { id: "m-attach", label: "إرفاق مستند", textAr: "من «سجل الوقائع» اختر «إضافة واقعة» ثم «إرفاق مستند». يقترح النظام المبلغ والتاريخ، ولا يُحفظ شيء حتى تؤكده بنفسك." },
  { id: "m-sla", label: "موعد الرد", textAr: "استلمنا طلبك، وسيرد عليك موظف مختص خلال المهلة الظاهرة في طلبك. لن يُرسل شيء لأي جهة دون قرارك." },
];

/** Rules-based draft (no key needed). Marked «مسودة آلية»; a human must edit or approve it. */
function draftFor(t: SupportTicket) {
  if (isFearTicket(t)) return `${MACROS[0].textAr} إن شعرت بأي ضغط بعد تقديم الشكوى فأخبرنا هنا، وسيتابع موظف مختص معك شخصيًا.`;
  if (/أرفع|أرفق|كشف/.test(t.messages.map((m) => m.textAr).join(" "))) return MACROS[1].textAr;
  return MACROS[2].textAr;
}

export default function TicketsDesk() {
  const now = useNow();
  const tickets = usePlatformStore((s) => s.tickets);
  const sorted = [...tickets].sort((a, b) =>
    Number(b.status !== "resolved") - Number(a.status !== "resolved")
    || Number(isFearTicket(b)) - Number(isFearTicket(a))
    || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    || a.slaDueAt.localeCompare(b.slaDueAt));
  const [selected, setSelected] = useState(sorted[0]?.id);
  const current = tickets.find((t) => t.id === selected);

  return (
    <>
      <ConsoleTitle
        docket={[{ label: "القائمة", value: "طلبات الدعم" }, { label: "التاريخ", value: <DualDate date={now} /> }, { label: "مفتوحة", value: <NumberValue value={tickets.filter((t) => t.status !== "resolved").length} /> }]}
        title="مكتب الدعم"
        lede="المساعد الآلي يقترح مسودة فقط. لا يصل للمتدرب إلا ما يكتبه أو يعتمده موظف. مخاوف الانتقام في الأعلى دائمًا." />
      <div className="grid gap-8 lg:grid-cols-[3fr_4fr]">
        <section aria-label="قائمة الطلبات">
          <Clause index={1} className="mb-3">الطلبات</Clause>
          <LedgerTable caption="طلبات الدعم">
            <thead><tr><th scope="col">الموضوع</th><th scope="col">الأولوية</th><th scope="col">المهلة</th><th scope="col">الحالة</th></tr></thead>
            <tbody>
              {sorted.map((t) => (
                <tr key={t.id} className={t.id === selected ? "bg-green-wash" : ""}>
                  <td>
                    <button type="button" className="control-text min-h-11 text-start" aria-current={t.id === selected ? "true" : undefined} onClick={() => setSelected(t.id)}>{t.subjectAr}</button>
                    {isFearTicket(t) && <span className="tag mt-1 border-zone-red/40 bg-sheet text-zone-red">■ مخاوف انتقام — تُقدَّم</span>}
                  </td>
                  <td>{PRIORITY_AR[t.priority]}</td>
                  <td>{t.status === "resolved" ? "—" : <SlaChip dueAt={t.slaDueAt} now={now} label="مهلة الرد" />}</td>
                  <td>{TICKET_STATUS_AR[t.status]}</td>
                </tr>
              ))}
            </tbody>
          </LedgerTable>
        </section>
        <section aria-label="المحادثة">
          <Clause index={2} className="mb-3">المحادثة</Clause>
          {current ? <Thread key={current.id} t={current} /> : <EmptyState title="اختر طلبًا من القائمة" />}
        </section>
      </div>
    </>
  );
}

function Thread({ t }: { t: SupportTicket }) {
  const { replyTicket, setTicketStatus } = usePlatformStore.getState();
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<string>();
  const [source, setSource] = useState<{ fromAiDraft?: boolean; macroId?: string }>({});
  const [error, setError] = useState<string>();
  const errId = useId();
  const humanAfter = (i: number) => t.messages.slice(i + 1).some((m) => m.role === "admin");

  const send = () => {
    const r = replyTicket(t.id, text, { ...source, edited: source.fromAiDraft ? text.trim() !== draft?.trim() : undefined });
    if (!r.ok) return setError(r.errorAr);
    setError(undefined); setText(""); setDraft(undefined); setSource({});
  };

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-2">{t.fromAlias} · {ROLE_AR[t.role]} · <bdi dir="ltr" className="font-mono">{t.id}</bdi>{t.linkedComplaintId && <> · مرتبط بالشكوى <bdi dir="ltr" className="font-mono">{t.linkedComplaintId}</bdi></>}</p>
      <ol className="grid gap-3">
        {t.messages.map((m, i) => (
          <li key={i} className={`border border-rule p-3 ${m.role === "trainee" ? "bg-sheet" : m.aiDraft ? "border-dashed" : "bg-green-wash"}`}>
            <p className="text-sm text-ink-2">
              <b className="text-ink">{m.by}</b> · {fmtDateTime(m.at)}
              {m.aiDraft && <span className="ms-2 tag border-dashed border-ink-2">مسودة آلية{humanAfter(i) ? " — راجعها موظف" : " — لم يعتمدها إنسان"}</span>}
            </p>
            <p className="mt-1">{m.textAr}</p>
          </li>
        ))}
      </ol>
      {t.status !== "resolved" && (
        <Sheet className="grid gap-3 p-4">
          {draft === undefined ? (
            <Button variant="secondary" className="justify-self-start" onClick={() => { const d = draftFor(t); setDraft(d); }}>اقترح مسودة آلية</Button>
          ) : (
            <div className="border border-dashed border-ink-2 p-3">
              <p className="text-sm font-medium">مسودة آلية — من قاعدة الردود، لا تُرسل قبل مراجعتك</p>
              <p className="mt-1">{draft}</p>
              <Button variant="text" className="min-h-9 px-0" onClick={() => { setText(draft); setSource({ fromAiDraft: true }); }}>انقلها إلى الرد لأراجعها</Button>
            </div>
          )}
          <div className="flex flex-wrap gap-2" aria-label="ردود جاهزة">
            {MACROS.map((m) => <Button key={m.id} variant="text" className="min-h-9 px-1" onClick={() => { setText(m.textAr); setSource({ macroId: m.id }); }}>رد جاهز: {m.label}</Button>)}
          </div>
          <Field id={`reply-${t.id}`} label="ردّك" hint="ما تكتبه هنا يصل للمستخدم باسمك.">
            {(a) => <textarea {...a} rows={4} className="field-input" value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          <ActionError id={errId} message={error} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={send}>{source.fromAiDraft && text.trim() === draft?.trim() ? "اعتمد المسودة وأرسل" : "أرسل الرد"}</Button>
            {t.status !== "escalated" && <Button variant="secondary" onClick={() => setTicketStatus(t.id, "escalated")}>صعّد لموظف مختص</Button>}
            <Button variant="text" onClick={() => setTicketStatus(t.id, "resolved")}>أغلق الطلب</Button>
          </div>
        </Sheet>
      )}
      {t.status === "resolved" && <Button variant="text" className="justify-self-start" onClick={() => setTicketStatus(t.id, "open")}>أعد فتح الطلب</Button>}
    </div>
  );
}
