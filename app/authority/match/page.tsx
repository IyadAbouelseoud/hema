"use client";
import { useMemo, useState } from "react";
import { CapacityMap } from "@/components/capacity-map";
import { Lock, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAccount } from "@/lib/session";
import { OFFICES } from "@/lib/data/seed";
import { AREA_LABEL, dateLabel } from "@/lib/domain/rules";
import { deferredAcceptance, isStable, type MatchInput } from "@/lib/domain/match";
import { Chip, Explain, PageHeader, Section, Stat } from "@/components/ui";

export default function SeatsAndCapacity() {
  const [tab, setTab] = useState<"map" | "round">("map");
  return (
    <div>
      <PageHeader title="المقاعد والطاقة الاستيعابية" purpose="أين الخريجون، وأين المقاعد، وأين الطاقة التي لم تُعلن" />
      <div className="tabs mb-5" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "map"} onClick={() => setTab("map")}>خريطة الطاقة الاستيعابية</button>
        <button type="button" role="tab" aria-selected={tab === "round"} onClick={() => setTab("round")}>دورة المطابقة</button>
      </div>
      {tab === "map" ? <CapacityMap /> : <MatchRound />}
    </div>
  );
}

function MatchRound() {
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

  const [played, setPlayed] = useState<number | null>(null);
  const execute = () => {
    // Replay the proposals one by one so the room can follow the algorithm, then publish the result.
    setPlayed(0);
    let i = 0;
    const id = setInterval(() => {
      i++;
      setPlayed(i);
      if (i >= run.steps.length) {
        clearInterval(id);
        setMatchResult(round.id, run.result);
        void log({ actor: account.name, role: "authority", action: "تشغيل دورة المطابقة واعتماد النتائج", refId: round.id, payload: run.result });
      }
    }, 650);
  };
  const shownSteps = played === null ? run.steps : run.steps.slice(0, played);
  // Who each seat holds after the shown steps.
  const held: Record<string, string[]> = {};
  for (const st of shownSteps) {
    if (!st.accepted) continue;
    held[st.seatId] = [...(held[st.seatId] ?? []).filter((x) => x !== st.displaced), st.traineeId];
  }
  const live = seats.filter((x) => x.state !== "draft" && Object.values(round.traineeRanks).some((l) => l.includes(x.id)));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p><span className="text-[17px] font-bold">{round.title}</span> <span className="text-[13px] text-ink-3">· قوائم ترتيب سرية · خوارزمية القبول المؤجل</span></p>
        {!matched && <button type="button" className="btn btn-accent" onClick={execute} disabled={played !== null}>شغّل المطابقة واعتمد النتائج</button>}
      </div>

      {(played !== null || matched) && (
        <ul className="mb-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-live="polite">
          {live.map((x) => {
            const o = OFFICES.find((y) => y.id === x.officeId)!;
            const h = matched ? Object.entries(result!).filter(([, v]) => v === x.id).map(([k]) => k) : held[x.id] ?? [];
            const last = played !== null && shownSteps.at(-1)?.seatId === x.id;
            return (
              <li key={x.id} className={`card p-3 transition-shadow ${last ? "ring-2 ring-brick" : ""}`}>
                <p className="truncate text-[13px] font-bold">{o.name}</p>
                <p className="text-[11.5px] text-ink-3">{x.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")} · <span className="num">{x.openings}</span> مقعد</p>
                <ul className="mt-2 space-y-1">
                  {Array.from({ length: x.openings }, (_, k) => (
                    <li key={k} className={`flex min-h-8 items-center rounded-ui px-2 text-[13px] ${h[k] ? "rise bg-primary-wash font-semibold text-primary" : "border border-dashed border-line text-ink-3"}`}>{h[k] ? name(h[k]) : "شاغر"}</li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}

      <div className="kpis" style={{ "--n": 3 } as React.CSSProperties}>
        <Stat label="خريجون رتّبوا المقاعد" value={applicants} source="قوائم سرية · المصدر: مِراس" />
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
          {shownSteps.map((st, i) => (
            <li key={i} className={`flex gap-3 p-3 text-[14px] ${played !== null && i === shownSteps.length - 1 ? "rise bg-brick-wash/50" : ""}`}>
              <span className="num w-6 shrink-0 text-ink-3">{i + 1}</span>
              <span>
                تقدّم <b>{name(st.traineeId)}</b> إلى {seatName(st.seatId)}: {st.accepted
                  ? <>احتفظ به المكتب مبدئيًا{st.displaced && <>، وعاد <b>{name(st.displaced)}</b> إلى خياره التالي لأن المكتب رتّبه أدنى</>}.</>
                  : <>لم يُقبل لأن المقعد ممتلئ بمن رتّبه المكتب أعلى، أو لم يرتّبه المكتب.</>}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[13px] text-ink-3">الطريقة المعتمدة في مطابقة البورد السعودي (Gale–Shapley).</p>
      </Section>
    </div>
  );
}
