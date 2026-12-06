"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Bookmark, BookmarkCheck, Clock, Lock, Plus, Sparkle, X } from "lucide-react";
import { differenceInCalendarDays } from "date-fns";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, dateLabel, onTimeShare, seatFit } from "@/lib/domain/rules";
import type { Seat } from "@/lib/domain/types";
import { Avatar, Chip, EmptyState, Explain, PageHeader, Section } from "@/components/ui";

export default function OpportunitiesPage() {
  const account = useAccount()!;
  const { trainees, seats, reports, matchRounds, savedSeats, toggleSavedSeat, setTraineeRanks } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const round = matchRounds[0];
  const ranks = round?.traineeRanks[t.id] ?? [];
  const saved = savedSeats[t.id] ?? [];
  const [city, setCity] = useState<string>("all");
  const cities = [...new Set(seats.filter((s) => s.state !== "draft").map((s) => s.city))];
  const live = seats.filter((s) => s.state !== "draft");
  const shown = live.filter((s) => city === "all" || s.city === city || (city === "saved" && saved.includes(s.id)))
    .map((s) => ({ s, fit: seatFit(s, t) })).sort((a, b) => b.fit.level - a.fit.level);
  const savedUnranked = saved.filter((id) => !ranks.includes(id) && seats.some((s) => s.id === id));
  const daysLeft = round ? differenceInCalendarDays(new Date(round.closesAt), new Date()) : 0;
  const canRank = t.stage === "graduate" && round?.status === "ranking";
  const result = round?.status === "matched" ? round.result?.[t.id] : undefined;

  const move = (i: number, d: -1 | 1) => { const next = [...ranks]; [next[i], next[i + d]] = [next[i + d], next[i]]; setTraineeRanks(round.id, t.id, next); };
  const toggleRank = (seatId: string) => setTraineeRanks(round.id, t.id, ranks.includes(seatId) ? ranks.filter((x) => x !== seatId) : [...ranks, seatId]);

  return (
    <div>
      <PageHeader title="فرص التدريب" purpose="مقاعد بشروط معلنة قبل المقابلة" />

      {t.stage !== "graduate" && (
        <p className="card mb-6 bg-primary-wash p-4">أنت في التدريب الآن لدى {OFFICES.find((o) => o.id === t.officeId)?.name}. يمكنك تصفّح المقاعد، ويُتاح الترتيب في دورة المطابقة للخريجين الباحثين عن مقعد.</p>
      )}

      {round && t.stage === "graduate" && (
        <section className="card relative mb-6 overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-brick" aria-labelledby="rank-h">
          <div className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="rank-h" className="text-[18px] font-bold">قائمة ترتيبك في {round.title}</h2>
                <p className="text-ink-2">{round.status === "matched" ? "أُعلنت النتائج." : <>رتّب المقاعد بحسب رغبتك الحقيقية. يُغلق الترتيب في {dateLabel(round.closesAt)}.</>}</p>
              </div>
              <div className="flex items-center gap-2">
                {round.status === "ranking" ? <Chip tone="primary" dot={false}><Clock size={14} aria-hidden="true" /> {daysLeft > 0 ? <>يُغلق خلال <span className="num" dir="ltr">{daysLeft}</span> {daysLeft > 10 ? "يومًا" : "أيام"}</> : "يُغلق اليوم"}</Chip>
                  : <Chip dot={false}><Lock size={14} aria-hidden="true" /> الترتيب مقفل</Chip>}
              <Explain term="المطابقة">ترتّب أنت المقاعد، وترتّب المكاتب المرشحين، ثم تُوزّع المقاعد بخوارزمية القبول المؤجل: لا تخسر شيئًا بترتيب رغبتك الحقيقية أولًا. تعتمدها الهيئة السعودية للتخصصات الصحية لمطابقة الأطباء.</Explain>
              </div>
            </div>
            {result !== undefined ? (
              result ? <p className="mt-4 rounded-ui bg-ok-wash p-4 font-semibold text-ok">تمت مطابقتك مع {OFFICES.find((o) => o.id === seats.find((s) => s.id === result)?.officeId)?.name}. سيتواصل معك المكتب لتوقيع العقد في قوى بالشروط المعلنة.</p>
                : <p className="mt-4 rounded-ui bg-bg p-4">لم تتم مطابقتك في هذه الدورة. يبقى ملفك في السجل للمكاتب، وتُفتح الدورة التالية بعد ثلاثة أشهر.</p>
            ) : ranks.length === 0 ? (
              <p className="mt-4 text-ink-2">لا مقاعد في ترتيبك بعد.</p>
            ) : (
              <ol className="mt-4 flex flex-col gap-2">
                {ranks.map((id, i) => {
                  const s = seats.find((x) => x.id === id)!;
                  const o = OFFICES.find((x) => x.id === s.officeId)!;
                  return (
                    <li key={id} className="flex items-center gap-3 rounded-ui border border-line p-2 ps-3">
                      <span className="num grid size-8 shrink-0 place-items-center rounded-[3px] bg-primary text-white font-bold">{i + 1}</span>
                      <span className="min-w-0 flex-1"><span className="block font-semibold">{o.name}</span><span className="text-[13px] text-ink-2">{s.city} · {s.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")}</span></span>
                      {canRank && <>
                        <button type="button" className="btn btn-quiet px-2" disabled={i === 0} aria-label={`ارفع ${o.name}`} onClick={() => move(i, -1)}><ArrowUp size={18} aria-hidden="true" /></button>
                        <button type="button" className="btn btn-quiet px-2" disabled={i === ranks.length - 1} aria-label={`أنزل ${o.name}`} onClick={() => move(i, 1)}><ArrowDown size={18} aria-hidden="true" /></button>
                        <button type="button" className="btn btn-quiet px-2 text-ink-3" aria-label={`احذف ${o.name} من الترتيب`} onClick={() => toggleRank(id)}><X size={18} aria-hidden="true" /></button>
                      </>}
                    </li>
                  );
                })}
              </ol>
            )}
            {canRank && result === undefined && (
              <div className="mt-5 border-t border-line pt-4">
                <h3 className="font-bold">من محفوظاتك</h3>
                {savedUnranked.length === 0 ? (
                  <p className="mt-1 text-[14px] text-ink-2">{saved.length === 0 ? "احفظ المقاعد التي تهمّك من القائمة أدناه، ثم رتّبها هنا." : "كل مقاعدك المحفوظة في ترتيبك."}</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-2">
                    {savedUnranked.map((id) => {
                      const s = seats.find((x) => x.id === id)!;
                      const o = OFFICES.find((x) => x.id === s.officeId)!;
                      return (
                        <li key={id} className="flex items-center gap-3 rounded-ui border border-dashed border-line p-2 ps-3">
                          <BookmarkCheck size={18} className="shrink-0 text-primary" aria-hidden="true" />
                          <span className="min-w-0 flex-1"><span className="block font-semibold">{o.name}</span><span className="text-[13px] text-ink-2">{s.city} · <span className="num" dir="ltr">{s.stipend ? s.stipend.toLocaleString("en") : 0}</span> ر.س · <span className="num" dir="ltr">{s.hoursPerWeek}</span> ساعة</span></span>
                          <button type="button" className="btn btn-secondary border-primary px-3 text-primary" onClick={() => toggleRank(id)}><Plus size={18} aria-hidden="true" /> أضف رقم <span className="num" dir="ltr">{ranks.length + 1}</span></button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {savedUnranked.length > 1 && <button type="button" className="btn btn-quiet mt-2" onClick={() => setTraineeRanks(round.id, t.id, [...ranks, ...savedUnranked])}>أضف كل المحفوظات بهذا الترتيب</button>}
              </div>
            )}
            <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-3"><Lock size={14} aria-hidden="true" /> قائمتك سرية: لا يرى أي مكتب ترتيبك. {round.status === "ranking" ? <>تُحفظ تلقائيًا، وتُعتمد كما هي عند إغلاق الترتيب في {dateLabel(round.closesAt)}.</> : "اعتُمدت قائمتك ولا تتغير."}</p>
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="تصفية المقاعد">
        {["all", ...(saved.length ? ["saved"] : []), ...cities].map((c) => (
          <button key={c} type="button" aria-pressed={city === c} onClick={() => setCity(c)}
            className="pick">
            {c === "all" ? "كل المدن" : c === "saved" ? <>المحفوظة (<span className="num" dir="ltr">{saved.length}</span>)</> : c}
          </button>
        ))}
      </div>

      <Section title={`${shown.length} مقاعد منشورة`} hint="شروط كل مقعد منشورة كما اعتمدها المكتب، ومصدر الحقائق ظاهر.">
        {shown.length === 0 ? <EmptyState title="لا مقاعد في هذه المدينة الآن" body="تُنشر المقاعد قبل كل دورة مطابقة. فعّل ظهور ملفك في السجل لتصلك دعوات المكاتب." /> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {shown.map(({ s, fit }) => <SeatCard key={s.id} seat={s} fit={fit} saved={saved.includes(s.id)} ranked={ranks.includes(s.id)} canRank={canRank}
              onSave={() => toggleSavedSeat(t.id, s.id)} onRank={() => toggleRank(s.id)} share={onTimeShare(s.officeId, trainees, reports)} />)}
          </ul>
        )}
      </Section>
    </div>
  );
}

function SeatCard({ seat, fit, saved, ranked, canRank, onSave, onRank, share }: { seat: Seat; fit: ReturnType<typeof seatFit>; saved: boolean; ranked: boolean; canRank: boolean; onSave: () => void; onRank: () => void; share: number | null }) {
  const office = OFFICES.find((o) => o.id === seat.officeId)!;
  const sup = SUPERVISORS.find((s) => s.id === seat.supervisorId)!;
  const plan = PLANS.find((p) => p.id === seat.planId)!;
  return (
    <li className={`card flex flex-col overflow-hidden ${ranked ? "ring-2 ring-primary/40" : ""}`}>
      {fit.level >= 2 && <p className="flex items-center gap-1.5 bg-primary-wash px-4 py-1.5 text-[12.5px] font-semibold text-primary"><Sparkle size={13} aria-hidden="true" /> يناسبك: {fit.reasons.slice(0, 2).join(" · ")}</p>}
      <div className="flex flex-col p-4 pb-0">
      <div className="flex items-start gap-3">
        <Avatar name={office.name.replace("مكتب ", "").replace("شركة ", "")} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-bold leading-snug">{seat.title ?? office.name}</p>
          <p className="text-[13.5px] text-ink-2">{seat.title ? `${office.name} · ` : ""}{seat.city} · {seat.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")}</p>
        </div>
        {office.badge && <Chip tone="ok">معتمد</Chip>}
      </div>
      {seat.description && <p className="mt-3 text-[13.5px] text-ink-2">{seat.description}</p>}
      <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-ui bg-line text-[14px] [&>div]:bg-sand [&>div]:p-3">
        <div><dt className="text-ink-3">المكافأة الشهرية</dt><dd className="num font-bold">{seat.stipend ? `${seat.stipend.toLocaleString("en")} ر.س` : "بدون مكافأة"}</dd></div>
        <div><dt className="text-ink-3">الساعات أسبوعيًا</dt><dd className="num font-bold">{seat.hoursPerWeek}</dd></div>
        <div><dt className="text-ink-3">المقاعد</dt><dd className="num font-bold">{seat.openings}</dd></div>
      </dl>
      <ul className="mt-3 space-y-1 text-[14px]">
        <li><span className="text-ink-3">المشرف: </span>{sup.name} · <span className="num">{sup.yearsPractice}</span> {sup.yearsPractice > 10 ? "سنة" : "سنوات"} ممارسة</li>
        <li><span className="text-ink-3">الخطة: </span>{plan.title}</li>
        {(() => {
          const y1 = plan.items.filter((i) => i.year === 1 && i.caseType);
          const own = y1.filter((i) => office.practiceAreas.includes(i.caseType!));
          const rest = y1.filter((i) => !office.practiceAreas.includes(i.caseType!));
          return <li><span className="text-ink-3">السنة الأولى: </span>يغطي المكتب <span className="num">{own.length}</span> من <span className="num">{y1.length}</span> أنواع{rest.length > 0 && <>، و{rest.map((i) => AREA_LABEL[i.caseType!]).join(" و")} بتدريب تكميلي تسنده الهيئة</>}</li>;
        })()}
        <li><span className="text-ink-3">تخصص السنة الثانية لديه: </span>{office.practiceAreas.filter((a) => a !== "general").map((a) => AREA_LABEL[a]).join("، ")}</li>
        <li><span className="text-ink-3">المتطلبات: </span>{seat.requirements.join("، ")}</li>
        {!!seat.preferredSkills?.length && <li><span className="text-ink-3">مهارات مفضّلة: </span>{seat.preferredSkills.join("، ")}</li>}
        {share !== null && <li><span className="text-ink-3">التزام المكتب: </span><span className="num">{share}%</span> من تقارير متدربيه أُرسلت في موعدها <span className="text-[13px] text-ink-3">(المصدر: مِراس)</span></li>}
      </ul>
      <p className="mt-2 text-[13px] text-ink-3">نُشرت الشروط في {dateLabel(seat.publishedAt)} · لا تتغير بعد المطابقة</p>
      {!!seat.revisions?.length && <p className="mt-1 rounded-ui bg-warn-wash px-2.5 py-1.5 text-[12.5px] text-warn">عُدّلت الشروط {dateLabel(seat.revisions.at(-1)!.at)}: {seat.revisions.at(-1)!.change}</p>}
      </div>
      <div className="mt-auto flex flex-wrap gap-2 p-4">
        {canRank && (
          <button type="button" className={`btn ${ranked ? "btn-secondary" : "btn-primary"}`} aria-pressed={ranked} onClick={onRank}>
            {ranked ? <>في ترتيبك <X size={16} aria-hidden="true" /></> : <><Plus size={18} aria-hidden="true" /> أضف إلى ترتيبي</>}
          </button>
        )}
        <button type="button" className="btn btn-quiet" aria-pressed={saved} onClick={onSave}>
          {saved ? <><BookmarkCheck size={18} aria-hidden="true" /> محفوظ</> : <><Bookmark size={18} aria-hidden="true" /> احفظ</>}
        </button>
      </div>
    </li>
  );
}
