"use client";
// Landing hero: a rotating headline on one side; on the other, the eight connected sources laid on the points of the
// brand's eight-point star, with records travelling into the platform. Each headline lights the sources it relies on.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Building2, GraduationCap, Landmark, ShieldCheck, type LucideIcon } from "lucide-react";

const NODES = ["ناجز", "قوى", "التأمينات", "مُدد", "وزارة العدل", "مركز التدريب العدلي", "موثّق", "الهيئة"];

const SLIDES: { title: string; body: string; lit: number[] }[] = [
  { title: "من التخرّج إلى الرخصة، في مكان واحد.", body: "مقعد التدريب، والخطة، والتقرير الشهري، وطلب الرخصة.", lit: [0, 1, 2, 3, 4, 5, 6, 7] },
  { title: "مقعد تدريب بشروط معلنة قبل المقابلة.", body: "المكافأة والساعات والخطة ظاهرة لكل خريج، وتُطابَق الرغبات مرة كل ربع سنة.", lit: [7, 1] },
  { title: "جلساتك تُطابَق مع ناجز.", body: "حضور مؤكَّد، أو تحتاج مراجعة، أو بيانات غير متاحة. لا يُرفض تقرير بسبب سجل ناقص.", lit: [0, 4] },
  { title: "ملف الرخصة يُجمع من مصادره.", body: "العقد من قوى، والاشتراك من التأمينات، والجلسات من ناجز، والشهادة من الهيئة.", lit: [0, 1, 2, 4, 5, 7] },
];

const PORTALS: { who: string; icon: LucideIcon; href: string }[] = [
  { who: "متدرب أو خريج", icon: GraduationCap, href: "/login?next=/trainee" },
  { who: "مكتب ومشرف", icon: Building2, href: "/login?next=/office" },
  { who: "موظف الهيئة", icon: Landmark, href: "/login?next=/authority" },
  { who: "مفتش ميداني", icon: ShieldCheck, href: "/login?next=/inspector" },
];

const C = 300;           // centre of the 600×600 drawing
const R = 222;           // radius of the source ring
const point = (i: number, r = R) => {
  const a = (-90 + i * 45) * (Math.PI / 180);
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};

