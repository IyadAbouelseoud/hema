"use client";
// Capacity map: one tile per region, placed roughly where the region sits (west on the left, as on any map).
// Tiles instead of borders so Riyadh and Al-Bahah get the same room to show their numbers.
import { useMemo, useState } from "react";
import { Check, Megaphone } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, REGIONS, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, dateLabel, freeSlots } from "@/lib/domain/rules";
import type { PracticeArea } from "@/lib/domain/types";

type Metric = "ratio" | "hidden" | "seats";
const METRIC: Record<Metric, { label: string; hint: string }> = {
  ratio: { label: "خريجون لكل مقعد", hint: "كلما زاد الرقم، اشتدت المنافسة على المقعد" },
  hidden: { label: "طاقة غير معلنة", hint: "أماكن شاغرة لدى المشرفين لم تُنشر لها مقاعد" },
  seats: { label: "المقاعد المنشورة", hint: "مقاعد بشروط معلنة في الدورة الحالية" },
};
// Sequential ramps, light to dark. Ratio and hidden capacity use brick (attention); seats use green.
const RAMP = { brick: ["#F6EBE1", "#EFCFB6", "#E0A47E", "#C4733F", "#A6532A"], green: ["#E3F0EA", "#B9DCCB", "#7FBEA0", "#3F9572", "#0A5C45"] };

