"use client";
import { useState } from "react";
import { Check, Send } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, SOURCE_LABEL } from "@/lib/domain/rules";
import type { PracticeArea, Trainee } from "@/lib/domain/types";
import { BrickBar, Chip, EmptyState, Explain, PageHeader } from "@/components/ui";

const AVAIL: Record<Trainee["availability"], string> = { now: "متاح الآن", within_month: "خلال شهر", training: "في التدريب" };
type Filters = { city: string; area: PracticeArea | "all"; ready: boolean; availableNow: boolean };

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold ${on ? "border-primary bg-primary-wash text-primary" : "border-line bg-surface text-ink-2"}`}>{children}</button>
  );
}

export default function RegistrySearch() {
  const account = useAccount()!;
  const { trainees, invitations, seats, invite, log } = useStore();
  const office = SUPERVISORS.find((s) => s.id === account.refId)!.officeId;
  const pool = trainees.filter((t) => t.registryVisible && t.stage === "graduate");
  const cities = [...new Set(pool.map((t) => t.city))];
  const areas = [...new Set(pool.flatMap((t) => t.interests))];
  const [f, setF] = useState<Filters>({ city: "all", area: "all", ready: false, availableNow: false });

  const results = pool.filter((t) =>
    (f.city === "all" || t.city === f.city) && (f.area === "all" || t.interests.includes(f.area)) &&
    (!f.ready || t.theoretical.progressPct >= 70) && (!f.availableNow || t.availability === "now"))
    .sort((a, b) => b.theoretical.progressPct - a.theoretical.progressPct);
  const invited = (id: string) => invitations.some((i) => i.officeId === office && i.traineeId === id);

  const send = (t: Trainee) => {
    const seat = seats.find((s) => s.officeId === office);
    const at = appNow().toISOString();
    invite({ id: `inv-${t.id}-${Date.parse(at)}`, officeId: office, traineeId: t.id, seatId: seat?.id, at, status: "sent" });
    void log({ actor: account.name, role: "office", action: "دعوة لمقابلة من السجل", refId: t.id, payload: { seat: seat?.id } });
  };

  return (
    <div>
      <PageHeader title="البحث في سجل المتدربين" purpose="خريجون أتاحوا ملفاتهم للمكاتب. ادعُ من يناسبك للمقابلة دون نشر إعلان وظيفة." />

      <div className="card flex flex-col gap-3 p-4" role="search">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-16 text-[14px] font-semibold text-ink-2">المدينة</span>
          <FilterChip on={f.city === "all"} onClick={() => setF({ ...f, city: "all" })}>الكل</FilterChip>
          {cities.map((c) => <FilterChip key={c} on={f.city === c} onClick={() => setF({ ...f, city: c })}>{c}</FilterChip>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-16 text-[14px] font-semibold text-ink-2">المجال</span>
          <FilterChip on={f.area === "all"} onClick={() => setF({ ...f, area: "all" })}>الكل</FilterChip>
          {areas.map((a) => <FilterChip key={a} on={f.area === a} onClick={() => setF({ ...f, area: a })}>{AREA_LABEL[a]}</FilterChip>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-16 text-[14px] font-semibold text-ink-2">الجاهزية</span>
          <FilterChip on={f.availableNow} onClick={() => setF({ ...f, availableNow: !f.availableNow })}>متاح الآن</FilterChip>
          <FilterChip on={f.ready} onClick={() => setF({ ...f, ready: !f.ready })}>أكمل 70% من التدريب النظري</FilterChip>
          <Explain term="الجاهزية">نسبة ما أكمله الخريج من الحد الأدنى للتدريب النظري المطلوب للرخصة، من الهيئة أو مركز التدريب العدلي.</Explain>
        </div>
      </div>

      <p className="mt-5 text-[14px] text-ink-2" aria-live="polite"><span className="num font-semibold">{results.length}</span> من <span className="num">{pool.length}</span> ملفات ظاهرة في السجل</p>

      {results.length === 0 ? <div className="mt-3"><EmptyState title="لا ملفات تطابق هذه المرشحات" body="خفّف أحد المرشحات. تُضاف ملفات جديدة كلما أتاح خريج ملفه." /></div> : (
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {results.map((t) => (
            <li key={t.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[17px] font-bold">{t.name}</p>
                  <p className="text-[14px] text-ink-2">{t.city} · {t.degree}</p>
                </div>
                <Chip tone={t.availability === "now" ? "ok" : "info"}>{AVAIL[t.availability]}</Chip>
              </div>
              <div className="mt-3">
                <p className="flex justify-between text-[13px] text-ink-2"><span>التدريب النظري</span><span className="num">{t.theoretical.progressPct}%</span></p>
                <div className="mt-1"><BrickBar done={Math.round(t.theoretical.progressPct / 10)} total={10} label={`التدريب النظري ${t.theoretical.progressPct}%`} /></div>
              </div>
              <ul className="mt-3 space-y-1 text-[14px]">
                {t.gpa && <li><span className="text-ink-3">المعدل: </span><span className="num" dir="ltr">{t.gpa}</span></li>}
                <li><span className="text-ink-3">المجالات: </span>{t.interests.map((a) => AREA_LABEL[a]).join("، ") || "—"}</li>
                <li><span className="text-ink-3">المهارات: </span>{t.skills.join("، ") || "—"}</li>
                {t.courses.map((c) => <li key={c.title}><span className="text-ink-3">دورة: </span>{c.title} ({c.done ? "مكتملة" : "جارية"}) <span className="text-[13px] text-ink-3">· المصدر: {SOURCE_LABEL[c.provider]}</span></li>)}
              </ul>
              <div className="mt-auto pt-4">
                {invited(t.id)
                  ? <Chip tone="ok"><Check size={14} aria-hidden="true" /> أُرسلت الدعوة، تصله في حسابه</Chip>
                  : <button type="button" className="btn btn-secondary border-primary text-primary" onClick={() => send(t)}><Send size={18} aria-hidden="true" /> ادعُ للمقابلة</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-[13px] text-ink-3">المصدر: سجل المتدربين في بُنيان. يظهر الملف بموافقة صاحبه فقط، ويُخفى تلقائيًا عند بدء التدريب.</p>
    </div>
  );
}