export function Hero() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setI((x) => (x + 1) % SLIDES.length), 5200);
    return () => clearInterval(id);
  }, [paused]);

  const slide = SLIDES[i];

  return (
    <section className="hero relative overflow-hidden bg-deep text-white" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="hero-glow" aria-hidden="true" />
      <div className="gutter relative grid items-center gap-6 py-10 md:grid-cols-[1fr_1.05fr] md:py-6">
        <div className="relative z-10 flex gap-5">
          <div className="flex flex-col justify-center gap-3 pt-1" role="tablist" aria-label="عناوين">
            {SLIDES.map((s, k) => (
              <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={s.title} onClick={() => setI(k)}
                className={`size-3.5 rounded-full border-2 border-white/80 transition-colors ${k === i ? "bg-white" : "bg-transparent hover:bg-white/30"}`} />
            ))}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[#E9B48F]">بإشراف الهيئة السعودية للمحامين</p>
            <div className="min-h-[170px] sm:min-h-[190px]" aria-live="polite">
              <h1 key={`h${i}`} className="rise mt-2 text-[30px] font-bold leading-[1.25] sm:text-[44px]">{slide.title}</h1>
              <p key={`p${i}`} className="rise mt-3 max-w-md text-[15px] text-white/72" style={{ animationDelay: "80ms" }}>{slide.body}</p>
            </div>
            <ul className="mt-5 grid max-w-md grid-cols-2 gap-2">
              {PORTALS.map((p) => (
                <li key={p.who}>
                  <Link href={p.href} className="group flex min-h-12 items-center gap-2.5 rounded-[10px] bg-white/[0.07] px-3 text-[13.5px] font-semibold ring-1 ring-white/15 transition-colors hover:bg-white hover:text-deep">
                    <span className="grid size-7 place-items-center rounded-[7px] bg-white/10 text-[#E9B48F] transition-colors group-hover:bg-primary-wash group-hover:text-primary"><p.icon size={16} aria-hidden="true" /></span>
                    {p.who}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/login" className="btn btn-light btn-lg mt-4">الدخول عبر النفاذ الوطني <ArrowLeft size={16} aria-hidden="true" /></Link>
          </div>
        </div>

        <Constellation lit={slide.lit} />
      </div>
    </section>
  );
}

function Constellation({ lit }: { lit: number[] }) {
  const on = new Set(lit);
  const ring = NODES.map((_, k) => point(k));
  return (
    <div className="relative mx-auto w-full max-w-[560px]" aria-hidden="true">
      <svg viewBox="0 0 600 600" className="block h-auto w-full overflow-visible">
        <defs>
          <radialGradient id="core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2F8F6B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0B2A21" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Orbits */}
        <circle cx={C} cy={C} r={170} fill="url(#core)" />
        <g className="orbit-slow" style={{ transformOrigin: "300px 300px" }}>
          <circle cx={C} cy={C} r={R} fill="none" stroke="#fff" strokeOpacity="0.1" strokeDasharray="2 7" />
        </g>
        <g className="orbit-rev" style={{ transformOrigin: "300px 300px" }}>
          <circle cx={C} cy={C} r={128} fill="none" stroke="#E9B48F" strokeOpacity="0.22" strokeDasharray="1 5" />
        </g>
        <polygon points={ring.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#fff" strokeOpacity="0.07" />

        {/* Spokes: a record travels from each lit source into the platform */}
        {ring.map((p, k) => {
          const d = `M${p.x} ${p.y} L${C} ${C}`;
          const active = on.has(k);
          return (
            <g key={k}>
              <path d={d} stroke={active ? "#7FD1AE" : "#fff"} strokeOpacity={active ? 0.55 : 0.1} strokeWidth={active ? 1.4 : 1} style={{ transition: "stroke-opacity 500ms, stroke 500ms" }} />
              {active && [0, 1].map((n) => (
                <circle key={n} r={n ? 2.2 : 3.2} fill={n ? "#E9B48F" : "#B8F0D6"}>
                  <animateMotion dur={`${2.4 + (k % 3) * 0.35}s`} begin={`-${n * 1.2 + k * 0.15}s`} repeatCount="indefinite" path={d} />
                </circle>
              ))}
            </g>
          );
        })}

        {/* The core: the brand star, its two squares turning against each other */}
        <g>
          <circle cx={C} cy={C} r={66} fill="#0E3A2D" stroke="#7FD1AE" strokeOpacity="0.35" />
          <g className="sq-a" style={{ transformOrigin: "300px 300px" }}>
            <rect x={C - 36} y={C - 36} width={72} height={72} fill="none" stroke="#fff" strokeWidth="5" />
          </g>
          <g className="sq-b" style={{ transformOrigin: "300px 300px" }}>
            <rect x={C - 36} y={C - 36} width={72} height={72} fill="none" stroke="#fff" strokeWidth="5" transform={`rotate(45 ${C} ${C})`} />
          </g>
          <rect x={C - 9} y={C - 9} width={18} height={18} fill="#D9875C" transform={`rotate(45 ${C} ${C})`} />
        </g>

        {/* Sources */}
        {ring.map((p, k) => {
          const active = on.has(k);
          const w = NODES[k].length * 11 + 30;
          return (
            <g key={NODES[k]} style={{ transition: "opacity 500ms" }} opacity={active ? 1 : 0.5}>
              <rect x={p.x - w / 2} y={p.y - 19} width={w} height={38} rx={19} fill={active ? "#F6F1E7" : "#123D30"} stroke={active ? "#F6F1E7" : "#fff"} strokeOpacity={active ? 1 : 0.18}
                style={{ transition: "fill 500ms" }} />
              <circle cx={p.x + w / 2 - 15} cy={p.y} r={4} fill={active ? "#1C7C4A" : "#fff"} fillOpacity={active ? 1 : 0.35} />
              <text x={p.x - 6} y={p.y + 5} textAnchor="middle" fontSize="15" fontWeight={700} fill={active ? "#0B2A21" : "#fff"} style={{ fontFamily: "var(--font-plex)" }}>{NODES[k]}</text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-center text-[12px] text-white/45">الجهات المرتبطة بالمنصة</p>
    </div>
  );
}
