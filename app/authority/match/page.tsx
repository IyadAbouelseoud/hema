"use client";
import { useMemo } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { OFFICES } from "@/lib/data/seed";
import { AREA_LABEL, dateLabel } from "@/lib/domain/rules";
import { deferredAcceptance, isStable, type MatchInput } from "@/lib/domain/match";
import { Chip, Explain, PageHeader, Section, Stat } from "@/components/ui";

export default function MatchRoundPage() {
  const account = useAccount()!;
  const { matchRounds, seats, trainees, setMatchResult, log } = useStore();
  const round = matchRounds[0];
  const input: MatchInput = useMemo(() => ({
    traineeRanks: round.traineeRanks, seatRanks: round.seatRanks,
    capacity: Object.fromEntries(seats.map((s) => [s.id, s.openings])),
  }), [round, seats]);
  const run = useMemo(() => deferredAcceptance(input), [input]);
  const matched = round.status === "matched" && round.result;
  const result = matched ? round.result! : null;

  const name = (id: string) => trainees.find((t) => t.id === id)?.name ?? id;
  const seatName = (id: string) => { const s = seats.find((x) => x.id === id); const o = OFFICES.find((x) => x.id === s?.officeId); return s ? `${o?.name} (${s.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")})` : id; };
  const applicants = Object.keys(round.traineeRanks).length;
  const capacity = seats.reduce((a, s) => a + s.openings, 0);

  const execute = () => {
    setMatchResult(round.id, run.result);
    void log({ actor: account.name, role: "authority", action: "تشغيل دورة المطابقة واعتماد النتائج", refId: round.id, payload: run.result });
  };

  return (
    <div>
      <PageHeader title={round.title} purpose="توزيع المقاعد على الخريجين بقوائم ترتيب سرية وخوارزمية القبول المؤجل. الشروط المعلنة للمقاعد لا تتغير بعد النتائج."
        action={!matched ? <button type="button" className="btn btn-primary" onClick={execute}>شغّل المطابقة واعتمد النتائج</button> : undefined} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="خريجون رتّبوا المقاعد" value={applicants} source="قوائم سرية · المصدر: بُنيان" />
        <Stat label="مقاعد منشورة" value={capacity} source={`في ${seats.length} مكاتب · شروط منشورة`} />
        <Stat label="يُغلق الترتيب" value={<span className="text-[22px]">{dateLabel(round.closesAt)}</span>} source={`فُتحت الدورة ${dateLabel(round.opensAt)}`} />
      </div>

      {!matched && (
        <p className="card mt-6 flex items-start gap-3 p-4 text-ink-2"><Lock size={18} className="mt-1 shrink-0" aria-hidden="true" />
          قوائم الترتيب سرية: لا يرى المكتب ترتيب الخريج لمقعده، ولا يرى الخريج ترتيب المكتب له. عند التشغيل تُعرض النتيجة لكل طرف فقط.</p>
      )}

      {result && (
        <Section title="النتائج" hint="أُرسلت لكل خريج ولكل مكتب. يوقَّع العقد في قوى بالشروط المعلنة.">
          <p className="mb-3 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><ShieldCheck size={18} aria-hidden="true" />
            {isStable(input, result) ? "النتيجة مستقرة: لا يوجد خريج ومكتب يفضّل كل منهما الآخر على ما حصل عليه." : "تنبيه: النتيجة غير مستقرة، راجع القوائم."}</p>
          <ul className="card divide-y divide-line">
            {Object.entries(result).map(([t, s]) => (
              <li key={t} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <span className="font-semibold">{name(t)}</span>
                {s ? <span className="flex items-center gap-2">{seatName(s)} <Chip tone="ok">مطابَق</Chip></span> : <Chip>لم يُطابق، يبقى في السجل</Chip>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={result ? "كيف وصلت الخوارزمية إلى النتيجة" : "ماذا سيحدث عند التشغيل"}
        action={<Explain term="القبول المؤجل">يتقدّم كل خريج لأعلى مقعد في قائمته. يحتفظ المكتب مبدئيًا بأفضل من تقدّم إليه بحسب ترتيبه، ويعود الآخرون لخيارهم التالي. تتكرر الجولة حتى يستقر التوزيع. ترتيب رغبتك الحقيقية هو دائمًا الأفضل لك.</Explain>}>
        <ol className="card divide-y divide-line">
          {run.steps.map((st, i) => (
            <li key={i} className="flex gap-3 p-3 text-[14px]">
              <span className="num w-6 shrink-0 text-ink-3">{i + 1}</span>
              <span>
                تقدّم <b>{name(st.traineeId)}</b> إلى {seatName(st.seatId)}: {st.accepted
                  ? <>احتفظ به المكتب مبدئيًا{st.displaced && <>، وعاد <b>{name(st.displaced)}</b> إلى خياره التالي لأن المكتب رتّبه أدنى</>}.</>
                  : <>لم يُقبل لأن المقعد ممتلئ بمن رتّبه المكتب أعلى، أو لم يرتّبه المكتب.</>}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[13px] text-ink-3">الطريقة نفسها تعتمدها الهيئة السعودية للتخصصات الصحية في مطابقة البورد السعودي (Gale–Shapley).</p>
      </Section>
    </div>
  );
}