export function CapacityMap() {
  const account = useAccount()!;
  const { seats, trainees, seatCalls, addSeatCall, log } = useStore();
  const [metric, setMetric] = useState<Metric>("ratio");
  const [sel, setSel] = useState("makkah");

  // Base figures for offices not listed one by one, plus what the platform holds live for the listed offices.
  const regions = useMemo(() => REGIONS.map((r) => {
    const live = seats.filter((s) => s.state !== "draft" && r.cities.includes(s.city)).reduce((a, s) => a + s.openings, 0);
    const reg = trainees.filter((t) => t.stage === "graduate" && t.registryVisible && r.cities.includes(t.city)).length;
    const offices = OFFICES.filter((o) => r.cities.includes(o.city)).map((o) => o.id);
    const free = freeSlots(SUPERVISORS.filter((s) => offices.includes(s.officeId)), trainees);
    const seatsN = r.seats + live;
    const seekers = r.seekers + reg;
    const slots = r.freeSlots + free;
    return { ...r, seats: seatsN, seekers, freeSlots: slots, hidden: Math.max(0, slots - seatsN), ratio: seekers / Math.max(1, seatsN) };
  }), [seats, trainees]);

  const value = (r: (typeof regions)[number]) => metric === "ratio" ? r.ratio : metric === "hidden" ? r.hidden : r.seats;
  const max = Math.max(...regions.map(value));
  const min = Math.min(...regions.map(value));
  const color = (v: number) => {
    const ramp = metric === "seats" ? RAMP.green : RAMP.brick;
    const i = Math.min(4, Math.floor(((v - min) / Math.max(0.0001, max - min)) * 4.999));
    return { bg: ramp[i], dark: i >= 3 };
  };
  const fmt = (v: number) => metric === "ratio" ? v.toFixed(1) : Math.round(v).toLocaleString("en");
  const total = regions.reduce((a, r) => ({ seekers: a.seekers + r.seekers, seats: a.seats + r.seats, hidden: a.hidden + r.hidden }), { seekers: 0, seats: 0, hidden: 0 });
  const r = regions.find((x) => x.id === sel)!;
  const called = seatCalls.find((c) => c.region === r.id);
  const areas = (Object.entries(r.areas) as [PracticeArea, [number, number]][]).sort((a, b) => b[1][1] - a[1][1]);
  const areaMax = Math.max(...areas.map(([, v]) => v[1]));

  const call = () => {
    addSeatCall({ region: r.id, at: appNow().toISOString(), offices: Math.ceil(r.hidden / 2) });
    void log({ actor: account.name, role: "authority", action: "دعوة مكاتب لإعلان مقاعد", refId: r.id, payload: { hidden: r.hidden } });
  };

  return (
    <div>
      <dl className="kpis mb-5" style={{ "--n": 4 } as React.CSSProperties}>
        <div className="card p-4"><dt className="text-[13px] text-ink-2">خريجون يبحثون عن مقعد</dt><dd className="num mt-1.5 text-[26px] font-semibold leading-none">{total.seekers.toLocaleString("en")}</dd><dd className="mt-2 text-[11.5px] text-ink-3">ملفات ظاهرة في السجل · مِراس</dd></div>
        <div className="card p-4"><dt className="text-[13px] text-ink-2">مقاعد منشورة</dt><dd className="num mt-1.5 text-[26px] font-semibold leading-none">{total.seats.toLocaleString("en")}</dd><dd className="mt-2 text-[11.5px] text-ink-3">الدورة الحالية · مِراس</dd></div>
        <div className="card p-4"><dt className="text-[13px] text-ink-2">تغطية المقاعد للباحثين</dt><dd className="num mt-1.5 text-[26px] font-semibold leading-none text-warn">{Math.round((total.seats / total.seekers) * 100)}%</dd><dd className="mt-2 text-[11.5px] text-ink-3">المقاعد ÷ الخريجين</dd></div>
        <div className="card p-4"><dt className="text-[13px] text-ink-2">طاقة غير معلنة</dt><dd className="num mt-1.5 text-[26px] font-semibold leading-none text-brick">{total.hidden.toLocaleString("en")}</dd><dd className="mt-2 text-[11.5px] text-ink-3">حد المادة 30 ناقص المتدربين والمقاعد</dd></div>
      </dl>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_360px]">
        <div className="card p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="seg" role="group" aria-label="المقياس">
              {(Object.keys(METRIC) as Metric[]).map((m) => <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>{METRIC[m].label}</button>)}
            </div>
            <p className="text-[12.5px] text-ink-3">{METRIC[metric].hint}</p>
          </div>
          <div dir="ltr" className="mx-auto grid max-w-[640px] grid-cols-4 gap-2" role="list" aria-label="المناطق">
            {Array.from({ length: 16 }, (_, k) => {
              const reg = regions.find((x) => x.row * 4 + x.col === k);
              if (!reg) return <span key={k} aria-hidden="true" />;
              const v = value(reg);
              const c = color(v);
              return (
                <button key={reg.id} type="button" role="listitem" dir="rtl" onClick={() => setSel(reg.id)} aria-pressed={sel === reg.id}
                  className={`relative flex aspect-[1.25] flex-col justify-between rounded-[10px] p-2.5 text-start transition-[transform,box-shadow] hover:-translate-y-0.5 ${sel === reg.id ? "ring-2 ring-ink ring-offset-2" : ""}`}
                  style={{ background: c.bg, color: c.dark ? "#fff" : "var(--color-ink)" }}>
                  <span className="text-[12.5px] font-bold leading-tight">{reg.name}</span>
                  <span className="num text-[24px] font-bold leading-none tracking-tight">{fmt(v)}</span>
                  {seatCalls.some((x) => x.region === reg.id) && <Megaphone size={13} className="absolute end-2 top-2 opacity-70" aria-label="دُعيت المكاتب" />}
                </button>
              );
            })}
          </div>
          <div className="mx-auto mt-4 flex max-w-[640px] items-center justify-between gap-3 text-[11.5px] text-ink-3">
            <span className="flex items-center gap-2">أقل<span className="flex">{(metric === "seats" ? RAMP.green : RAMP.brick).map((x) => <span key={x} className="h-2.5 w-7" style={{ background: x }} />)}</span>أعلى</span>
            <span>المصدر: سجل المتدربين ومقاعد مِراس · المكاتب المرخّصة من وزارة العدل</span>
          </div>
        </div>

        <aside className="card overflow-hidden">
          <div className="border-b border-line bg-bg p-4">
            <p className="text-[18px] font-bold">{r.name}</p>
            <p className="text-[12.5px] text-ink-3">{r.cities.join("، ")} · <span className="num">{r.offices}</span> مكتبًا مرخّصًا</p>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-line-soft border-b border-line text-center rtl:divide-x-reverse">
            <div className="p-3"><dt className="text-[11.5px] text-ink-3">باحثون</dt><dd className="num text-[20px] font-bold">{r.seekers}</dd></div>
            <div className="p-3"><dt className="text-[11.5px] text-ink-3">مقاعد</dt><dd className="num text-[20px] font-bold text-primary">{r.seats}</dd></div>
            <div className="p-3"><dt className="text-[11.5px] text-ink-3">غير معلنة</dt><dd className="num text-[20px] font-bold text-brick">{r.hidden}</dd></div>
          </dl>
          <div className="p-4">
            <p className="mb-2 flex items-center justify-between text-[12.5px] font-semibold"><span>بحسب المجال</span><span className="flex gap-3 font-normal text-ink-3"><span className="flex items-center gap-1"><span className="size-2 rounded-full bg-primary" />مقاعد</span><span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[#E0A47E]" />باحثون</span></span></p>
            <ul className="space-y-2.5">
              {areas.map(([a, [s, k]]) => (
                <li key={a} className="text-[12.5px]">
                  <span className="flex justify-between"><span className="font-semibold">{AREA_LABEL[a]}</span><span className="num text-ink-3">{s} / {k}</span></span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-line-soft"><span className="block h-full rounded-full bg-[#E0A47E]" style={{ width: `${(k / areaMax) * 100}%` }}><span className="block h-full rounded-full bg-primary" style={{ width: `${(s / Math.max(1, k)) * 100}%` }} /></span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-line p-4">
            {called ? (
              <p className="flex items-start gap-2 rounded-ui bg-ok-wash p-3 text-[13px] font-semibold text-ok"><Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" />أُرسلت دعوة {dateLabel(called.at)} للمكاتب التي لدى مشرفيها مكان شاغر لنشر مقاعد قبل الدورة القادمة.</p>
            ) : r.hidden > 0 ? (
              <>
                <p className="text-[13px] text-ink-2"><span className="num font-bold text-brick">{r.hidden}</span> مكانًا شاغرًا لدى مشرفين في {r.name} دون مقعد منشور.</p>
                <button type="button" className="btn btn-accent btn-sm mt-3 w-full" onClick={call}><Megaphone size={14} aria-hidden="true" /> ادعُ المكاتب لنشر مقاعد</button>
              </>
            ) : <p className="text-[13px] text-ink-3">لا طاقة غير معلنة في هذه المنطقة.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
